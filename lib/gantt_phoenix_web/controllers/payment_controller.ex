defmodule GanttPhoenixWeb.PaymentController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Payments
  alias GanttPhoenix.Projects
  alias GanttPhoenix.Subscriptions
  alias GanttPhoenix.NicePayments

  require Logger

  def create_order(conn, %{"project_id" => project_id, "plan" => plan}) do
    authorized = get_session(conn, :authorized_projects) || []

    cond do
      project_id not in authorized ->
        conn
        |> put_status(403)
        |> json(%{error: "프로젝트 접근 권한이 없습니다."})

      plan not in ["pro", "three_month", "annual"] ->
        conn
        |> put_status(400)
        |> json(%{error: "잘못된 플랜입니다."})

      true ->
        try do
          _project = Projects.get_project!(project_id)

          case Payments.create_order(project_id, plan) do
            {:ok, payment} ->
              json(conn, %{
                orderId: payment.order_id,
                amount: payment.amount,
                orderName: Payments.plan_name(plan),
                clientId: NicePayments.client_id()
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

  # ===========================================================================
  # NICE Payments 결제 결과 처리 (POST returnUrl) — 단건 결제
  # ===========================================================================

  def nice_return(conn, %{"resultCode" => "0000", "tid" => tid, "orderId" => "TEST_" <> _ = order_id, "amount" => amount_str}) do
    try do
      amount = parse_amount(amount_str)

      case NicePayments.confirm_payment(tid, amount) do
        {:ok, nice_response} ->
          test_payment = %{
            order_id: order_id,
            amount: amount,
            project_id: "test-pricing-page",
            plan: "three_month",
            method: nice_response["payMethod"],
            status: "DONE"
          }

          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> assign(:page_title, "결제 완료 (테스트) - 오행시")
          |> render(:success, payment: test_payment)

        {:error, %{body: body}} ->
          conn
          |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
          |> render(:fail, error_message: body["resultMsg"] || "결제 승인에 실패했습니다.")
      end
    rescue
      e ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> assign(:page_title, "결제 실패 - 오행시")
        |> render(:fail, error_message: "테스트 결제 처리 중 오류: #{Exception.message(e)}")
    end
  end

  def nice_return(conn, %{"authResultCode" => "0000", "tid" => tid, "orderId" => order_id, "amount" => amount_str}) do
    amount = parse_amount(amount_str)
    payment = Payments.get_payment_by_order_id(order_id)

    cond do
      is_nil(payment) ->
        conn
        |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
        |> put_status(400)
        |> render(:fail, error_message: "존재하지 않는 주문입니다.")

      payment.status == "DONE" ->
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
        case NicePayments.confirm_payment(tid, amount) do
          {:ok, nice_response} ->
            {:ok, updated_payment} =
              Payments.confirm_payment(payment, %{
                payment_key: tid,
                status: "DONE",
                method: nice_response["payMethod"],
                approved_at: parse_datetime(nice_response["approvedAt"]),
                pg_response: nice_response
              })

            Projects.activate_premium(payment.project_id, "three_month")

            conn
            |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
            |> assign(:page_title, "결제 완료 - 오행시")
            |> render(:success, payment: updated_payment)

          {:error, %{body: body}} ->
            Payments.fail_payment(payment, %{pg_response: body})

            conn
            |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
            |> render(:fail, error_message: body["resultMsg"] || "결제 승인에 실패했습니다.")
        end
    end
  end

  def nice_return(conn, params) do
    message = params["resultMsg"] || "결제가 실패했습니다."
    order_id = params["orderId"]

    if order_id do
      payment = Payments.get_payment_by_order_id(order_id)
      if payment && payment.status == "PENDING", do: Payments.fail_payment(payment)
    end

    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "결제 실패 - 오행시")
    |> render(:fail, error_message: message)
  end

  def fail(conn, params) do
    message = params["resultMsg"] || params["message"] || "결제가 취소되었습니다."

    conn
    |> put_root_layout(html: {GanttPhoenixWeb.Layouts, :introduce})
    |> assign(:page_title, "결제 실패 - 오행시")
    |> render(:fail, error_message: message)
  end

  # ===========================================================================
  # Billing (Pro 구독) — 카드 입력 폼 → 서버-투-서버 빌링키 발급
  # ===========================================================================

  def register_billing(conn, %{
    "project_id" => project_id,
    "plan" => plan,
    "card_no" => card_no,
    "exp_month" => exp_month,
    "exp_year" => exp_year,
    "id_no" => id_no,
    "card_pw" => card_pw
  }) when plan in ["pro", "three_month", "annual"] do
    authorized = get_session(conn, :authorized_projects) || []

    cond do
      project_id not in authorized ->
        conn |> put_status(403) |> json(%{error: "프로젝트 접근 권한이 없습니다."})

      not valid_card_input?(card_no, exp_month, exp_year, id_no, card_pw) ->
        conn |> put_status(400) |> json(%{error: "카드 정보가 올바르지 않습니다."})

      true ->
        # 멱등성: 이미 활성 구독이 있으면 바로 성공 반환
        case Subscriptions.get_active_subscription(project_id) do
          %{} = sub ->
            json(conn, %{
              success: true,
              project_id: project_id,
              card_company: sub.card_company,
              card_number: sub.card_number,
              period_end: DateTime.to_iso8601(sub.current_period_end)
            })

          nil ->
            card_data = %{
              card_no: String.replace(card_no, ~r/\D/, ""),
              exp_month: exp_month,
              exp_year: exp_year,
              id_no: id_no,
              card_pw: card_pw
            }

            order_id = Payments.generate_billing_order_id(project_id)

            case NicePayments.register_billing_key(card_data, order_id) do
              {:ok, regist_response} ->
                bid = regist_response["bid"]
                Logger.info("[billing] 빌링키 발급 성공 bid=#{bid} project_id=#{project_id} plan=#{plan}")

                case do_billing(bid, project_id, regist_response, plan) do
                  {:ok, result} ->
                    json(conn, Map.put(result, :success, true))

                  {:error, message} ->
                    conn |> put_status(400) |> json(%{error: message})
                end

              {:error, %{body: body}} ->
                Logger.error("[billing] 빌링키 발급 실패 project_id=#{project_id} resultCode=#{body["resultCode"]} msg=#{body["resultMsg"]}")
                conn |> put_status(400) |> json(%{error: body["resultMsg"] || "카드 등록에 실패했습니다."})
            end
        end
    end
  end

  def register_billing(conn, _params) do
    conn |> put_status(400) |> json(%{error: "필수 파라미터가 누락되었습니다."})
  end

  def register_test_billing(conn, %{
    "card_no" => card_no,
    "exp_month" => exp_month,
    "exp_year" => exp_year,
    "id_no" => id_no,
    "card_pw" => card_pw
  }) do
    card_data = %{
      card_no: String.replace(card_no, ~r/\D/, ""),
      exp_month: exp_month,
      exp_year: exp_year,
      id_no: id_no,
      card_pw: card_pw
    }

    order_id = "TEST_BILLING_#{System.system_time(:millisecond)}"

    case NicePayments.register_billing_key(card_data, order_id) do
      {:ok, regist_response} ->
        bid = regist_response["bid"]
        Logger.info("[billing:test] 빌링키 발급 성공 bid=#{bid}")

        now = DateTime.utc_now() |> DateTime.truncate(:second)
        period_end = DateTime.add(now, 30, :day) |> DateTime.truncate(:second)

        json(conn, %{
          success: true,
          project_id: "test-pricing-page",
          card_company: regist_response["cardName"] || "테스트",
          card_number: regist_response["cardNo"] || "****",
          period_end: DateTime.to_iso8601(period_end)
        })

      {:error, %{body: body}} ->
        Logger.error("[billing:test] 빌링키 발급 실패 resultCode=#{body["resultCode"]} msg=#{body["resultMsg"]}")
        conn |> put_status(400) |> json(%{error: body["resultMsg"] || "카드 등록에 실패했습니다."})
    end
  end

  def register_test_billing(conn, _params) do
    conn |> put_status(400) |> json(%{error: "카드 정보가 필요합니다."})
  end

  # 빌링키로 첫 결제 실행 + 구독 생성 + 프리미엄 활성화
  defp do_billing(bid, project_id, regist_response, plan) do
    order_id = Payments.generate_billing_order_id(project_id)
    amount = Payments.plan_amount(plan)
    order_name = Payments.plan_name(plan)

    case NicePayments.charge_billing(bid, order_id, amount, order_name) do
      {:ok, charge_response} ->
        save_billing_result(bid, project_id, order_id, amount, regist_response, charge_response, plan)

      {:error, %{body: body}} ->
        # 안전망: 응답에 tid가 있으면 결제가 실제로 처리된 것
        if body["tid"] && body["tid"] != "" do
          Logger.warning("[billing] charge_billing 에러 응답이지만 tid 존재 — 성공 처리. project_id=#{project_id} tid=#{body["tid"]}")
          save_billing_result(bid, project_id, order_id, amount, regist_response, body, plan)
        else
          Logger.error("[billing] charge_billing 실패. project_id=#{project_id} resultCode=#{body["resultCode"]} msg=#{body["resultMsg"]}")
          {:error, body["resultMsg"] || "구독 결제에 실패했습니다."}
        end
    end
  end

  defp save_billing_result(bid, project_id, order_id, amount, regist_response, charge_response, plan) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)
    period_days = case plan do
      "pro" -> 30
      "three_month" -> 90
      "annual" -> 365
      _ -> 30
    end
    period_end = DateTime.add(now, period_days, :day) |> DateTime.truncate(:second)

    card_company = regist_response["cardName"] || charge_response["cardCode"]
    card_number = regist_response["cardNo"] || charge_response["cardNum"]

    sub_attrs = %{
      project_id: project_id,
      plan: plan,
      billing_key: bid,
      customer_key: project_id,
      card_company: card_company,
      card_number: card_number,
      status: "active",
      current_period_start: now,
      current_period_end: period_end,
      next_charge_at: period_end,
      last_charged_at: now,
      retry_count: 0,
      pg_response: charge_response
    }

    case Subscriptions.get_subscription_by_project(project_id) do
      nil -> Subscriptions.create_subscription(sub_attrs)
      existing -> Subscriptions.update_subscription(existing, sub_attrs)
    end

    payment_key = charge_response["tid"]
    Payments.create_billing_payment(project_id, plan, order_id, amount, payment_key, charge_response)

    Logger.info("[billing] activate_premium project_id=#{project_id} plan=#{plan} until=#{period_end}")
    Projects.activate_premium(project_id, plan, period_end)

    {:ok, %{
      project_id: project_id,
      amount: amount,
      card_company: card_company,
      card_number: card_number,
      period_end: DateTime.to_iso8601(period_end)
    }}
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
  # 테스트용 결제
  # ===========================================================================

  def create_test_order(conn, %{"plan" => plan}) when plan in ["pro", "three_month"] do
    amount = Payments.plan_amount(plan)
    order_id = "TEST_#{System.system_time(:millisecond)}"

    json(conn, %{
      orderId: order_id,
      amount: amount,
      orderName: Payments.plan_name(plan),
      clientId: NicePayments.client_id()
    })
  end

  def create_test_order(conn, _params) do
    conn |> put_status(400) |> json(%{error: "plan 파라미터가 필요합니다 (pro 또는 three_month)"})
  end

  # ===========================================================================
  # Private
  # ===========================================================================

  defp valid_card_input?(card_no, exp_month, exp_year, id_no, card_pw) do
    digits_only = String.replace(card_no, ~r/\D/, "")

    String.match?(digits_only, ~r/^\d{15,16}$/) and
      String.match?(exp_month, ~r/^(0[1-9]|1[0-2])$/) and
      String.match?(exp_year, ~r/^\d{2}$/) and
      String.match?(id_no, ~r/^\d{6}(\d{4})?$/) and
      String.match?(card_pw, ~r/^\d{2}$/)
  end

  defp parse_datetime(nil), do: nil

  defp parse_datetime(datetime_str) do
    case DateTime.from_iso8601(datetime_str) do
      {:ok, dt, _offset} -> DateTime.truncate(dt, :second)
      _ -> nil
    end
  end

  defp parse_amount(amount_str) when is_binary(amount_str), do: String.to_integer(amount_str)
  defp parse_amount(amount) when is_integer(amount), do: amount
end
