defmodule GanttPhoenix.Repo.Migrations.AddRequirePasswordEveryAccess do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :require_password_every_access, :boolean, default: false, null: false
    end
  end
end
