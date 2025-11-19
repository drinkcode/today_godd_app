defmodule GanttPhoenixWeb.ProjectController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Projects.Project

  action_fallback GanttPhoenixWeb.FallbackController

  def index(conn, _params) do
    projects = Projects.list_projects()
    json(conn, projects)
  end

  def create(conn, %{"name" => name, "password" => password} = params)
      when is_binary(password) and byte_size(password) > 0 do
    project_params = %{
      id: UUID.uuid4(),
      name: name,
      description: Map.get(params, "description"),
      is_public: !Map.get(params, "isPrivate", false),
      password: password
    }

    with {:ok, %Project{} = project} <- Projects.create_project(project_params) do
      # Store project ID in session (최대 10개, 중복 제거)
      authorized = get_session(conn, :authorized_projects) || []
      authorized = [project.id | Enum.reject(authorized, &(&1 == project.id))] |> Enum.take(10)

      conn
      |> put_session(:authorized_projects, authorized)
      |> put_status(:created)
      |> json(%{success: true, project: project})
    end
  end

  def create(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "프로젝트 이름과 비밀번호는 필수입니다."})
  end

  def info(conn, %{"id" => id}) do
    try do
      project = Projects.get_project_info!(id)
      json(conn, project)
    rescue
      Ecto.NoResultsError ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "프로젝트를 찾을 수 없습니다."})
    end
  end

  def auth(conn, %{"id" => id, "password" => password}) do
    case Projects.authenticate_project(id, password) do
      {:ok, project} ->
        # Store project ID in session (최대 10개, 중복 제거)
        authorized = get_session(conn, :authorized_projects) || []
        authorized = [id | Enum.reject(authorized, &(&1 == id))] |> Enum.take(10)

        conn
        |> put_session(:authorized_projects, authorized)
        |> json(%{success: true, project: project})

      {:error, :invalid_password} ->
        conn
        |> put_status(:unauthorized)
        |> json(%{error: "비밀번호가 올바르지 않습니다."})

      {:error, :not_found} ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "프로젝트를 찾을 수 없습니다."})
    end
  end

  def auth(conn, %{"id" => id}) do
    # No password provided, check if already authorized in session
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      # Already authorized - allow access without password
      try do
        project = Projects.get_project!(id)
        json(conn, %{success: true, project: project})
      rescue
        Ecto.NoResultsError ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      # Not authorized yet - check if project requires password
      try do
        case Projects.get_project!(id) do
          %{password_hash: nil} = project ->
            # No password required - store in session and allow access
            authorized = [id | Enum.reject(authorized, &(&1 == id))] |> Enum.take(10)

            conn
            |> put_session(:authorized_projects, authorized)
            |> json(%{success: true, project: project})

          _project ->
            # Password required
            conn
            |> put_status(:unauthorized)
            |> json(%{error: "비밀번호가 필요합니다.", requiresPassword: true})
        end
      rescue
        Ecto.NoResultsError ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    end
  end

  def update(conn, %{"id" => id, "name" => _name} = params) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      attrs = %{
        name: Map.get(params, "name"),
        description: Map.get(params, "description"),
        is_public: Map.get(params, "is_public")
      }

      case Projects.update_project_info(id, attrs) do
        {:ok, project} ->
          json(conn, %{success: true, project: project})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})

        {:error, changeset} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "프로젝트 정보 업데이트에 실패했습니다.", details: changeset})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def update_password(conn, %{"id" => id} = params) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      current_password = Map.get(params, "current_password")
      new_password = Map.get(params, "new_password")

      cond do
        # 비밀번호 변경
        current_password && new_password ->
          case Projects.update_project_password(id, current_password, new_password) do
            {:ok, _project} ->
              json(conn, %{success: true, message: "비밀번호가 변경되었습니다."})

            {:error, :not_found} ->
              conn
              |> put_status(:not_found)
              |> json(%{error: "프로젝트를 찾을 수 없습니다."})

            {:error, :invalid_password} ->
              conn
              |> put_status(:unauthorized)
              |> json(%{error: "현재 비밀번호가 올바르지 않습니다."})

            {:error, :no_password_set} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "비밀번호가 설정되어 있지 않습니다."})

            {:error, _} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "비밀번호 변경에 실패했습니다."})
          end

        # 비밀번호 추가
        new_password ->
          case Projects.add_project_password(id, new_password) do
            {:ok, _project} ->
              json(conn, %{success: true, message: "비밀번호가 추가되었습니다."})

            {:error, :not_found} ->
              conn
              |> put_status(:not_found)
              |> json(%{error: "프로젝트를 찾을 수 없습니다."})

            {:error, :password_already_set} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "이미 비밀번호가 설정되어 있습니다."})

            {:error, _} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "비밀번호 추가에 실패했습니다."})
          end

        true ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "비밀번호를 입력해주세요."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def delete_password(conn, %{"id" => id, "current_password" => current_password}) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      case Projects.remove_project_password(id, current_password) do
        {:ok, _project} ->
          json(conn, %{success: true, message: "비밀번호가 제거되었습니다."})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})

        {:error, :invalid_password} ->
          conn
          |> put_status(:unauthorized)
          |> json(%{error: "현재 비밀번호가 올바르지 않습니다."})

        {:error, :no_password_set} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "비밀번호가 설정되어 있지 않습니다."})

        {:error, _} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "비밀번호 제거에 실패했습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def delete(conn, %{"id" => id, "password" => password}) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      # Verify password before deletion
      case Projects.authenticate_project(id, password) do
        {:ok, project} ->
          case Projects.delete_project(project) do
            {:ok, _project} ->
              # Remove from authorized list
              new_authorized = Enum.reject(authorized, &(&1 == id))
              conn = put_session(conn, :authorized_projects, new_authorized)

              json(conn, %{success: true, message: "프로젝트가 삭제되었습니다."})

            {:error, _changeset} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "프로젝트 삭제에 실패했습니다."})
          end

        {:error, :invalid_password} ->
          conn
          |> put_status(:unauthorized)
          |> json(%{error: "비밀번호가 올바르지 않습니다."})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def delete(conn, %{"id" => _id}) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "비밀번호가 필요합니다."})
  end
end
