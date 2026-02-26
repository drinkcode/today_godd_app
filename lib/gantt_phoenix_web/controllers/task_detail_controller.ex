defmodule GanttPhoenixWeb.TaskDetailController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Slug
  alias GanttPhoenixWeb.SEO

  # GET /project/:project_id/t/:task_id/:slug
  def show(conn, %{"project_id" => pid, "task_id" => tid, "slug" => slug}) do
    with {:ok, project} <- fetch_project(pid) do
      case check_read_access(conn, project) do
        :ok ->
          if project.e2e_enabled do
            render_encrypted_notice(conn, project)
          else
            case Tasks.get_item(pid, tid) do
              nil ->
                render_404(conn)

              task ->
                expected_slug = Slug.generate(task.name)

                if slug != expected_slug do
                  conn
                  |> put_status(301)
                  |> redirect(to: ~p"/project/#{pid}/t/#{tid}/#{expected_slug}")
                else
                  render_task_detail(conn, project, task, pid, tid)
                end
            end
          end

        {:error, :requires_password} ->
          render_password_required(conn, project)
      end
    else
      {:error, :not_found} -> render_404(conn)
    end
  end

  # GET /project/:project_id/t/:task_id (no slug → redirect)
  def show_redirect(conn, %{"project_id" => pid, "task_id" => tid}) do
    with {:ok, project} <- fetch_project(pid) do
      case check_read_access(conn, project) do
        :ok ->
          if project.e2e_enabled do
            render_encrypted_notice(conn, project)
          else
            case Tasks.get_item(pid, tid) do
              nil ->
                render_404(conn)

              task ->
                slug = Slug.generate(task.name)

                conn
                |> put_status(301)
                |> redirect(to: ~p"/project/#{pid}/t/#{tid}/#{slug}")
            end
          end

        {:error, :requires_password} ->
          render_password_required(conn, project)
      end
    else
      {:error, :not_found} -> render_404(conn)
    end
  end

  # POST /project/:project_id/authenticate
  def authenticate(conn, %{"project_id" => pid, "password" => password} = params) do
    redirect_to = Map.get(params, "redirect_to", "/project/#{pid}")

    case Projects.authenticate_project(pid, String.trim(password)) do
      {:ok, _project} ->
        authorized = get_session(conn, :authorized_projects) || []
        authorized = [pid | Enum.reject(authorized, &(&1 == pid))] |> Enum.take(10)

        # Open redirect prevention: only allow paths starting with /project/
        safe_redirect =
          if String.starts_with?(redirect_to, "/project/"),
            do: redirect_to,
            else: "/project/#{pid}"

        conn
        |> put_session(:authorized_projects, authorized)
        |> redirect(to: safe_redirect)

      {:error, _reason} ->
        project = Projects.get_project!(pid)

        conn
        |> put_status(403)
        |> put_flash(:error, "비밀번호가 올바르지 않습니다.")
        |> assign(:project, project)
        |> assign(:page_title, "비밀번호 입력 - #{project.name}")
        |> assign(:meta_description, "이 프로젝트에 접근하려면 비밀번호가 필요합니다.")
        |> assign(:redirect_to, redirect_to)
        |> render(:password_required)
    end
  end

  # --- Private helpers ---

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

  defp render_encrypted_notice(conn, project) do
    conn
    |> assign(:project, project)
    |> assign(:page_title, "암호화된 프로젝트 - #{project.name}")
    |> assign(:meta_description, "이 프로젝트는 완전 암호화(E2E)가 적용되어 있습니다. 프로젝트에 직접 접속하여 내용을 확인하세요.")
    |> assign(:redirect_to, "/project/#{project.id}")
    |> render(:encrypted_notice)
  end

  defp render_password_required(conn, project) do
    conn
    |> put_status(403)
    |> assign(:project, project)
    |> assign(:page_title, "비밀번호 입력 - #{project.name}")
    |> assign(:meta_description, "이 프로젝트에 접근하려면 비밀번호가 필요합니다.")
    |> assign(:redirect_to, conn.request_path)
    |> render(:password_required)
  end

  defp render_404(conn) do
    conn
    |> put_status(:not_found)
    |> put_view(GanttPhoenixWeb.ErrorHTML)
    |> render(:"404")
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
      if project.id in authorized_ids, do: :ok, else: {:error, :requires_password}
    else
      :ok
    end
  end
end
