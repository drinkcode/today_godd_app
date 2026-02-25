defmodule GanttPhoenixWeb.PaymentHTML do
  use GanttPhoenixWeb, :html

  embed_templates "payment_html/*"

  def format_krw(amount) when is_integer(amount) do
    amount
    |> Integer.to_string()
    |> String.reverse()
    |> String.replace(~r/.{3}/, "\\0,")
    |> String.reverse()
    |> String.trim_leading(",")
  end
end
