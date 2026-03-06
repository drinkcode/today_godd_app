defmodule GanttPhoenixWeb.PaymentController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Payments
  alias GanttPhoenix.Projects
  alias GanttPhoenix.Subscriptions
  alias GanttPhoenix.TossPayments

  def create_order(conn, %{"project_id" => project_id, "plan" => plan}) do
    authorized = get_session(conn, :authorized_projects) || []

    cond do
      project_id not in authorized ->
        conn
        |> put_status(403)
        |> json(%{error: "프로젝트 접근 권한이 없습니다."})

      plan not in ["pro", "lifetime"] ->
        conn
        |> put_status(400)
        |> json(%{error: "잘못된 플랜입니다."})

      true ->
        # 프로젝트 존재 확인
        try do
          _project = Projects.get_project!(project_id)

          case Payments.create_order(project_id, plan) do
            {:ok, payment} ->
              json(conn, %{
                orderId: payment.order_id,
                amount: payment.amount,
                orderName: Payments.plan_name(plan),
                clientKey: TossPayments.client_key()
              })

            {:error, changeset} ->
              conn
              |> put_status(422)
              |> json(%{error: "주문 생성 실패", details: inspect(changeset.errors)})
          end
        rescue
          Ecto.NoResultsError ->
            conn
            |> put_status(404)
            |> json(%{error: "프로젝트를 찾을 수 없습니다."})
        end
    end
  end

  def success(conn, %{"paymentKey" => payment_key, "orderId" => "TEST_" <> _ = order_id, "amount" => amount_str}) do
    # 테스트 주문: DB 작업 없이 토스 승인만 수행
    try do
      amount = String.to_integer(amount_str)

      case TossPayments.confirm_payment(payment_key, order_id, amount) do
        {:ok, toss_response} ->
          test_payment = %{
            order_id: order_id,
            amount: amount,
            project_id: "test-pricing-page",
            plan: "lifetime",
            method: toss_response["method"],
            status: "DONE"
          }

          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> assign(:page_title, "결제 완료 (테스트) - 오행시")
          |> render(:success, payment: test_payment)

        {:error, %{body: body}} ->
          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> render(:fail, error_message: body["message"] || "결제 승인에 실패했습니다.")

        _other ->
          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> render(:fail, error_message: "결제 승인 중 알 수 없는 오류가 발생했습니다.")
      end
    rescue
      e ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> assign(:page_title, "결제 실패 - 오행시")
        |> render(:fail, error_message: "테스트 결제 처리 중 오류: #{Exception.message(e)}")
    end
  end

  def success(conn, %{"paymentKey" => payment_key, "orderId" => order_id, "amount" => amount_str}) do
    amount = String.to_integer(amount_str)
    payment = Payments.get_payment_by_order_id(order_id)

    cond do
      is_nil(payment) ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> put_status(400)
        |> render(:fail, error_message: "존재하지 않는 주문입니다.")

      payment.status == "DONE" ->
        # 이미 처리된 결제
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> assign(:page_title, "결제 완료 - 오행시")
        |> render(:success, payment: payment)

      payment.amount != amount ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> put_status(400)
        |> render(:fail, error_message: "결제 금액이 일치하지 않습니다.")

      true ->
        case TossPayments.confirm_payment(payment_key, order_id, amount) do
          {:ok, toss_response} ->
            {:ok, updated_payment} =
              Payments.confirm_payment(payment, %{
                payment_key: payment_key,
                status: "DONE",
                method: toss_response["method"],
                approved_at: parse_datetime(toss_response["approvedAt"]),
                toss_response: toss_response
              })

            # Lifetime 프리미엄 활성화
            Projects.activate_premium(payment.project_id, "lifetime")

            conn
            |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
            |> assign(:page_title, "결제 완료 - 오행시")
            |> render(:success, payment: updated_payment)

          {:error, %{body: body}} ->
            Payments.fail_payment(payment, %{toss_response: body})

            conn
            |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
            |> render(:fail, error_message: body["message"] || "결제 승인에 실패했습니다.")
        end
    end
  end

  def fail(conn, params) do
    order_id = params["orderId"]
    message = params["message"] || "결제가 취소되었습니다."

    if order_id do
      payment = Payments.get_payment_by_order_id(order_id)
      if payment && payment.status == "PENDING", do: Payments.fail_payment(payment)
    end

    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "결제 실패 - 오행시")
    |> render(:fail, error_message: message)
  end

  # ===========================================================================
  # Billing (Pro 구독)
  # ===========================================================================

  def create_billing_auth(conn, %{"project_id" => project_id}) do
    authorized = get_session(conn, :authorized_projects) || []

    if project_id not in authorized do
      conn |> put_status(403) |> json(%{error: "프로젝트 접근 권한이 없습니다."})
    else
      json(conn, %{
        clientKey: TossPayments.client_key(),
        customerKey: project_id
      })
    end
  end

  def billing_success(conn, %{"authKey" => auth_key, "customerKey" => "test-pricing-page" = customer_key}) do
    # 테스트 빌링: 토스 빌링키 발급만 수행, DB 저장 건너뜀
    try do
      case TossPayments.issue_billing_key(auth_key, customer_key) do
        {:ok, billing_response} ->
          now = DateTime.utc_now() |> DateTime.truncate(:second)
          period_end = DateTime.add(now, 30, :day) |> DateTime.truncate(:second)
          card = billing_response["card"] || %{}

          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> assign(:page_title, "구독 시작 (테스트) - 오행시")
          |> render(:billing_success,
            project_id: customer_key,
            amount: Payments.plan_amount("pro"),
            card_company: card["company"] || "테스트",
            card_number: card["number"] || "****",
            period_end: period_end
          )

        {:error, %{body: body}} ->
          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> assign(:page_title, "구독 실패 - 오행시")
          |> render(:fail, error_message: body["message"] || "빌링키 발급에 실패했습니다.")

        _other ->
          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> render(:fail, error_message: "빌링키 발급 중 알 수 없는 오류가 발생했습니다.")
      end
    rescue
      e ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> assign(:page_title, "구독 실패 - 오행시")
        |> render(:fail, error_message: "테스트 결제 처리 중 오류: #{Exception.message(e)}")
    end
  end

  def billing_success(conn, %{"authKey" => auth_key, "customerKey" => customer_key}) do
    project_id = customer_key

    with {:ok, billing_response} <- TossPayments.issue_billing_key(auth_key, customer_key),
         billing_key <- billing_response["billingKey"],
         order_id <- Payments.generate_billing_order_id(project_id),
         amount <- Payments.plan_amount("pro"),
         order_name <- Payments.plan_name("pro"),
         {:ok, charge_response} <- TossPayments.charge_billing_key(billing_key, customer_key, amount, order_id, order_name) do

      now = DateTime.utc_now() |> DateTime.truncate(:second)
      period_end = DateTime.add(now, 30, :day) |> DateTime.truncate(:second)

      # 구독 생성 또는 업데이트
      sub_attrs = %{
        project_id: project_id,
        billing_key: billing_key,
        customer_key: customer_key,
        card_company: billing_response["card"]["company"],
        card_number: billing_response["card"]["number"],
        status: "active",
        current_period_start: now,
        current_period_end: period_end,
        next_charge_at: period_end,
        last_charged_at: now,
        retry_count: 0,
        toss_response: billing_response
      }

      {:ok, _subscription} =
        case Subscriptions.get_subscription_by_project(project_id) do
          nil -> Subscriptions.create_subscription(sub_attrs)
          existing -> Subscriptions.update_subscription(existing, sub_attrs)
        end

      # 결제 기록 생성
      payment_key = charge_response["paymentKey"]
      {:ok, _payment} = Payments.create_billing_payment(project_id, order_id, amount, payment_key, charge_response)

      # 프리미엄 활성화
      Projects.activate_premium(project_id, "pro", period_end)

      conn
      |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
      |> assign(:page_title, "구독 시작 - 오행시")
      |> render(:billing_success,
        project_id: project_id,
        amount: amount,
        card_company: billing_response["card"]["company"],
        card_number: billing_response["card"]["number"],
        period_end: period_end
      )
    else
      {:error, %{body: body}} ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> assign(:page_title, "구독 실패 - 오행시")
        |> render(:fail, error_message: body["message"] || "구독 등록에 실패했습니다.")
    end
  end

  def billing_fail(conn, params) do
    message = params["message"] || "카드 등록이 취소되었습니다."

    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "구독 실패 - 오행시")
    |> render(:fail, error_message: message)
  end

  # ===========================================================================
  # Subscription 관리
  # ===========================================================================

  def cancel_subscription(conn, %{"project_id" => project_id}) do
    authorized = get_session(conn, :authorized_projects) || []

    if project_id not in authorized do
      conn |> put_status(403) |> json(%{error: "프로젝트 접근 권한이 없습니다."})
    else
      case Subscriptions.get_active_subscription(project_id) do
        nil ->
          conn |> put_status(404) |> json(%{error: "활성 구독이 없습니다."})

        subscription ->
          {:ok, updated} = Subscriptions.cancel_subscription(subscription)

          json(conn, %{
            status: "cancelled",
            premium_until: updated.current_period_end && DateTime.to_iso8601(updated.current_period_end)
          })
      end
    end
  end

  def get_subscription(conn, %{"project_id" => project_id}) do
    case Subscriptions.get_subscription_by_project(project_id) do
      nil ->
        json(conn, %{subscription: nil})

      subscription ->
        json(conn, %{
          subscription: %{
            status: subscription.status,
            card_company: subscription.card_company,
            card_number: subscription.card_number,
            current_period_start: subscription.current_period_start && DateTime.to_iso8601(subscription.current_period_start),
            current_period_end: subscription.current_period_end && DateTime.to_iso8601(subscription.current_period_end),
            next_charge_at: subscription.next_charge_at && DateTime.to_iso8601(subscription.next_charge_at),
            cancelled_at: subscription.cancelled_at && DateTime.to_iso8601(subscription.cancelled_at)
          }
        })
    end
  end

  # ===========================================================================
  # 테스트용 (프로젝트 인증 없이 바로 결제창 테스트)
  # ===========================================================================

  @test_project_id "test-pricing-page"

  def create_test_order(conn, %{"plan" => plan}) when plan in ["pro", "lifetime"] do
    amount = Payments.plan_amount(plan)
    order_id = "TEST_#{System.system_time(:millisecond)}"

    json(conn, %{
      orderId: order_id,
      amount: amount,
      orderName: Payments.plan_name(plan),
      clientKey: TossPayments.client_key()
    })
  end

  def create_test_order(conn, _params) do
    conn |> put_status(400) |> json(%{error: "plan 파라미터가 필요합니다 (pro 또는 lifetime)"})
  end

  def create_test_billing_auth(conn, _params) do
    json(conn, %{
      clientKey: TossPayments.client_key(),
      customerKey: @test_project_id
    })
  end

  # ===========================================================================
  # Private
  # ===========================================================================

  defp parse_datetime(nil), do: nil

  defp parse_datetime(datetime_str) do
    case DateTime.from_iso8601(datetime_str) do
      {:ok, dt, _offset} -> DateTime.truncate(dt, :second)
      _ -> nil
    end
  end
end
