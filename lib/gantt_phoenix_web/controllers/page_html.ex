defmodule GanttPhoenixWeb.PageHTML do
  use GanttPhoenixWeb, :html

  embed_templates "page_html/*"

  @doc """
  날짜를 한국어 형식으로 포맷
  """
  def format_date(%DateTime{} = datetime) do
    datetime
    |> DateTime.to_date()
    |> format_date()
  end

  def format_date(%NaiveDateTime{} = naive_datetime) do
    naive_datetime
    |> NaiveDateTime.to_date()
    |> format_date()
  end

  def format_date(%Date{} = date) do
    "#{date.year}년 #{date.month}월 #{date.day}일"
  end

  def format_date(_), do: ""
end
