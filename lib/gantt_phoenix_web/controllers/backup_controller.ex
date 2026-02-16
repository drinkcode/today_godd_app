defmodule GanttPhoenixWeb.BackupController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Backups
  alias GanttPhoenix.Projects

  # ===========================================================================
  # POST /api/projects/:project_id/backups
  # ===========================================================================

  def create(conn, %{"project_id" => project_id, "_json" => items}) when is_list(items) do
    with {:ok, _project} <- fetch_project(project_id) do
      case Backups.create_backup(project_id, items) do
        {:ok, backup} ->
          conn
          |> put_status(:created)
          |> json(%{id: backup.id, task_count: backup.task_count, inserted_at: backup.inserted_at})

        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Backup failed: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
    end
  end

  # sendBeacon fallback: body가 raw JSON string으로 올 수 있음
  def create(conn, %{"project_id" => project_id}) do
    with {:ok, _project} <- fetch_project(project_id) do
      {:ok, body, conn} = Plug.Conn.read_body(conn)

      case Jason.decode(body) do
        {:ok, items} when is_list(items) ->
          case Backups.create_backup(project_id, items) do
            {:ok, backup} ->
              conn
              |> put_status(:created)
              |> json(%{id: backup.id, task_count: backup.task_count, inserted_at: backup.inserted_at})

            {:error, reason} ->
              conn
              |> put_status(:unprocessable_entity)
              |> json(%{error: "Backup failed: #{inspect(reason)}"})
          end

        _ ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "Invalid backup data"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
    end
  end

  # ===========================================================================
  # GET /api/projects/:project_id/backups
  # ===========================================================================

  def index(conn, %{"project_id" => project_id}) do
    with {:ok, _project} <- fetch_project(project_id) do
      backups = Backups.list_backups(project_id)
      json(conn, backups)
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
    end
  end

  # ===========================================================================
  # GET /api/projects/:project_id/backups/:id
  # ===========================================================================

  def show(conn, %{"project_id" => _project_id, "id" => id}) do
    case Backups.get_backup(id) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "Backup not found"})

      backup ->
        json(conn, %{id: backup.id, project_id: backup.project_id, items: backup.items,
                      task_count: backup.task_count, inserted_at: backup.inserted_at})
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
end
