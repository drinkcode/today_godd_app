defmodule GanttPhoenixWeb.PageController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects

  def home(conn, _params) do
    # Render Gantt chart application
    render(conn, :gantt)
  end

  def projects(conn, _params) do
    # Render projects list page with custom layout
    projects = Projects.list_projects()

    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:projects, projects)
    |> render(:projects)
  end

  def introduce(conn, _params) do
    # Render introduce page with custom layout
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> render(:introduce)
  end
end
