defmodule GanttPhoenix.Repo.Migrations.CreateProjectBackups do
  use Ecto.Migration

  def change do
    create table(:project_backups) do
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :items, :jsonb, null: false
      add :task_count, :integer, null: false, default: 0
      timestamps(updated_at: false)
    end

    create index(:project_backups, [:project_id, :inserted_at])
  end
end
