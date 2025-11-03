defmodule GanttPhoenix.Repo.Migrations.CreateProjects do
  use Ecto.Migration

  def change do
    # Use existing projects table structure
    create_if_not_exists table(:projects, primary_key: false) do
      add :id, :string, primary_key: true
      add :name, :string, null: false
      add :description, :text
      add :password_hash, :string
      add :is_public, :boolean, default: false

      timestamps(type: :timestamptz, inserted_at: :created_at, updated_at: :updated_at)
    end
  end
end
