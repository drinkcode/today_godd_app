defmodule GanttPhoenix.Repo.Migrations.FixApiKeysUniqueIndex do
  use Ecto.Migration

  def change do
    drop unique_index(:api_keys, [:project_id])
    create unique_index(:api_keys, [:project_id], where: "revoked_at IS NULL", name: :api_keys_project_id_active_index)
  end
end
