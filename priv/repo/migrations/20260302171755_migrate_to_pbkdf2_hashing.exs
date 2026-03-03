defmodule GanttPhoenix.Repo.Migrations.MigrateToPbkdf2Hashing do
  use Ecto.Migration

  def up do
    # API Keys: Add new fields for PBKDF2
    alter table(:api_keys) do
      add :key_hash_pbkdf2, :binary
      add :key_salt, :binary
      add :hash_version, :integer, default: 1
    end

    # Members: Add new fields for PBKDF2
    alter table(:project_members) do
      add :token_hash_pbkdf2, :binary
      add :token_salt, :binary
      add :hash_version, :integer, default: 1
    end

    # Set hash_version to 1 for existing records (SHA256)
    execute "UPDATE api_keys SET hash_version = 1 WHERE key_hash IS NOT NULL"
    execute "UPDATE project_members SET hash_version = 1 WHERE token_hash IS NOT NULL"
  end

  def down do
    alter table(:api_keys) do
      remove :key_hash_pbkdf2
      remove :key_salt
      remove :hash_version
    end

    alter table(:project_members) do
      remove :token_hash_pbkdf2
      remove :token_salt
      remove :hash_version
    end
  end
end
