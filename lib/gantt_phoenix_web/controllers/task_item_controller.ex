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
      e2e = project.e2e_enabled || false
      json(conn, Enum.map(items, &Tasks.convert_db_to_frontend(&1, e2e)))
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
  # POST /api/files/:project_id/items — bulk replace (legacy/backup)
  # ===========================================================================

  def update_all(conn, %{"project_id" => project_id, "_json" => items_params}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
      e2e = project.e2e_enabled || false
      case Tasks.replace_all_items(project_id, items_params, e2e) do
        {:ok, _} ->
          Broadcast.notify(project_id, "task:updated")
          items = Tasks.list_items(project_id)
          json(conn, Enum.map(items, &Tasks.convert_db_to_frontend(&1, e2e)))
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
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # POST /api/files/:project_id/items/create — single item creation
  # ===========================================================================

  def create_one(conn, %{"project_id" => project_id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
      e2e = project.e2e_enabled || false
      attrs = Tasks.convert_frontend_to_db(params, project_id, params["sortOrder"] || 0, e2e)

      case Tasks.create_item(attrs) do
        {:ok, item} ->
          frontend = Tasks.convert_db_to_frontend(item, e2e)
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
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # PATCH /api/files/:project_id/items/:id — single item update
  # ===========================================================================

  def update_one(conn, %{"project_id" => project_id, "id" => id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
      e2e = project.e2e_enabled || false
      attrs = convert_patch_params(params, e2e)

      case Tasks.update_item(id, attrs) do
        {:ok, item} ->
          frontend = Tasks.convert_db_to_frontend(item, e2e)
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
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/items/reorder — batch reorder
  # ===========================================================================

  def reorder(conn, %{"project_id" => project_id, "_json" => items_order}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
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
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/items/reorder-tag-group
  # ===========================================================================

  def reorder_tag_group(conn, %{"project_id" => project_id, "tagPath" => tag_path, "orderedTaskIds" => task_ids}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
      if project.e2e_enabled do
        # E2E: tag_priorities는 암호화되어 있으므로 서버에서 직접 수정 불가
        conn
        |> put_status(:bad_request)
        |> json(%{error: "E2E 프로젝트는 클라이언트에서 태그 재정렬을 처리합니다."})
      else
        case Tasks.reorder_tag_group(project_id, tag_path, task_ids) do
          {:ok, _} ->
            Broadcast.notify(project_id, "tasks:reordered")
            json(conn, %{success: true})
          {:error, reason} ->
            conn
            |> put_status(:unprocessable_entity)
            |> json(%{error: "Tag group reorder failed: #{inspect(reason)}"})
        end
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
  # DELETE /api/files/:project_id/items/:id
  # ===========================================================================

  def delete(conn, %{"project_id" => project_id, "id" => id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write) do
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
      {:error, :forbidden_read_only} ->
        conn |> put_status(:forbidden) |> json(%{error: "API key has read-only permission"})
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

  @e2e_camel_to_snake %{
    "encryptedName" => :encrypted_name,
    "encryptedDescription" => :encrypted_description,
    "encryptedTags" => :encrypted_tags,
    "encryptedTagPriorities" => :encrypted_tag_priorities
  }

  defp convert_patch_params(params, e2e_enabled) do
    base =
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

    if e2e_enabled do
      e2e_fields =
        Enum.reduce(@e2e_camel_to_snake, %{}, fn {camel_key, snake_key}, acc ->
          case Map.get(params, camel_key) do
            nil -> acc
            value ->
              decoded = case Base.decode64(value) do
                {:ok, binary} -> binary
                :error -> nil
              end
              Map.put(acc, snake_key, decoded)
          end
        end)

      # E2E mode: replace plaintext fields with placeholders
      base
      |> Map.merge(e2e_fields)
      |> then(fn attrs ->
        attrs = if Map.has_key?(e2e_fields, :encrypted_name), do: Map.put(attrs, :name, "[encrypted]"), else: attrs
        attrs = if Map.has_key?(e2e_fields, :encrypted_description), do: Map.put(attrs, :description, ""), else: attrs
        attrs = if Map.has_key?(e2e_fields, :encrypted_tags), do: Map.put(attrs, :tags, []), else: attrs
        if Map.has_key?(e2e_fields, :encrypted_tag_priorities), do: Map.put(attrs, :tag_priorities, %{}), else: attrs
      end)
    else
      base
    end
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

  defp check_authorization(conn, project, required_permission \\ :read) do
    cond do
      # API key auth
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

      # Session-cookie auth
      project.require_password_for_access ->
        pw_verified = get_session(conn, :password_verified_projects) || []
        if project.id in pw_verified do
          :ok
        else
          {:error, :unauthorized}
        end

      true ->
        :ok
    end
  end
end
