defmodule GanttPhoenix.Backups.ProjectBackup do
  use Ecto.Schema
  import Ecto.Changeset

  schema "project_backups" do
    field :project_id, :string
    field :items, {:array, :map}
    field :task_count, :integer, default: 0
    timestamps(updated_at: false)
  end

  def changeset(backup, attrs) do
    backup
    |> cast(attrs, [:project_id, :items, :task_count])
    |> validate_required([:project_id, :items])
  end
end
