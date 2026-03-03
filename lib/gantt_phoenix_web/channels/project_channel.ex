defmodule GanttPhoenixWeb.ProjectChannel do
  use GanttPhoenixWeb, :channel

  require Logger

  @impl true
  def join("project:" <> project_id, payload, socket) do
    Logger.info("ProjectChannel: Joining project:#{project_id}")

    # SECURITY: Validate that payload project_id matches the channel topic
    client_project_id = payload["project_id"] || payload[:project_id]

    if client_project_id != nil and client_project_id != project_id do
      Logger.warning("ProjectChannel: JOIN DENIED - project_id mismatch. Topic: #{project_id}, Payload: #{client_project_id}")
      {:error, %{reason: "project_id mismatch"}}
    else
      # Use project_id from the channel topic (trusted source)
      password = payload["password"] || payload[:password]

      # 프로젝트가 실제로 존재하는지 확인
      try do
        project = GanttPhoenix.Projects.get_project!(project_id)
      # Logger.info("ProjectChannel: Found project #{project.id}")

        # 프로젝트가 존재하면 조인 허용 (비밀번호가 없거나 이미 인증된 경우)
        # 세션에서도 확인 시도
        authorized_projects = get_session(socket, :authorized_projects) || []

        token = payload["token"] || payload[:token]

        is_session_authorized = project_id in authorized_projects
        is_password_authorized = verify_password(project, password)
        is_token_authorized = verify_token(token, project_id)

        # 멤버 토큰 인증
        member_token = payload["member_token"] || payload[:member_token]
        is_member_authorized = verify_member_token(member_token, project_id)

        Logger.info("ProjectChannel: Auth Check - Session: #{is_session_authorized}, Password: #{is_password_authorized}, Token: #{is_token_authorized}, Member: #{is_member_authorized}")

        is_authorized =
          not project.require_password_for_access or
          is_session_authorized or
          is_password_authorized or
          is_token_authorized or
          is_member_authorized

        if is_authorized do
          Logger.info("ProjectChannel: JOIN ALLOWED for #{project_id}")

          # 멤버 역할 결정
          member_role = cond do
            is_password_authorized -> "owner"
            is_session_authorized -> "owner"
            is_token_authorized -> "owner"
            is_member_authorized -> get_member_role_from_token(member_token, project_id)
            true -> "viewer"
          end

          {:ok, socket
            |> assign(:project_id, project_id)
            |> assign(:member_role, member_role)}
        else
          Logger.warning("ProjectChannel: JOIN DENIED for #{project_id} - Unauthorized")
          {:error, %{reason: "unauthorized"}}
        end
      rescue
        Ecto.NoResultsError ->
          Logger.error("ProjectChannel: JOIN DENIED - Project #{project_id} not found")
          {:error, %{reason: "not_found"}}
      end
    end
  end

  defp verify_token(nil, _project_id), do: false
  defp verify_token(token, project_id) do
    case Phoenix.Token.verify(GanttPhoenixWeb.Endpoint, "project_auth", token, max_age: 604_800) do
      {:ok, ^project_id} -> true
      _ -> false
    end
  end

  defp verify_password(_project, nil), do: false
  defp verify_password(project, password) do
    result = GanttPhoenix.Projects.authenticate_project(project.id, password)
    case result do
      {:ok, _} ->
        Logger.info("ProjectChannel: Password verification SUCCESS")
        true
      {:error, reason} ->
        Logger.warning("ProjectChannel: Password verification FAILED - #{inspect(reason)}")
        false
    end
  end

  # 작업 생성 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("task:create", %{"task" => task}, socket) do
    project_id = socket.assigns[:project_id]

    if socket.assigns[:member_role] == "viewer" do
      {:reply, {:error, %{reason: "viewer_cannot_write"}}, socket}
    else
      # SECURITY: Validate task data before broadcasting
      case validate_task_create(task, project_id) do
        {:ok, validated_task} ->
          broadcast_from!(socket, "task:created", %{task: validated_task})
          {:reply, :ok, socket}

        {:error, reason} ->
          {:reply, {:error, %{reason: reason}}, socket}
      end
    end
  end

  # 작업 수정 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("task:update", %{"task" => task}, socket) do
    project_id = socket.assigns[:project_id]

    if socket.assigns[:member_role] == "viewer" do
      {:reply, {:error, %{reason: "viewer_cannot_write"}}, socket}
    else
      # SECURITY: Validate task exists and belongs to project
      case validate_task_update(task, project_id) do
        {:ok, validated_task} ->
          broadcast_from!(socket, "task:updated", %{task: validated_task})
          {:reply, :ok, socket}

        {:error, reason} ->
          {:reply, {:error, %{reason: reason}}, socket}
      end
    end
  end

  # 작업 삭제 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("task:delete", %{"taskId" => task_id}, socket) do
    project_id = socket.assigns[:project_id]

    if socket.assigns[:member_role] == "viewer" do
      {:reply, {:error, %{reason: "viewer_cannot_write"}}, socket}
    else
      # SECURITY: Verify task exists and belongs to project
      case validate_task_exists(task_id, project_id) do
        :ok ->
          broadcast_from!(socket, "task:deleted", %{taskId: task_id})
          {:reply, :ok, socket}

        {:error, reason} ->
          {:reply, {:error, %{reason: reason}}, socket}
      end
    end
  end

  # 작업 순서 변경 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("tasks:reorder", %{"tasks" => tasks}, socket) do
    if socket.assigns[:member_role] == "viewer" do
      {:reply, {:error, %{reason: "viewer_cannot_write"}}, socket}
    else
      broadcast_from!(socket, "tasks:reordered", %{tasks: tasks})
      {:reply, :ok, socket}
    end
  end

  # 디버깅용 ping/pong — 채널이 살아있는지 확인
  @impl true
  def handle_in("sync:ping", _payload, socket) do
    Logger.info("[ProjectChannel] sync:ping received, broadcasting sync:pong")
    broadcast!(socket, "sync:pong", %{time: DateTime.utc_now() |> to_string()})
    {:reply, :ok, socket}
  end

  defp get_member_role_from_token(nil, _project_id), do: "viewer"
  defp get_member_role_from_token(raw_token, project_id) do
    case GanttPhoenix.Members.verify_token(raw_token) do
      {:ok, member} when member.project_id == project_id -> member.role
      _ -> "viewer"
    end
  end

  defp verify_member_token(nil, _project_id), do: false
  defp verify_member_token(raw_token, project_id) do
    case GanttPhoenix.Members.verify_token(raw_token) do
      {:ok, member} when member.project_id == project_id -> true
      _ -> false
    end
  end

  # 헬퍼 함수: 세션에서 값 가져오기
  defp get_session(socket, key) do
    case socket.assigns[:session] do
      nil ->
        nil
      session ->
        # atom 키와 문자열 키 모두 시도
        Map.get(session, key) || Map.get(session, to_string(key))
    end
  end

  # SECURITY: Task validation helpers
  defp validate_task_create(task, project_id) do
    # Ensure task belongs to correct project
    task_with_project = Map.put(task, "project_id", project_id)

    # Basic validation: required fields
    cond do
      !is_binary(task["id"]) or String.length(task["id"]) == 0 ->
        {:error, "task_id_required"}

      !is_binary(task["name"]) or String.length(task["name"]) == 0 ->
        {:error, "task_name_required"}

      String.length(task["name"]) > 500 ->
        {:error, "task_name_too_long"}

      true ->
        {:ok, task_with_project}
    end
  end

  defp validate_task_update(task, project_id) do
    task_id = task["id"]

    cond do
      !is_binary(task_id) or String.length(task_id) == 0 ->
        {:error, "task_id_required"}

      !task_exists?(task_id, project_id) ->
        {:error, "task_not_found"}

      is_binary(task["name"]) and String.length(task["name"]) > 500 ->
        {:error, "task_name_too_long"}

      true ->
        {:ok, task}
    end
  end

  defp validate_task_exists(task_id, project_id) do
    if task_exists?(task_id, project_id) do
      :ok
    else
      {:error, "task_not_found"}
    end
  end

  defp task_exists?(task_id, project_id) do
    case GanttPhoenix.Tasks.get_item(project_id, task_id) do
      nil -> false
      _task -> true
    end
  end
end
