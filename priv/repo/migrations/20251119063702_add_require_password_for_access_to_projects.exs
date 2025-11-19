defmodule GanttPhoenix.Repo.Migrations.AddRequirePasswordForAccessToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :require_password_for_access, :boolean, default: false, null: false
    end
  end
end
