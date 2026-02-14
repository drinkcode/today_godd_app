defmodule GanttPhoenixWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :gantt_phoenix

  # 세션은 쿠키에 저장되고 서명됩니다.
  # 이는 내용을 읽을 수 있지만 변조할 수 없음을 의미합니다.
  # 암호화하려면 :encryption_salt를 설정하세요.
  @session_options [
    store: :cookie,
    key: "_gantt_phoenix_key",
    signing_salt: "FEsiMiaQ",
    same_site: "Lax",
    max_age: 604_800  # 7일 (초 단위) - 프로젝트 인증 정보 유지 시간
  ]

  socket "/live", Phoenix.LiveView.Socket, websocket: [connect_info: [session: @session_options]]
  socket "/socket", GanttPhoenixWeb.UserSocket, websocket: [connect_info: [session: @session_options]], longpoll: false

  # "priv/static" 디렉토리의 정적 파일을 "/"에서 제공합니다.
  #
  # 프로덕션에서 정적 파일을 배포할 때 phx.digest를 실행하는 경우
  # gzip을 true로 설정해야 합니다.
  plug Plug.Static,
    at: "/",
    from: :gantt_phoenix,
    gzip: false,
    only: GanttPhoenixWeb.static_paths()

  # 코드 리로딩은 엔드포인트의 :code_reloader 설정에서
  # 명시적으로 활성화할 수 있습니다.
  if code_reloading? do
    socket "/phoenix/live_reload/socket", Phoenix.LiveReloader.Socket
    plug Phoenix.LiveReloader
    plug Phoenix.CodeReloader
    plug Phoenix.Ecto.CheckRepoStatus, otp_app: :gantt_phoenix
  end

  plug Phoenix.LiveDashboard.RequestLogger,
    param_key: "request_logger",
    cookie_key: "request_logger"

  plug Plug.RequestId
  plug Plug.Telemetry, event_prefix: [:phoenix, :endpoint]

  plug Plug.Parsers,
    parsers: [:urlencoded, :multipart, :json],
    pass: ["*/*"],
    json_decoder: Phoenix.json_library()

  plug Plug.MethodOverride
  plug Plug.Head
  plug Plug.Session, @session_options
  plug GanttPhoenixWeb.Router
end