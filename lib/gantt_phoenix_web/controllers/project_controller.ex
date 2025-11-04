defmodule GanttPhoenixWeb.ProjectController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Projects.Project

  action_fallback GanttPhoenixWeb.FallbackController

  def index(conn, _params) do
    projects = Projects.list_projects()
    json(conn, projects)
  end

  def create(conn, %{"name" => name} = params) do
    project_params = %{
      id: UUID.uuid4(),
      name: name,
      description: Map.get(params, "description"),
      is_public: !Map.get(params, "isPrivate", false)
    }

    project_params =
      if password = Map.get(params, "password") do
        Map.put(project_params, :password, password)
      else
        project_params
      end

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
    # No password provided, check if project requires password
    try do
      case Projects.get_project!(id) do
        %{password_hash: nil} = project ->
          # Store project ID in session (최대 10개, 중복 제거)
          authorized = get_session(conn, :authorized_projects) || []
          authorized = [id | Enum.reject(authorized, &(&1 == id))] |> Enum.take(10)

          conn
          |> put_session(:authorized_projects, authorized)
          |> json(%{success: true, project: project})

        _project ->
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
