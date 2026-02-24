defmodule GanttPhoenix.Repo.Migrations.AddEncryptedTagFields do
  use Ecto.Migration

  def change do
    alter table(:task_items) do
      add :encrypted_tags, :binary
      add :encrypted_tag_priorities, :binary
    end

    alter table(:projects) do
      add :encrypted_tag_weights, :binary
    end
  end
end
