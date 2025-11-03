defmodule GanttPhoenixWeb.FallbackController do
  use GanttPhoenixWeb, :controller

  def call(conn, {:error, %Ecto.Changeset{} = changeset}) do
    conn
    |> put_status(:unprocessable_entity)
    |> put_view(json: GanttPhoenixWeb.ChangesetJSON)
    |> render(:error, changeset: changeset)
  end

  def call(conn, {:error, :not_found}) do
    conn
    |> put_status(:not_found)
    |> put_view(html: GanttPhoenixWeb.ErrorHTML, json: GanttPhoenixWeb.ErrorJSON)
    |> render(:"404")
  end
end
