defmodule GanttPhoenixWeb.PageController do
  use GanttPhoenixWeb, :controller

  def home(conn, _params) do
    # Render Gantt chart application
    render(conn, :gantt)
  end
end
