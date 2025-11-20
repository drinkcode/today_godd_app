defmodule GanttPhoenixWeb.ProjectChannel do
  use GanttPhoenixWeb, :channel

  @impl true
  require Logger

  @impl true
  def join("project:" <> project_id, payload, socket) do
    Logger.info("ProjectChannel: Joining project:#{project_id} with payload: #{inspect(payload)}")

    # payload에서 project_id 가져오기 (클라이언트가 전달)
    client_project_id = payload["project_id"] || payload[:project_id] || project_id
    password = payload["password"] || payload[:password]

    # 프로젝트가 실제로 존재하는지 확인
    try do
      project = GanttPhoenix.Projects.get_project!(client_project_id)
      # Logger.info("ProjectChannel: Found project #{project.id}")

      # 프로젝트가 존재하면 조인 허용 (비밀번호가 없거나 이미 인증된 경우)
      # 세션에서도 확인 시도
      authorized_projects = get_session(socket, :authorized_projects) || []

      is_session_authorized = client_project_id in authorized_projects or project_id in authorized_projects
      is_password_authorized = verify_password(project, password)

      Logger.info("ProjectChannel: Auth Check - Session: #{is_session_authorized}, Password: #{is_password_authorized}, HasHash: #{project.password_hash != nil}")

      is_authorized =
        project.password_hash == nil or
        is_session_authorized or
        is_password_authorized

      if is_authorized do
        Logger.info("ProjectChannel: JOIN ALLOWED for #{project_id}")
        {:ok, assign(socket, :project_id, client_project_id)}
      else
        Logger.warning("ProjectChannel: JOIN DENIED for #{project_id} - Unauthorized")
        {:error, %{reason: "unauthorized"}}
      end
    rescue
      Ecto.NoResultsError ->
        Logger.error("ProjectChannel: JOIN DENIED - Project #{client_project_id} not found")
        {:error, %{reason: "not_found"}}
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
    IO.inspect(task, label: "Broadcasting task:created")
    broadcast_from!(socket, "task:created", %{task: task})
    {:reply, :ok, socket}
  end

  # 작업 수정 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("task:update", %{"task" => task}, socket) do
    broadcast_from!(socket, "task:updated", %{task: task})
    {:reply, :ok, socket}
  end

  # 작업 삭제 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("task:delete", %{"taskId" => task_id}, socket) do
    broadcast_from!(socket, "task:deleted", %{taskId: task_id})
    {:reply, :ok, socket}
  end

  # 작업 순서 변경 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("tasks:reorder", %{"tasks" => tasks}, socket) do
    broadcast_from!(socket, "tasks:reordered", %{tasks: tasks})
    {:reply, :ok, socket}
  end

  # Canvas 노트 생성/수정 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("canvas:note:update", %{"note" => note}, socket) do
    broadcast_from!(socket, "canvas:note:updated", %{note: note})
    {:reply, :ok, socket}
  end

  # Canvas 노트 삭제 이벤트 (클라이언트가 보내는 이벤트)
  @impl true
  def handle_in("canvas:note:delete", %{"noteId" => note_id}, socket) do
    broadcast_from!(socket, "canvas:note:deleted", %{noteId: note_id})
    {:reply, :ok, socket}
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
end
