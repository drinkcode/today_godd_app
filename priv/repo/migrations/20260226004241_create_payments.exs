defmodule GanttPhoenix.Repo.Migrations.CreatePayments do
  use Ecto.Migration

  def change do
    create table(:payments, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :order_id, :string, null: false
      add :payment_key, :string
      add :project_id, references(:projects, type: :string, on_delete: :nothing)
      add :plan, :string, null: false
      add :amount, :integer, null: false
      add :status, :string, null: false, default: "PENDING"
      add :method, :string
      add :approved_at, :utc_datetime
      add :cancelled_at, :utc_datetime
      add :toss_response, :map

      timestamps(type: :utc_datetime)
    end

    create unique_index(:payments, [:order_id])
    create index(:payments, [:project_id])
    create index(:payments, [:status])
  end
end
