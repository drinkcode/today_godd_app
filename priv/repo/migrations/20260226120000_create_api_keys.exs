defmodule GanttPhoenix.Repo.Migrations.CreateApiKeys do
  use Ecto.Migration

  def change do
    create table(:api_keys, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :key_hash, :string, null: false
      add :key_prefix, :string, null: false
      add :permission, :string, null: false, default: "read"
      add :last_used_at, :utc_datetime
      add :revoked_at, :utc_datetime

      timestamps(type: :utc_datetime)
    end

    create unique_index(:api_keys, [:project_id])
    create index(:api_keys, [:key_hash])
  end
end
