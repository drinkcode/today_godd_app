defmodule GanttPhoenix.Repo.Migrations.CreateTagWeights do
  use Ecto.Migration

  def change do
    create table(:tag_weights, primary_key: false) do
      add :id, :string, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :tag_path, :string, null: false
      add :weight, :integer, default: 1

      timestamps()
    end

    create unique_index(:tag_weights, [:project_id, :tag_path])
    create index(:tag_weights, [:project_id])
  end
end
