defmodule GanttPhoenix.Repo.Migrations.AddTagPrioritiesToTaskItems do
  use Ecto.Migration

  def change do
    alter table(:task_items) do
      add :tag_priorities, :map, default: %{}
    end
  end
end
