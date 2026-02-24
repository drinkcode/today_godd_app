defmodule GanttPhoenix.Repo.Migrations.AddEncryptionToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :e2e_enabled, :boolean, default: false, null: false
      add :encrypted_dek, :binary
      add :dek_iv, :binary
      add :kek_salt, :binary
      add :kek_iterations, :integer, default: 100_000
      add :recovery_encrypted_dek, :binary
      add :recovery_dek_iv, :binary
      add :recovery_key_hash, :string
      add :encryption_version, :integer, default: 1
    end
  end
end
