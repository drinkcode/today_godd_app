defmodule GanttPhoenixWeb.ApiKeyController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.{Projects, ApiKeys}

  # ===========================================================================
  # GET /api/projects/:id/api-key
  # ===========================================================================

  def show(conn, %{"id" => project_id}) do
    with :ok <- check_session_auth(conn, project_id) do
      case ApiKeys.get_key_for_project(project_id) do
        nil ->
          json(conn, %{exists: false})

        api_key ->
          json(conn, %{
            exists: true,
            prefix: api_key.key_prefix,
            permission: api_key.permission,
            createdAt: api_key.inserted_at,
            lastUsedAt: api_key.last_used_at
          })
      end
    else
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # POST /api/projects/:id/api-key
  # ===========================================================================

  def create(conn, %{"id" => project_id, "password" => password}) do
    with :ok <- check_session_auth(conn, project_id),
         {:ok, project} <- fetch_premium_project(project_id),
         :ok <- check_e2e_conflict(project),
         {:ok, _project} <- Projects.authenticate_project(project_id, password),
         nil <- ApiKeys.get_key_for_project(project_id) do
      case ApiKeys.generate_key(project_id) do
        {:ok, raw_key, api_key} ->
          conn
          |> put_status(:created)
          |> json(%{
            success: true,
            key: raw_key,
            prefix: api_key.key_prefix,
            permission: api_key.permission,
            createdAt: api_key.inserted_at
          })

        {:error, _changeset} ->
          conn |> put_status(:bad_request) |> json(%{error: "API 키 생성에 실패했습니다."})
      end
    else
      %ApiKeys.ApiKey{} ->
        conn |> put_status(:conflict) |> json(%{error: "이미 API 키가 존재합니다."})

      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})

      {:error, :not_premium} ->
        conn |> put_status(:forbidden) |> json(%{error: "API 키는 Premium 전용 기능입니다."})

      {:error, :e2e_conflict} ->
        conn |> put_status(:conflict) |> json(%{error: "완전 암호화(E2E)가 활성화된 프로젝트에서는 API 키를 사용할 수 없습니다."})

      {:error, :invalid_password} ->
        conn |> put_status(:unauthorized) |> json(%{error: "비밀번호가 올바르지 않습니다."})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
    end
  end

  # ===========================================================================
  # DELETE /api/projects/:id/api-key
  # ===========================================================================

  def revoke(conn, %{"id" => project_id, "password" => password}) do
    with :ok <- check_session_auth(conn, project_id),
         {:ok, _project} <- Projects.authenticate_project(project_id, password),
         {:ok, _api_key} <- ApiKeys.revoke_key(project_id) do
      json(conn, %{success: true})
    else
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})

      {:error, :invalid_password} ->
        conn |> put_status(:unauthorized) |> json(%{error: "비밀번호가 올바르지 않습니다."})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "API 키가 존재하지 않습니다."})
    end
  end

  # ===========================================================================
  # PUT /api/projects/:id/api-key/permission
  # ===========================================================================

  def update_permission(conn, %{"id" => project_id, "permission" => permission, "password" => password}) do
    with :ok <- check_session_auth(conn, project_id),
         {:ok, _project} <- Projects.authenticate_project(project_id, password),
         {:ok, api_key} <- ApiKeys.update_permission(project_id, permission) do
      json(conn, %{success: true, permission: api_key.permission})
    else
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})

      {:error, :invalid_password} ->
        conn |> put_status(:unauthorized) |> json(%{error: "비밀번호가 올바르지 않습니다."})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "API 키가 존재하지 않습니다."})
    end
  end

  # ===========================================================================
  # POST /api/projects/:id/api-key/regenerate
  # ===========================================================================

  def regenerate(conn, %{"id" => project_id, "password" => password}) do
    with :ok <- check_session_auth(conn, project_id),
         {:ok, project} <- fetch_premium_project(project_id),
         :ok <- check_e2e_conflict(project),
         {:ok, _project} <- Projects.authenticate_project(project_id, password) do
      case ApiKeys.regenerate_key(project_id) do
        {:ok, {raw_key, api_key}} ->
          conn
          |> put_status(:created)
          |> json(%{
            success: true,
            key: raw_key,
            prefix: api_key.key_prefix,
            permission: api_key.permission,
            createdAt: api_key.inserted_at
          })

        {:error, _reason} ->
          conn |> put_status(:bad_request) |> json(%{error: "API 키 재발급에 실패했습니다."})
      end
    else
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})

      {:error, :not_premium} ->
        conn |> put_status(:forbidden) |> json(%{error: "API 키는 Premium 전용 기능입니다."})

      {:error, :e2e_conflict} ->
        conn |> put_status(:conflict) |> json(%{error: "완전 암호화(E2E)가 활성화된 프로젝트에서는 API 키를 사용할 수 없습니다."})

      {:error, :invalid_password} ->
        conn |> put_status(:unauthorized) |> json(%{error: "비밀번호가 올바르지 않습니다."})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
    end
  end

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  defp check_session_auth(conn, project_id) do
    authorized = get_session(conn, :authorized_projects) || []

    if project_id in authorized do
      :ok
    else
      {:error, :unauthorized}
    end
  end

  defp fetch_premium_project(project_id) do
    try do
      project = Projects.get_project!(project_id)

      if project.is_premium do
        {:ok, project}
      else
        {:error, :not_premium}
      end
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp check_e2e_conflict(project) do
    if project.e2e_enabled, do: {:error, :e2e_conflict}, else: :ok
  end
end
