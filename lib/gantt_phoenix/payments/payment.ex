defmodule GanttPhoenix.Payments.Payment do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "payments" do
    field :order_id, :string
    field :payment_key, :string
    field :project_id, :string
    field :plan, :string
    field :amount, :integer
    field :status, :string, default: "PENDING"
    field :method, :string
    field :approved_at, :utc_datetime
    field :cancelled_at, :utc_datetime
    field :toss_response, :map

    timestamps(type: :utc_datetime)
  end

  def changeset(payment, attrs) do
    payment
    |> cast(attrs, [:order_id, :project_id, :plan, :amount, :status])
    |> validate_required([:order_id, :project_id, :plan, :amount])
    |> validate_inclusion(:plan, ["pro", "lifetime"])
    |> validate_number(:amount, greater_than: 0)
    |> unique_constraint(:order_id)
  end

  def confirm_changeset(payment, attrs) do
    payment
    |> cast(attrs, [:payment_key, :status, :method, :approved_at, :toss_response])
    |> validate_required([:payment_key, :status])
  end

  def fail_changeset(payment, attrs) do
    payment
    |> cast(attrs, [:status, :toss_response])
  end
end
