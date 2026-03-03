defmodule GanttPhoenixWeb.EncryptionController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects

  # GET /api/projects/:id/encryption-meta
  def meta(conn, %{"id" => id}) do
    with {:ok, project} <- fetch_project(id),
         :ok <- check_authorization(conn, project) do
      if project.e2e_enabled do
        json(conn, %{
          e2eEnabled: true,
          encryptedDek: safe_base64_encode(project.encrypted_dek),
          dekIv: safe_base64_encode(project.dek_iv),
          kekSalt: safe_base64_encode(project.kek_salt),
          kekIterations: project.kek_iterations || 100_000,
          encryptionVersion: project.encryption_version || 1,
          hasRecoveryKey: project.recovery_encrypted_dek != nil
        })
      else
        json(conn, %{e2eEnabled: false})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # POST /api/projects/:id/enable-e2e
  def enable(conn, %{"id" => id} = params) do
    with {:ok, project} <- fetch_project(id),
         :ok <- check_authorization(conn, project),
         :ok <- validate_encryption_params(params) do
      attrs = %{
        encrypted_dek: safe_base64_decode(params["encryptedDek"]),
        dek_iv: safe_base64_decode(params["dekIv"]),
        kek_salt: safe_base64_decode(params["kekSalt"]),
        kek_iterations: params["kekIterations"] || 100_000,
        recovery_encrypted_dek: safe_base64_decode(params["recoveryEncryptedDek"]),
        recovery_dek_iv: safe_base64_decode(params["recoveryDekIv"]),
        recovery_key_hash: params["recoveryKeyHash"],
        encryption_version: 1
      }

      case Projects.enable_e2e(project, attrs) do
        {:ok, _project} ->
          json(conn, %{success: true, message: "완전 암호화가 활성화되었습니다."})

        {:error, changeset} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "E2E 활성화 실패", details: format_errors(changeset)})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, msg} when is_binary(msg) ->
        conn |> put_status(:bad_request) |> json(%{error: msg})
    end
  end

  # PUT /api/projects/:id/encryption-keys
  def update_keys(conn, %{"id" => id} = params) do
    with {:ok, project} <- fetch_project(id),
         :ok <- check_authorization(conn, project),
         true <- project.e2e_enabled || {:error, :not_e2e} do
      attrs = %{
        encrypted_dek: safe_base64_decode(params["encryptedDek"]),
        dek_iv: safe_base64_decode(params["dekIv"]),
        kek_salt: safe_base64_decode(params["kekSalt"]),
        kek_iterations: params["kekIterations"] || project.kek_iterations
      }

      case Projects.update_encryption_keys(project, attrs) do
        {:ok, _project} ->
          json(conn, %{success: true, message: "암호화 키가 업데이트되었습니다."})

        {:error, changeset} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "키 업데이트 실패", details: format_errors(changeset)})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, :not_e2e} ->
        conn |> put_status(:bad_request) |> json(%{error: "이 프로젝트는 완전 암호화가 활성화되어 있지 않습니다."})
    end
  end

  # POST /api/projects/:id/disable-e2e
  def disable(conn, %{"id" => id}) do
    with {:ok, project} <- fetch_project(id),
         :ok <- check_authorization(conn, project),
         true <- project.e2e_enabled || {:error, :not_e2e} do
      case Projects.disable_e2e(project) do
        {:ok, _project} ->
          json(conn, %{success: true, message: "완전 암호화가 비활성화되었습니다."})

        {:error, _} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "E2E 비활성화 실패"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
      {:error, :not_e2e} ->
        conn |> put_status(:bad_request) |> json(%{error: "이 프로젝트는 완전 암호화가 활성화되어 있지 않습니다."})
    end
  end

  # Private helpers

  defp validate_encryption_params(params) do
    iterations = params["kekIterations"] || 100_000

    cond do
      iterations < 100_000 ->
        {:error, "kekIterations must be at least 100,000"}
      iterations > 1_000_000 ->
        {:error, "kekIterations must be at most 1,000,000"}
      !is_binary(params["encryptedDek"]) ->
        {:error, "encryptedDek is required"}
      !is_binary(params["dekIv"]) ->
        {:error, "dekIv is required"}
      !is_binary(params["kekSalt"]) ->
        {:error, "kekSalt is required"}
      true ->
        :ok
    end
  end

  defp fetch_project(project_id) do
    try do
      project = Projects.get_project!(project_id)
      {:ok, project}
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp check_authorization(conn, project) do
    if project.require_password_for_access do
      pw_verified = get_session(conn, :password_verified_projects) || []
      member_sessions = get_session(conn, :member_sessions) || %{}
      has_member_session = Map.has_key?(member_sessions, project.id)

      if project.id in pw_verified or has_member_session do
        :ok
      else
        {:error, :unauthorized}
      end
    else
      authorized_ids = get_session(conn, :authorized_projects) || []
      if project.id in authorized_ids do
        :ok
      else
        {:error, :unauthorized}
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

  defp format_errors(%Ecto.Changeset{} = changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Regex.replace(~r"%{(\w+)}", msg, fn _, key ->
        opts |> Keyword.get(String.to_existing_atom(key), key) |> to_string()
      end)
    end)
  end

  defp format_errors(other), do: inspect(other)
end
