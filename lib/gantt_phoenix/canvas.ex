defmodule GanttPhoenix.Canvas do
  @moduledoc """
  The Canvas context for managing canvas notes, connections, elements, and state.
  """

  import Ecto.Query, warn: false
  alias GanttPhoenix.Repo

  alias GanttPhoenix.Canvas.{Note, Connection, Element, State}

  ## Canvas Notes

  @doc """
  Returns the list of notes for a project.
  """
  def list_notes(project_id) do
    Repo.all(from n in Note, where: n.project_id == ^project_id, order_by: [desc: n.created_at])
  end

  @doc """
  Gets a single note.
  """
  def get_note!(project_id, id) do
    Repo.get_by!(Note, project_id: project_id, id: id)
  end

  @doc """
  Creates or updates a note.
  """
  def upsert_note(attrs) do
    %Note{}
    |> Note.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace_all_except, [:created_at]},
      conflict_target: [:project_id, :id]
    )
  end

  @doc """
  Deletes a note.
  """
  def delete_note(project_id, id) do
    get_note!(project_id, id)
    |> Repo.delete()
  end

  ## Canvas Connections

  @doc """
  Returns the list of connections for a project.
  """
  def list_connections(project_id) do
    Repo.all(from c in Connection, where: c.project_id == ^project_id)
  end

  @doc """
  Creates or updates a connection.
  """
  def upsert_connection(attrs) do
    %Connection{}
    |> Connection.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace_all_except, [:id, :created_at]},
      conflict_target: [:project_id, :source_id, :target_id]
    )
  end

  @doc """
  Deletes a connection.
  """
  def delete_connection(project_id, id) do
    Repo.get_by!(Connection, project_id: project_id, id: id)
    |> Repo.delete()
  end

  ## Canvas Elements

  @doc """
  Returns the list of elements for a project.
  """
  def list_elements(project_id) do
    Repo.all(from e in Element, where: e.project_id == ^project_id)
  end

  @doc """
  Creates or updates an element.
  """
  def upsert_element(attrs) do
    %Element{}
    |> Element.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace_all_except, [:created_at]},
      conflict_target: [:project_id, :id]
    )
  end

  @doc """
  Deletes an element.
  """
  def delete_element(project_id, id) do
    Repo.get_by!(Element, project_id: project_id, id: id)
    |> Repo.delete()
  end

  ## Canvas State

  @doc """
  Gets the canvas state for a project.
  """
  def get_state(project_id, id \\ "default") do
    case Repo.get_by(State, project_id: project_id, id: id) do
      nil -> {:ok, %State{project_id: project_id, id: id}}
      state -> {:ok, state}
    end
  end

  @doc """
  Updates the canvas state.
  """
  def upsert_state(attrs) do
    %State{}
    |> State.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace_all_except, []},
      conflict_target: [:project_id, :id]
    )
  end
end
