defmodule GanttPhoenix.TossPayments do
  @confirm_url "https://api.tosspayments.com/v1/payments/confirm"

  def confirm_payment(payment_key, order_id, amount) do
    secret_key = Application.get_env(:gantt_phoenix, :toss_secret_key)
    auth = Base.encode64(secret_key <> ":")

    headers = [
      {"Authorization", "Basic #{auth}"},
      {"Content-Type", "application/json"}
    ]

    body =
      Jason.encode!(%{
        paymentKey: payment_key,
        orderId: order_id,
        amount: amount
      })

    request = Finch.build(:post, @confirm_url, headers, body)

    case Finch.request(request, GanttPhoenix.Finch) do
      {:ok, %Finch.Response{status: 200, body: response_body}} ->
        {:ok, Jason.decode!(response_body)}

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        {:error, %{status: 0, body: %{"message" => "연결 실패: #{inspect(reason)}"}}}
    end
  end

  def client_key do
    Application.get_env(:gantt_phoenix, :toss_client_key)
  end
end
