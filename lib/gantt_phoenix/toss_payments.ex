defmodule GanttPhoenix.TossPayments do
  @confirm_url "https://api.tosspayments.com/v1/payments/confirm"
  @billing_auth_url "https://api.tosspayments.com/v1/billing/authorizations/issue"
  @billing_url "https://api.tosspayments.com/v1/billing"

  def confirm_payment(payment_key, order_id, amount) do
    post_request(@confirm_url, %{
      paymentKey: payment_key,
      orderId: order_id,
      amount: amount
    })
  end

  def issue_billing_key(auth_key, customer_key) do
    post_request(@billing_auth_url, %{
      authKey: auth_key,
      customerKey: customer_key
    })
  end

  def charge_billing_key(billing_key, customer_key, amount, order_id, order_name) do
    post_request("#{@billing_url}/#{billing_key}", %{
      customerKey: customer_key,
      amount: amount,
      orderId: order_id,
      orderName: order_name
    })
  end

  def client_key do
    Application.get_env(:gantt_phoenix, :toss_client_key)
  end

  defp post_request(url, body_map) do
    secret_key = Application.get_env(:gantt_phoenix, :toss_secret_key)
    auth = Base.encode64(secret_key <> ":")

    headers = [
      {"Authorization", "Basic #{auth}"},
      {"Content-Type", "application/json"}
    ]

    body = Jason.encode!(body_map)
    request = Finch.build(:post, url, headers, body)

    case Finch.request(request, GanttPhoenix.Finch) do
      {:ok, %Finch.Response{status: 200, body: response_body}} ->
        {:ok, Jason.decode!(response_body)}

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        {:error, %{status: 0, body: %{"message" => "연결 실패: #{inspect(reason)}"}}}
    end
  end
end
