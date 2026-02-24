defmodule GanttPhoenixWeb.TaskItemController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Projects
  alias GanttPhoenixWeb.Broadcast

  # ===========================================================================
  # GET /api/files/:project_id/items
  # ===========================================================================

  def index(conn, %{"project_id" => project_id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      items = Tasks.list_items(project_id)
      json(conn, Enum.map(items, &Tasks.convert_db_to_frontend/1))
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # POST /api/files/:project_id/items — bulk replace (legacy/backup)
  # ===========================================================================

  def update_all(conn, %{"project_id" => project_id, "_json" => items_params}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.replace_all_items(project_id, items_params) do
        {:ok, _} ->
          Broadcast.notify(project_id, "task:updated")
          items = Tasks.list_items(project_id)
          json(conn, Enum.map(items, &Tasks.convert_db_to_frontend/1))
        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Failed to update items: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # POST /api/files/:project_id/items/create — single item creation
  # ===========================================================================

  def create_one(conn, %{"project_id" => project_id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      attrs = Tasks.convert_frontend_to_db(params, project_id, params["sortOrder"] || 0)

      case Tasks.create_item(attrs) do
        {:ok, item} ->
          frontend = Tasks.convert_db_to_frontend(item)
          Broadcast.notify(project_id, "task:created", %{task: frontend})
          conn
          |> put_status(:created)
          |> json(frontend)
        {:error, changeset} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Creation failed", details: inspect(changeset.errors)})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # PATCH /api/files/:project_id/items/:id — single item update
  # ===========================================================================

  def update_one(conn, %{"project_id" => project_id, "id" => id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      attrs = convert_patch_params(params)

      case Tasks.update_item(id, attrs) do
        {:ok, item} ->
          frontend = Tasks.convert_db_to_frontend(item)
          Broadcast.notify(project_id, "task:updated", %{task: frontend})
          json(conn, frontend)
        {:error, :not_found} ->
          conn |> put_status(:not_found) |> json(%{error: "Item not found"})
        {:error, changeset} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Update failed", details: inspect(changeset.errors)})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/items/reorder — batch reorder
  # ===========================================================================

  def reorder(conn, %{"project_id" => project_id, "_json" => items_order}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.reorder_items(project_id, items_order) do
        {:ok, _} ->
          Broadcast.notify(project_id, "tasks:reordered")
          json(conn, %{success: true})
        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Reorder failed: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/items/reorder-tag-group
  # ===========================================================================

  def reorder_tag_group(conn, %{"project_id" => project_id, "tagPath" => tag_path, "orderedTaskIds" => task_ids}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.reorder_tag_group(project_id, tag_path, task_ids) do
        {:ok, _} ->
          Broadcast.notify(project_id, "tasks:reordered")
          json(conn, %{success: true})
        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Tag group reorder failed: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # DELETE /api/files/:project_id/items/:id
  # ===========================================================================

  def delete(conn, %{"project_id" => project_id, "id" => id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      case Tasks.delete_item_with_descendants(project_id, id) do
        {:ok, _count} ->
          Broadcast.notify(project_id, "task:deleted", %{taskId: id})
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

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  @camel_to_snake %{
    "name" => :name,
    "isGroup" => :is_group,
    "parentId" => :parent_id,
    "sortOrder" => :sort_order,
    "color" => :color,
    "isCollapsed" => :is_collapsed,
    "start" => :start_date,
    "end" => :end_date,
    "description" => :description,
    "pinToToday" => :pin_to_today,
    "pinToTop" => :pin_to_top,
    "tags" => :tags,
    "tagPriorities" => :tag_priorities
  }

  defp convert_patch_params(params) do
    Enum.reduce(@camel_to_snake, %{}, fn {camel_key, snake_key}, acc ->
      case Map.get(params, camel_key) do
        nil -> acc
        value ->
          converted =
            case snake_key do
              :parent_id -> normalize_parent_id(value)
              _ -> value
            end
          Map.put(acc, snake_key, converted)
      end
    end)
  end

  defp normalize_parent_id(nil), do: nil
  defp normalize_parent_id("null"), do: nil
  defp normalize_parent_id(""), do: nil
  defp normalize_parent_id(id), do: id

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
