defmodule GanttPhoenixWeb.PaymentController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Payments
  alias GanttPhoenix.Projects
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

            # 프로젝트 프리미엄 활성화
            activate_premium(payment.project_id)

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

  defp activate_premium(project_id) do
    project = Projects.get_project!(project_id)
    Projects.update_project(project, %{is_premium: true})
  end

  defp parse_datetime(nil), do: nil

  defp parse_datetime(datetime_str) do
    case DateTime.from_iso8601(datetime_str) do
      {:ok, dt, _offset} -> DateTime.truncate(dt, :second)
      _ -> nil
    end
  end
end
