defmodule GanttPhoenix.Repo.Migrations.RenameTossResponseToPgResponse do
  use Ecto.Migration

  def change do
    rename table(:payments), :toss_response, to: :pg_response
    rename table(:subscriptions), :toss_response, to: :pg_response
  end
end
