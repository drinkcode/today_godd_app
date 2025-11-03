defmodule GanttPhoenix.Repo do
  use Ecto.Repo,
    otp_app: :gantt_phoenix,
    adapter: Ecto.Adapters.Postgres
end
