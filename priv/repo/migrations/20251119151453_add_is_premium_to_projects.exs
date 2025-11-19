defmodule GanttPhoenix.Repo.Migrations.AddIsPremiumToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :is_premium, :boolean, default: false, null: false
    end
  end
end
