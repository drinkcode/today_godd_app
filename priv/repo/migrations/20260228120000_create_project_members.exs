defmodule GanttPhoenix.Repo.Migrations.CreateProjectMembers do
  use Ecto.Migration

  def change do
    create table(:project_members) do
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :name, :string, null: false
      add :color, :string, null: false, default: "#4A90D9"
      add :role, :string, null: false, default: "editor"
      add :token_hash, :string, null: false
      add :token_prefix, :string, null: false
      add :last_accessed_at, :utc_datetime

      timestamps(type: :utc_datetime)
    end

    create index(:project_members, [:project_id])
    create unique_index(:project_members, [:token_hash])

    alter table(:task_items) do
      add :assignee_member_id, references(:project_members, on_delete: :nilify_all)
    end
  end
end
