defmodule GanttPhoenix.Repo.Migrations.AddMemberDekFields do
  use Ecto.Migration

  def change do
    alter table(:project_members) do
      add :member_encrypted_dek, :binary
      add :member_dek_iv, :binary
      add :member_kek_salt, :binary
    end
  end
end
