defmodule GanttPhoenixWeb.PageController do
  use GanttPhoenixWeb, :controller

  def home(conn, _params) do
    # Render Gantt chart application
    render(conn, :gantt)
  end

  def introduce(conn, _params) do
    # Render introduce page with custom layout
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> render(:introduce)
  end
end
