defmodule GanttPhoenix.Repo.Migrations.CreateTaskItems do
  use Ecto.Migration

  def change do
    create table(:task_items, primary_key: false) do
      add :id, :string, primary_key: true
      add :name, :text
      add :is_group, :boolean, default: false, null: false
      add :parent_id, :string
      add :start_date, :date
      add :end_date, :date
      add :color, :string
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false

      timestamps()
    end

    create index(:task_items, [:project_id])
    create index(:task_items, [:parent_id])
  end
end