defmodule GanttPhoenixWeb.ProjectChannel do
  use GanttPhoenixWeb, :channel

  @impl true
  def join("project:" <> project_id, payload, socket) do
    IO.inspect(payload, label: "Join payload")
    IO.inspect(project_id, label: "Joining project")

    # payload에서 project_id 가져오기 (클라이언트가 전달)
    client_project_id = payload["project_id"] || project_id

    # 프로젝트가 실제로 존재하는지 확인
    try do
      project = GanttPhoenix.Projects.get_project!(client_project_id)
      IO.inspect(project, label: "Found project")

      # 프로젝트가 존재하면 조인 허용 (비밀번호가 없거나 이미 인증된 경우)
      # 세션에서도 확인 시도
      authorized_projects = get_session(socket, :authorized_projects) || []

      is_authorized =
        project.password_hash == nil or
        client_project_id in authorized_projects or
        project_id in authorized_projects

      if is_authorized do
        IO.inspect("JOIN ALLOWED", label: "Authorization")
        {:ok, assign(socket, :project_id, client_project_id)}
      else
        IO.inspect("JOIN DENIED - needs password authentication", label: "Authorization")
        {:error, %{reason: "unauthorized"}}
      end
    rescue
      Ecto.NoResultsError ->
        IO.inspect("JOIN DENIED - project not found", label: "Authorization")
        {:error, %{reason: "not_found"}}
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
