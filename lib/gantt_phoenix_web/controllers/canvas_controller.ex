defmodule GanttPhoenixWeb.CanvasController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Canvas

  action_fallback GanttPhoenixWeb.FallbackController

  # Initialize (dummy endpoint for compatibility)
  def initialize(conn, _params) do
    json(conn, %{success: true, message: "Database initialized"})
  end

  # Canvas Notes
  def list_notes(conn, %{"project_id" => project_id}) do
    notes = Canvas.list_notes(project_id)
    json(conn, notes)
  end

  def upsert_note(conn, %{"project_id" => project_id} = params) do
    note_params = Map.put(params, "project_id", project_id)

    case Canvas.upsert_note(note_params) do
      {:ok, note} -> json(conn, note)
      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid note data", details: changeset})
    end
  end

  def delete_note(conn, %{"project_id" => project_id, "id" => id}) do
    try do
      case Canvas.delete_note(project_id, id) do
        {:ok, _} -> send_resp(conn, :no_content, "")
        {:error, _} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "Note not found"})
      end
    rescue
      Ecto.NoResultsError ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "Note not found"})
    end
  end

  # Canvas Connections
  def list_connections(conn, %{"project_id" => project_id}) do
    connections = Canvas.list_connections(project_id)
    json(conn, connections)
  end

  def upsert_connection(conn, %{"project_id" => project_id} = params) do
    connection_params = Map.put(params, "project_id", project_id)

    case Canvas.upsert_connection(connection_params) do
      {:ok, connection} -> json(conn, connection)
      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid connection data", details: changeset})
    end
  end

  def delete_connection(conn, %{"project_id" => project_id, "id" => id}) do
    try do
      case Canvas.delete_connection(project_id, id) do
        {:ok, _} -> send_resp(conn, :no_content, "")
        {:error, _} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "Connection not found"})
      end
    rescue
      Ecto.NoResultsError ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "Connection not found"})
    end
  end

  # Canvas Elements
  def list_elements(conn, %{"project_id" => project_id}) do
    elements = Canvas.list_elements(project_id)
    json(conn, elements)
  end

  def upsert_element(conn, %{"project_id" => project_id} = params) do
    element_params = Map.put(params, "project_id", project_id)

    case Canvas.upsert_element(element_params) do
      {:ok, element} -> json(conn, element)
      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid element data", details: changeset})
    end
  end

  def delete_element(conn, %{"project_id" => project_id, "id" => id}) do
    try do
      case Canvas.delete_element(project_id, id) do
        {:ok, _} -> send_resp(conn, :no_content, "")
        {:error, _} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "Element not found"})
      end
    rescue
      Ecto.NoResultsError ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "Element not found"})
    end
  end

  # Canvas State
  def get_state(conn, %{"project_id" => project_id}) do
    {:ok, state} = Canvas.get_state(project_id)
    json(conn, state)
  end

  def upsert_state(conn, %{"project_id" => project_id} = params) do
    state_params = Map.put(params, "project_id", project_id)

    case Canvas.upsert_state(state_params) do
      {:ok, state} -> json(conn, state)
      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid state data", details: changeset})
    end
  end
end
