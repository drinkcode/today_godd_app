defmodule GanttPhoenix.Repo.Migrations.AddSubscriptionsAndPremiumFields do
  use Ecto.Migration

  def change do
    drop_if_exists table(:subscriptions)

    create table(:subscriptions, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :billing_key, :string, null: false
      add :customer_key, :string, null: false
      add :card_company, :string
      add :card_number, :string
      add :status, :string, null: false, default: "active"
      add :current_period_start, :utc_datetime
      add :current_period_end, :utc_datetime
      add :next_charge_at, :utc_datetime
      add :last_charged_at, :utc_datetime
      add :retry_count, :integer, default: 0
      add :cancelled_at, :utc_datetime
      add :toss_response, :map

      timestamps(type: :utc_datetime)
    end

    create unique_index(:subscriptions, [:project_id])
    create index(:subscriptions, [:status])
    create index(:subscriptions, [:next_charge_at])

    alter table(:projects) do
      add :premium_plan, :string
      add :premium_until, :utc_datetime
    end
  end
end
