defmodule GanttPhoenixWeb.SitemapController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Slug

  def index(conn, _params) do
    projects = Projects.list_projects()

    # Only include public projects that don't require password for access
    public_projects =
      projects
      |> Enum.reject(fn p -> p.require_password_for_access end)

    base_url = GanttPhoenixWeb.Endpoint.url()

    urls = build_urls(base_url, public_projects)

    conn
    |> put_resp_content_type("application/xml")
    |> send_resp(200, render_sitemap(urls))
  end

  defp build_urls(base_url, projects) do
    static_urls = [
      %{loc: base_url <> "/", priority: "1.0", changefreq: "daily"},
      %{loc: base_url <> "/introduce", priority: "0.8", changefreq: "weekly"},
      %{loc: base_url <> "/projects", priority: "0.8", changefreq: "daily"}
    ]

    project_urls =
      Enum.flat_map(projects, fn project ->
        project_url = %{
          loc: base_url <> "/project/#{project.id}",
          priority: "0.7",
          changefreq: "daily"
        }

        task_urls =
          Tasks.list_items(project.id)
          |> Enum.map(fn task ->
            slug = Slug.generate(task.name)
            %{
              loc: base_url <> "/project/#{project.id}/t/#{task.id}/#{slug}",
              priority: if(task.is_group, do: "0.6", else: "0.5"),
              changefreq: "weekly"
            }
          end)

        [project_url | task_urls]
      end)

    static_urls ++ project_urls
  end

  defp render_sitemap(urls) do
    entries =
      urls
      |> Enum.map(fn url ->
        """
          <url>
            <loc>#{escape_xml(url.loc)}</loc>
            <changefreq>#{url.changefreq}</changefreq>
            <priority>#{url.priority}</priority>
          </url>
        """
      end)
      |> Enum.join("")

    """
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    #{entries}</urlset>
    """
  end

  defp escape_xml(str) do
    str
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
    |> String.replace("'", "&apos;")
  end
end
