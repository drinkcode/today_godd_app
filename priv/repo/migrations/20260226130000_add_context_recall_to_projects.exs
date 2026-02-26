defmodule GanttPhoenix.Repo.Migrations.AddContextRecallToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :context_recall_data, :map, default: %{}
      add :encrypted_context_recall_data, :binary
    end
  end
end
