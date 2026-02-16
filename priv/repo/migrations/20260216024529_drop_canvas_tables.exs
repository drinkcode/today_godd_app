defmodule GanttPhoenix.Repo.Migrations.DropCanvasTables do
  use Ecto.Migration

  def up do
    drop_if_exists table(:canvas_connections_backup)
    drop_if_exists table(:canvas_elements_backup)
    drop_if_exists table(:canvas_notes_backup)
    drop_if_exists table(:canavas_state_backup)
    drop_if_exists table(:canvas_connections)
    drop_if_exists table(:canvas_elements)
    drop_if_exists table(:canvas_notes)
    drop_if_exists table(:canvas_state)
  end

  def down do
    :ok
  end
end
