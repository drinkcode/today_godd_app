defmodule GanttPhoenix.Subscriptions do
  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Subscriptions.Subscription

  def get_active_subscription(project_id) do
    Repo.one(
      from s in Subscription,
        where: s.project_id == ^project_id and s.status == "active"
    )
  end

  def get_subscription_by_project(project_id) do
    Repo.one(
      from s in Subscription,
        where: s.project_id == ^project_id,
        order_by: [desc: s.inserted_at],
        limit: 1
    )
  end

  def create_subscription(attrs) do
    %Subscription{}
    |> Subscription.changeset(attrs)
    |> Repo.insert()
  end

  def update_subscription(%Subscription{} = subscription, attrs) do
    subscription
    |> Subscription.changeset(attrs)
    |> Repo.update()
  end

  def cancel_subscription(%Subscription{} = subscription) do
    subscription
    |> Subscription.cancel_changeset()
    |> Repo.update()
  end

  def record_charge_success(%Subscription{} = subscription, period_start, period_end) do
    next_charge = DateTime.add(period_end, 1, :day) |> DateTime.truncate(:second)

    subscription
    |> Subscription.charge_success_changeset(%{
      current_period_start: period_start,
      current_period_end: period_end,
      next_charge_at: next_charge,
      last_charged_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
    |> Repo.update()
  end

  def record_charge_failure(%Subscription{} = subscription) do
    subscription
    |> Subscription.charge_failure_changeset()
    |> Repo.update()
  end

  def get_subscriptions_due_for_charge do
    now = DateTime.utc_now()

    Repo.all(
      from s in Subscription,
        where: s.status == "active" and s.next_charge_at <= ^now and s.retry_count < 3
    )
  end

  def get_expired_subscriptions do
    Repo.all(
      from s in Subscription,
        where: s.status == "active" and s.retry_count >= 3
    )
  end
end
