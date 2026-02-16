defmodule GanttPhoenix.Repo.Migrations.AddTagsToTaskItems do
  use Ecto.Migration

  def change do
    alter table(:task_items) do
      add :tags, {:array, :string}, default: []
    end

    create index(:task_items, [:tags], using: :gin)
  end
end
