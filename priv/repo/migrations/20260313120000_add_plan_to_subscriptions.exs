defmodule GanttPhoenix.Repo.Migrations.AddPlanToSubscriptions do
  use Ecto.Migration

  def change do
    alter table(:subscriptions) do
      add :plan, :string, default: "pro"
    end
  end
end
