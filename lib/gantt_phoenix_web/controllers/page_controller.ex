defmodule GanttPhoenixWeb.PageController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenixWeb.SEO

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
    |> assign(:page_title, "프로젝트 목록 - 오행시")
    |> assign(:meta_description, "오행시에서 만들어진 공개 프로젝트들을 둘러보세요.")
    |> assign(:json_ld, SEO.web_application_json_ld())
    |> render(:projects)
  end

  def introduce(conn, _params) do
    # Render introduce page with custom layout
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "오행시 - 오늘도 행복한 시간을 기록하세요")
    |> assign(:meta_description, "간트 차트 기반 일정 관리 웹 앱. 프로젝트의 작업과 일정을 시각적으로 관리하세요.")
    |> assign(:json_ld, [SEO.web_application_json_ld(), SEO.faq_json_ld()])
    |> render(:introduce)
  end

  def guide(conn, _params) do
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "사용 가이드 - 오행시")
    |> assign(:meta_description, "오행시 간트 차트 사용법을 A부터 Z까지 알려드립니다.")
    |> render(:guide)
  end

  def privacy(conn, _params) do
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "개인정보처리방침 - 오행시")
    |> assign(:meta_description, "오행시 개인정보처리방침. 오행시는 개인정보를 수집하지 않습니다.")
    |> render(:privacy)
  end

  def terms(conn, _params) do
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "이용약관 - 오행시")
    |> assign(:meta_description, "오행시 서비스 이용약관.")
    |> render(:terms)
  end

  def pricing(conn, _params) do
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "가격 안내 - 오행시")
    |> assign(:meta_description, "오행시 요금제를 확인하세요. 무료로 시작하고, Pro와 Lifetime으로 더 많은 기능을 사용하세요.")
    |> assign(:json_ld, SEO.web_application_json_ld())
    |> render(:pricing)
  end

  def api_docs(conn, _params) do
    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "API 문서 - 오행시")
    |> assign(:meta_description, "오행시 REST API 문서. API 키를 이용하여 프로그래밍 방식으로 태스크를 관리하세요.")
    |> render(:api_docs)
  end
end
