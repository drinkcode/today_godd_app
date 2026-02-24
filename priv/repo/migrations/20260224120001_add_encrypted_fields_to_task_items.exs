defmodule GanttPhoenix.Repo.Migrations.AddEncryptedFieldsToTaskItems do
  use Ecto.Migration

  def change do
    alter table(:task_items) do
      add :encrypted_name, :binary
      add :encrypted_description, :binary
    end
  end
end
