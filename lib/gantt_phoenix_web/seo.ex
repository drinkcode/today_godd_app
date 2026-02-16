defmodule GanttPhoenixWeb.SEO do
  @moduledoc """
  JSON-LD structured data generators for SEO/AEO.
  """

  alias GanttPhoenix.Slug

  @doc "Event JSON-LD for individual tasks with dates."
  def task_event_json_ld(conn, project, task) do
    base = %{
      "@context" => "https://schema.org",
      "@type" => "Event",
      "name" => task.name,
      "url" => task_url(conn, project.id, task),
      "organizer" => %{
        "@type" => "Organization",
        "name" => project.name
      }
    }

    base
    |> maybe_put("description", task.description)
    |> maybe_put("startDate", task.start_date)
    |> maybe_put("endDate", task.end_date)
  end

  @doc "ItemList JSON-LD for groups with children."
  def group_itemlist_json_ld(conn, project, group, children) do
    items =
      children
      |> Enum.with_index(1)
      |> Enum.map(fn {child, pos} ->
        %{
          "@type" => "ListItem",
          "position" => pos,
          "name" => child.name,
          "url" => task_url(conn, project.id, child)
        }
      end)

    %{
      "@context" => "https://schema.org",
      "@type" => "ItemList",
      "name" => group.name,
      "numberOfItems" => length(children),
      "itemListElement" => items
    }
  end

  @doc "BreadcrumbList JSON-LD."
  def breadcrumb_json_ld(conn, project, parent_chain, current_task) do
    home_item = %{
      "@type" => "ListItem",
      "position" => 1,
      "name" => "홈",
      "item" => GanttPhoenixWeb.Endpoint.url() <> "/"
    }

    project_item = %{
      "@type" => "ListItem",
      "position" => 2,
      "name" => project.name,
      "item" => GanttPhoenixWeb.Endpoint.url() <> "/project/#{project.id}"
    }

    ancestor_items =
      parent_chain
      |> Enum.with_index(3)
      |> Enum.map(fn {ancestor, pos} ->
        %{
          "@type" => "ListItem",
          "position" => pos,
          "name" => ancestor.name,
          "item" => task_url(conn, project.id, ancestor)
        }
      end)

    current_item = %{
      "@type" => "ListItem",
      "position" => length(parent_chain) + 3,
      "name" => current_task.name,
      "item" => task_url(conn, project.id, current_task)
    }

    %{
      "@context" => "https://schema.org",
      "@type" => "BreadcrumbList",
      "itemListElement" => [home_item, project_item] ++ ancestor_items ++ [current_item]
    }
  end

  @doc "WebApplication JSON-LD for main/intro pages."
  def web_application_json_ld do
    %{
      "@context" => "https://schema.org",
      "@type" => "WebApplication",
      "name" => "오행시",
      "description" => "오늘도 행복한 시간을 기록하세요. 일상을 기록하는 간트 차트 메모장",
      "url" => GanttPhoenixWeb.Endpoint.url(),
      "applicationCategory" => "ProductivityApplication",
      "operatingSystem" => "Web"
    }
  end

  @doc "FAQPage JSON-LD for AEO on intro page."
  def faq_json_ld do
    %{
      "@context" => "https://schema.org",
      "@type" => "FAQPage",
      "mainEntity" => [
        %{
          "@type" => "Question",
          "name" => "오행시란 무엇인가요?",
          "acceptedAnswer" => %{
            "@type" => "Answer",
            "text" => "오행시는 간트 차트 기반의 일정 관리 웹 애플리케이션입니다. 프로젝트의 작업과 일정을 시각적으로 관리할 수 있습니다."
          }
        },
        %{
          "@type" => "Question",
          "name" => "무료로 사용할 수 있나요?",
          "acceptedAnswer" => %{
            "@type" => "Answer",
            "text" => "네, 오행시의 기본 기능은 무료로 사용할 수 있습니다. 공개 프로젝트를 만들어 간트 차트로 일정을 관리해 보세요."
          }
        }
      ]
    }
  end

  # --- Helpers ---

  defp task_url(_conn, project_id, task) do
    slug = Slug.generate(task.name)
    GanttPhoenixWeb.Endpoint.url() <> "/project/#{project_id}/t/#{task.id}/#{slug}"
  end

  defp maybe_put(map, _key, nil), do: map
  defp maybe_put(map, _key, ""), do: map
  defp maybe_put(map, key, value), do: Map.put(map, key, value)
end
