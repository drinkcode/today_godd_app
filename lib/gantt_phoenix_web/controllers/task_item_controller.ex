defmodule GanttPhoenixWeb.TaskItemController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Projects

  def index(conn, %{"project_id" => project_id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      items = Tasks.list_items(project_id)
      render(conn, :index, items: items)
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  def update_all(conn, %{"project_id" => project_id, "_json" => items_params}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.replace_items(project_id, items_params) do
        {:ok, _result} ->
          items = Tasks.list_items(project_id)
          render(conn, :index, items: items)
        {:error, _changeset} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Failed to update items"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  def delete(conn, %{"project_id" => project_id, "id" => id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.delete_item_with_descendants(project_id, id) do
        {:ok, _result} ->
          json(conn, %{success: true})
        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "Item not found"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  defp fetch_project(project_id) do
    if String.ends_with?(project_id, "_backup") do
      case Projects.ensure_backup_project_exists(project_id) do
        {:ok, project} -> {:ok, project}
        _ -> {:error, :not_found}
      end
    else
      try do
        project = Projects.get_project!(project_id)
        {:ok, project}
      rescue
        Ecto.NoResultsError -> {:error, :not_found}
      end
    end
  end

  defp check_authorization(conn, project) do
    if project.require_password_for_access do
      authorized_ids = get_session(conn, :authorized_projects) || []
      if project.id in authorized_ids do
        :ok
      else
        {:error, :unauthorized}
      end
    else
      :ok
    end
  end
end
