defmodule GanttPhoenixWeb.TaskDetailController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Slug
  alias GanttPhoenixWeb.SEO

  # GET /project/:project_id/t/:task_id/:slug
  def show(conn, %{"project_id" => pid, "task_id" => tid, "slug" => slug}) do
    with {:ok, project} <- fetch_project(pid),
         :ok <- check_read_access(conn, project),
         %{} = task <- Tasks.get_item(pid, tid) do
      expected_slug = Slug.generate(task.name)

      if slug != expected_slug do
        conn
        |> put_status(301)
        |> redirect(to: ~p"/project/#{pid}/t/#{tid}/#{expected_slug}")
      else
        render_task_detail(conn, project, task, pid, tid)
      end
    else
      nil -> conn |> put_status(:not_found) |> put_view(GanttPhoenixWeb.ErrorHTML) |> render(:"404")
      {:error, :not_found} -> conn |> put_status(:not_found) |> put_view(GanttPhoenixWeb.ErrorHTML) |> render(:"404")
      {:error, :unauthorized} -> conn |> put_status(:not_found) |> put_view(GanttPhoenixWeb.ErrorHTML) |> render(:"404")
    end
  end

  # GET /project/:project_id/t/:task_id (no slug → redirect)
  def show_redirect(conn, %{"project_id" => pid, "task_id" => tid}) do
    with {:ok, project} <- fetch_project(pid),
         :ok <- check_read_access(conn, project),
         %{} = task <- Tasks.get_item(pid, tid) do
      slug = Slug.generate(task.name)

      conn
      |> put_status(301)
      |> redirect(to: ~p"/project/#{pid}/t/#{tid}/#{slug}")
    else
      _ -> conn |> put_status(:not_found) |> put_view(GanttPhoenixWeb.ErrorHTML) |> render(:"404")
    end
  end

  defp render_task_detail(conn, project, task, pid, tid) do
    children = if task.is_group, do: Tasks.get_children(pid, tid), else: []
    parent_chain = Tasks.build_parent_chain(pid, task.parent_id)

    json_ld =
      if task.is_group do
        [
          SEO.breadcrumb_json_ld(conn, project, parent_chain, task),
          SEO.group_itemlist_json_ld(conn, project, task, children)
        ]
      else
        [
          SEO.breadcrumb_json_ld(conn, project, parent_chain, task),
          SEO.task_event_json_ld(conn, project, task)
        ]
      end

    conn
    |> assign(:project, project)
    |> assign(:task, task)
    |> assign(:children, children)
    |> assign(:parent_chain, parent_chain)
    |> assign(:page_title, "#{task.name} - #{project.name}")
    |> assign(:meta_description, build_meta_description(task, project))
    |> assign(:og_image, project.thumbnail_url)
    |> assign(:canonical_url, canonical_url(conn, pid, task))
    |> assign(:json_ld, json_ld)
    |> render(:show)
  end

  defp build_meta_description(task, project) do
    desc = cond do
      task.description && String.length(task.description) > 0 ->
        task.description |> String.replace(~r/<[^>]+>/, "") |> String.slice(0, 150)
      task.is_group ->
        "#{project.name} 프로젝트의 #{task.name} 그룹"
      true ->
        dates = if task.start_date && task.end_date do
          " (#{task.start_date} ~ #{task.end_date})"
        else
          ""
        end
        "#{project.name} 프로젝트의 #{task.name}#{dates}"
    end

    String.trim(desc)
  end

  defp canonical_url(conn, pid, task) do
    slug = Slug.generate(task.name)
    GanttPhoenixWeb.Endpoint.url() <> "/project/#{pid}/t/#{task.id}/#{slug}"
  end

  defp fetch_project(project_id) do
    try do
      project = Projects.get_project!(project_id)
      {:ok, project}
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp check_read_access(conn, project) do
    if project.require_password_for_access do
      authorized_ids = get_session(conn, :authorized_projects) || []
      if project.id in authorized_ids, do: :ok, else: {:error, :unauthorized}
    else
      :ok
    end
  end

end
