defmodule GanttPhoenix.BillingScheduler do
  use GenServer
  require Logger

  alias GanttPhoenix.{Payments, Projects, Subscriptions, TossPayments}

  @check_interval :timer.minutes(15)

  def start_link(_opts) do
    GenServer.start_link(__MODULE__, %{}, name: __MODULE__)
  end

  @impl true
  def init(state) do
    schedule_check()
    {:ok, state}
  end

  @impl true
  def handle_info(:check_billing, state) do
    process_due_charges()
    process_expired_subscriptions()
    Projects.deactivate_expired_pro()
    schedule_check()
    {:noreply, state}
  end

  defp schedule_check do
    Process.send_after(self(), :check_billing, @check_interval)
  end

  defp process_due_charges do
    subscriptions = Subscriptions.get_subscriptions_due_for_charge()

    Enum.each(subscriptions, fn subscription ->
      amount = Payments.plan_amount("pro")
      order_id = Payments.generate_billing_order_id(subscription.project_id)
      order_name = Payments.plan_name("pro")

      case TossPayments.charge_billing_key(
        subscription.billing_key,
        subscription.customer_key,
        amount,
        order_id,
        order_name
      ) do
        {:ok, charge_response} ->
          now = DateTime.utc_now() |> DateTime.truncate(:second)
          period_end = DateTime.add(now, 30, :day) |> DateTime.truncate(:second)

          payment_key = charge_response["paymentKey"]
          Payments.create_billing_payment(subscription.project_id, order_id, amount, payment_key, charge_response)
          Subscriptions.record_charge_success(subscription, now, period_end)
          Projects.activate_premium(subscription.project_id, "pro", period_end)

          Logger.info("Billing success: project=#{subscription.project_id} order=#{order_id}")

        {:error, reason} ->
          Subscriptions.record_charge_failure(subscription)
          Logger.warning("Billing failed: project=#{subscription.project_id} reason=#{inspect(reason)}")
      end
    end)
  end

  defp process_expired_subscriptions do
    subscriptions = Subscriptions.get_expired_subscriptions()

    Enum.each(subscriptions, fn subscription ->
      Subscriptions.cancel_subscription(subscription)
      Logger.info("Subscription expired: project=#{subscription.project_id}")
    end)
  end
end
