defmodule GanttPhoenixWeb.Broadcast do
  @moduledoc """
  REST API 컨트롤러에서 데이터 변경 시 WebSocket 클라이언트에 알리는 헬퍼 모듈.
  """

  require Logger

  @doc """
  프로젝트 채널에 이벤트를 브로드캐스트합니다.

  ## Events
  - "task:created"    - 작업 생성
  - "task:updated"    - 작업 수정
  - "task:deleted"    - 작업 삭제
  - "tasks:reordered" - 작업 순서 변경
  """
  def notify(project_id, event, payload \\ %{}) do
    topic = "project:#{project_id}"

    Task.Supervisor.start_child(GanttPhoenix.TaskSupervisor, fn ->
      Logger.info("[Broadcast] #{event} → #{topic}")

      try do
        GanttPhoenixWeb.Endpoint.broadcast!(topic, event, payload)
      rescue
        e ->
          Logger.error("[Broadcast] FAILED: #{event} → #{topic}: #{inspect(e)}")
      end
    end)
  end
end
