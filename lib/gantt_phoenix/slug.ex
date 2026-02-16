defmodule GanttPhoenix.Slug do
  @moduledoc """
  URL-safe slug generation with Korean character support.
  """

  def generate(nil), do: "untitled"
  def generate(""), do: "untitled"

  def generate(name) do
    name
    |> String.downcase()
    |> String.replace(~r/[^\w\s가-힣ㄱ-ㅎㅏ-ㅣ-]/u, "")
    |> String.replace(~r/[\s_]+/, "-")
    |> String.replace(~r/-{2,}/, "-")
    |> String.trim("-")
    |> then(fn s -> if s == "", do: "untitled", else: s end)
  end
end
