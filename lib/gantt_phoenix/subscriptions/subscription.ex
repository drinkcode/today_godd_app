defmodule GanttPhoenix.Subscriptions.Subscription do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "subscriptions" do
    field :project_id, :string
    field :plan, :string, default: "pro"
    field :billing_key, :string
    field :customer_key, :string
    field :card_company, :string
    field :card_number, :string
    field :status, :string, default: "active"
    field :current_period_start, :utc_datetime
    field :current_period_end, :utc_datetime
    field :next_charge_at, :utc_datetime
    field :last_charged_at, :utc_datetime
    field :retry_count, :integer, default: 0
    field :cancelled_at, :utc_datetime
    field :pg_response, :map

    timestamps(type: :utc_datetime)
  end

  def changeset(subscription, attrs) do
    subscription
    |> cast(attrs, [
      :project_id, :plan, :billing_key, :customer_key, :card_company, :card_number,
      :status, :current_period_start, :current_period_end, :next_charge_at,
      :last_charged_at, :retry_count, :cancelled_at, :pg_response
    ])
    |> validate_required([:project_id, :billing_key, :customer_key])
    |> validate_inclusion(:status, ["active", "cancelled", "expired"])
    |> unique_constraint(:project_id)
  end

  def charge_success_changeset(subscription, attrs) do
    subscription
    |> cast(attrs, [:current_period_start, :current_period_end, :next_charge_at, :last_charged_at])
    |> put_change(:retry_count, 0)
  end

  def charge_failure_changeset(subscription) do
    change(subscription, %{retry_count: subscription.retry_count + 1})
  end

  def cancel_changeset(subscription) do
    change(subscription, %{
      status: "cancelled",
      cancelled_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end
end
