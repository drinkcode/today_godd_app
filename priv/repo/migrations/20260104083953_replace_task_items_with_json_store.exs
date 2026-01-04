defmodule GanttPhoenix.Repo.Migrations.ReplaceTaskItemsWithJsonStore do
  use Ecto.Migration

  def change do
    drop_if_exists table(:task_items)

    create table(:project_data, primary_key: false) do
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), primary_key: true
      add :items, :jsonb, default: "[]"
      timestamps()
    end
  end
end