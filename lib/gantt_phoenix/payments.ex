defmodule GanttPhoenix.Payments do
  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Payments.Payment

  @plan_amounts %{
    "pro" => 6800,
    "three_month" => 17900,
    "annual" => 68000
  }

  @plan_names %{
    "pro" => "오행시 Pro 월간 구독",
    "three_month" => "오행시 3개월 구독",
    "annual" => "오행시 Pro 연간 구독"
  }

  def plan_amount(plan), do: Map.get(@plan_amounts, plan)
  def plan_name(plan), do: Map.get(@plan_names, plan)

  def create_order(project_id, plan) do
    amount = plan_amount(plan)

    if is_nil(amount) do
      {:error, :invalid_plan}
    else
      order_id = generate_order_id(plan, project_id)

      %Payment{}
      |> Payment.changeset(%{
        order_id: order_id,
        project_id: project_id,
        plan: plan,
        amount: amount
      })
      |> Repo.insert()
    end
  end

  def get_payment_by_order_id(order_id) do
    Repo.get_by(Payment, order_id: order_id)
  end

  def confirm_payment(payment, attrs) do
    payment
    |> Payment.confirm_changeset(attrs)
    |> Repo.update()
  end

  def fail_payment(payment, attrs \\ %{}) do
    payment
    |> Payment.fail_changeset(Map.merge(%{status: "FAILED"}, attrs))
    |> Repo.update()
  end

  def has_active_payment?(project_id, plan) do
    query =
      from p in Payment,
        where: p.project_id == ^project_id and p.plan == ^plan and p.status == "DONE",
        limit: 1

    Repo.exists?(query)
  end

  def create_billing_payment(project_id, plan, order_id, amount, payment_key, pg_response) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    %Payment{}
    |> Payment.changeset(%{
      order_id: order_id,
      project_id: project_id,
      plan: plan,
      amount: amount
    })
    |> Payment.confirm_changeset(%{
      payment_key: payment_key,
      status: "DONE",
      method: pg_response["method"] || pg_response["payMethod"],
      approved_at: parse_datetime(pg_response["approvedAt"]) || now,
      pg_response: pg_response
    })
    |> Repo.insert()
  end

  def generate_billing_order_id(project_id) do
    prefix = String.slice(project_id, 0, 8)
    timestamp = System.system_time(:second)
    "oh_pro_bill_#{prefix}_#{timestamp}"
  end

  defp generate_order_id(plan, project_id) do
    prefix = String.slice(project_id, 0, 8)
    timestamp = System.system_time(:second)
    "oh_#{plan}_#{prefix}_#{timestamp}"
  end

  defp parse_datetime(nil), do: nil
  defp parse_datetime(datetime_str) do
    case DateTime.from_iso8601(datetime_str) do
      {:ok, dt, _offset} -> DateTime.truncate(dt, :second)
      _ -> nil
    end
  end
end
