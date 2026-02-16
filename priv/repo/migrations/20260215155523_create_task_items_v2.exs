defmodule GanttPhoenix.Repo.Migrations.CreateTaskItemsV2 do
  use Ecto.Migration

  def change do
    create table(:task_items, primary_key: false) do
      add :id, :string, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :name, :text, default: ""
      add :is_group, :boolean, default: false, null: false
      add :parent_id, :string
      add :sort_order, :integer, null: false, default: 0
      add :color, :string, default: "#4CAF50"
      add :is_collapsed, :boolean, default: false
      add :start_date, :string
      add :end_date, :string
      add :description, :text, default: ""
      add :pin_to_today, :boolean, default: false
      add :pin_to_top, :boolean, default: false
      timestamps()
    end

    create index(:task_items, [:project_id, :sort_order])
    create index(:task_items, [:project_id, :parent_id])
    create index(:task_items, [:parent_id])
  end
end
