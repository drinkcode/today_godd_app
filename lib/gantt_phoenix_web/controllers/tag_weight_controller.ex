defmodule GanttPhoenixWeb.TagWeightController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Projects
  alias GanttPhoenixWeb.Broadcast

  # ===========================================================================
  # GET /api/files/:project_id/tag-weights
  # ===========================================================================

  def index(conn, %{"project_id" => project_id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      if project.e2e_enabled do
        # E2E: 암호화된 블롭 반환
        json(conn, %{"encrypted" => safe_base64_encode(project.encrypted_tag_weights)})
      else
        weights = Tasks.list_tag_weights(project_id)
        json(conn, Enum.map(weights, fn tw ->
          %{"tagPath" => tw.tag_path, "weight" => tw.weight}
        end))
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/tag-weights
  # ===========================================================================

  def batch_update(conn, %{"project_id" => project_id, "encrypted" => encrypted_b64}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write),
         true <- (project.e2e_enabled || false) || {:error, :not_e2e} do
      encrypted = safe_base64_decode(encrypted_b64)
      case Projects.update_encrypted_tag_weights(project, encrypted) do
        {:ok, _} ->
          Broadcast.notify(project_id, "task:updated")
          json(conn, %{success: true})
        {:error, _} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Update failed"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
      {:error, :not_e2e} ->
        conn |> put_status(:bad_request) |> json(%{error: "E2E가 활성화되어 있지 않습니다."})
    end
  end

  def batch_update(conn, %{"project_id" => project_id, "_json" => weights}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
      weights_map = Map.new(weights, fn w -> {w["tagPath"], w["weight"]} end)
      case Tasks.batch_upsert_tag_weights(project_id, weights_map) do
        {:ok, _} ->
          Broadcast.notify(project_id, "task:updated")
          json(conn, %{success: true})
        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Update failed: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  defp fetch_project(project_id) do
    try do
      project = Projects.get_project!(project_id)
      {:ok, project}
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp check_authorization(conn, project, required_permission \\ :read) do
    cond do
      conn.assigns[:api_key] != nil ->
        api_key = conn.assigns[:api_key]

        cond do
          api_key.project_id != project.id ->
            {:error, :unauthorized}

          required_permission == :write and api_key.permission != "read_write" ->
            {:error, :forbidden_read_only}

          true ->
            :ok
        end

      project.require_password_for_access ->
        pw_verified = get_session(conn, :password_verified_projects) || []
        if project.id in pw_verified do
          :ok
        else
          {:error, :unauthorized}
        end

      # 공개 프로젝트: 읽기만 허용, 쓰기는 인증 필요
      true ->
        if required_permission == :read do
          :ok
        else
          authorized = get_session(conn, :authorized_projects) || []
          pw_verified = get_session(conn, :password_verified_projects) || []
          if project.id in authorized or project.id in pw_verified do
            :ok
          else
            {:error, :unauthorized}
          end
        end
    end
  end

  defp safe_base64_encode(nil), do: nil
  defp safe_base64_encode(binary) when is_binary(binary), do: Base.encode64(binary)

  defp safe_base64_decode(nil), do: nil
  defp safe_base64_decode(str) when is_binary(str) do
    case Base.decode64(str) do
      {:ok, binary} -> binary
      :error -> nil
    end
  end
end
