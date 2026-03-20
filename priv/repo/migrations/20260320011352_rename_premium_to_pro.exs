defmodule GanttPhoenix.Repo.Migrations.RenamePremiumToPro do
  use Ecto.Migration

  def change do
    rename table(:projects), :is_premium, to: :is_pro
    rename table(:projects), :premium_plan, to: :pro_plan
    rename table(:projects), :premium_until, to: :pro_until
  end
end
