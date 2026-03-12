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
         :ok <- check_authorization(conn, project, :write),
         :ok <- check_owner_only(conn, project_id) do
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
      {:error, :forbidden_viewer} ->
        conn |> put_status(:forbidden) |> json(%{error: "Only project owner can perform bulk operations"})
    end
  end

  # ===========================================================================
  # POST /api/files/:project_id/items/create — single item creation
  # ===========================================================================

  def create_one(conn, %{"project_id" => project_id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write),
         :ok <- check_member_create_access(conn, project_id) do
      e2e = project.e2e_enabled || false
      params = maybe_auto_assign(conn, project_id, params)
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
      {:error, :forbidden_viewer} ->
        conn |> put_status(:forbidden) |> json(%{error: "Viewer cannot modify tasks"})
    end
  end

  # ===========================================================================
  # PATCH /api/files/:project_id/items/:id — single item update
  # ===========================================================================

  def update_one(conn, %{"project_id" => project_id, "id" => id} = params) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project, :write),
         :ok <- check_member_write_access(conn, project_id, id) do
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
      {:error, :forbidden_viewer} ->
        conn |> put_status(:forbidden) |> json(%{error: "Viewer cannot modify tasks"})
      {:error, :forbidden_not_assignee} ->
        conn |> put_status(:forbidden) |> json(%{error: "You can only edit tasks assigned to you"})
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
         :ok <- check_authorization(conn, project, :write),
         :ok <- check_member_write_access(conn, project_id, id) do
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
      {:error, :forbidden_viewer} ->
        conn |> put_status(:forbidden) |> json(%{error: "Viewer cannot modify tasks"})
      {:error, :forbidden_not_assignee} ->
        conn |> put_status(:forbidden) |> json(%{error: "You can only edit tasks assigned to you"})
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
    "tagPriorities" => :tag_priorities,
    "assigneeMemberId" => :assignee_member_id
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

  # ===========================================================================
  # 멤버 역할 기반 권한 검증
  # ===========================================================================

  # 세션에서 멤버 역할 추출. nil → :owner (비밀번호 접속 = 관리자)
  defp get_member_role(conn, project_id) do
    member_sessions = get_session(conn, :member_sessions) || %{}
    case Map.get(member_sessions, project_id) do
      nil -> :owner
      info -> info
    end
  end

  # 태스크 수정/삭제 권한: owner 항상 OK, viewer 차단, editor 본인 담당만
  defp check_member_write_access(conn, project_id, task_id) do
    # API 키 인증은 멤버 역할 체크 우회
    if conn.assigns[:api_key] != nil do
      :ok
    else
      case get_member_role(conn, project_id) do
        :owner -> :ok
        %{role: "owner"} -> :ok
        %{role: "viewer"} -> {:error, :forbidden_viewer}
        %{role: "editor", id: member_id} ->
          case Tasks.get_item(project_id, task_id) do
            nil -> {:error, :not_found}
            item ->
              if item.assignee_member_id == member_id do
                :ok
              else
                {:error, :forbidden_not_assignee}
              end
          end
        _ -> {:error, :unauthorized}
      end
    end
  end

  # 태스크 생성 권한: owner/editor OK, viewer 차단
  defp check_member_create_access(conn, project_id) do
    if conn.assigns[:api_key] != nil do
      :ok
    else
      case get_member_role(conn, project_id) do
        :owner -> :ok
        %{role: "owner"} -> :ok
        %{role: "editor"} -> :ok
        %{role: "viewer"} -> {:error, :forbidden_viewer}
        _ -> {:error, :unauthorized}
      end
    end
  end

  # 벌크 작업: owner만 허용
  defp check_owner_only(conn, project_id) do
    if conn.assigns[:api_key] != nil do
      :ok
    else
      case get_member_role(conn, project_id) do
        :owner -> :ok
        %{role: "owner"} -> :ok
        _ -> {:error, :forbidden_viewer}
      end
    end
  end

  # Editor가 태스크 생성 시 자동 담당 할당
  defp maybe_auto_assign(conn, project_id, params) do
    if conn.assigns[:api_key] != nil do
      params
    else
      case get_member_role(conn, project_id) do
        %{role: "editor", id: member_id} ->
          Map.put(params, "assigneeMemberId", member_id)
        _ ->
          params
      end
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
        member_sessions = get_session(conn, :member_sessions) || %{}
        has_member_session = Map.has_key?(member_sessions, project.id)

        if project.id in pw_verified or has_member_session do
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
end
