defmodule GanttPhoenix.NicePayments do
  require Logger

  @confirm_url "https://api.nicepay.co.kr/v1/payments/"
  @subscribe_regist_url "https://api.nicepay.co.kr/v1/subscribe/regist"
  @subscribe_url "https://api.nicepay.co.kr/v1/subscribe/"

  def confirm_payment(tid, amount) do
    post_request("#{@confirm_url}#{tid}", %{amount: amount})
  end

  def charge_billing(bid, order_id, amount, goods_name) do
    billing_post_request("#{@subscribe_url}#{bid}/payments", %{
      orderId: order_id,
      amount: amount,
      goodsName: goods_name,
      cardQuota: 0,
      useShopInterest: false
    })
  end

  @doc """
  카드 데이터를 AES 암호화하여 빌링키(bid)를 발급받습니다.
  card_data: %{card_no, exp_year, exp_month, id_no, card_pw}
  주의: card_data는 절대 로그에 기록하지 마세요.
  """
  def register_billing_key(card_data, order_id) do
    plaintext =
      "cardNo=#{card_data.card_no}" <>
      "&expYear=#{card_data.exp_year}" <>
      "&expMonth=#{card_data.exp_month}" <>
      "&idNo=#{card_data.id_no}" <>
      "&cardPw=#{card_data.card_pw}"

    enc_data = aes_encrypt(plaintext)

    billing_post_request(@subscribe_regist_url, %{
      encData: enc_data,
      orderId: order_id
    })
  end

  def client_id do
    Application.get_env(:gantt_phoenix, :nice_client_id)
  end

  def billing_client_id do
    case Application.get_env(:gantt_phoenix, :nice_billing_client_id) do
      nil -> client_id()
      "" -> client_id()
      id -> id
    end
  end

  def billing_secret_key do
    case Application.get_env(:gantt_phoenix, :nice_billing_secret_key) do
      nil -> Application.get_env(:gantt_phoenix, :nice_secret_key)
      "" -> Application.get_env(:gantt_phoenix, :nice_secret_key)
      key -> key
    end
  end

  # AES-128-ECB 암호화 (NICE V2 스펙: KEY = SecretKey 앞 16바이트)
  # AES/ECB/PKCS5padding — NICE V2 공식 스펙
  defp aes_encrypt(plaintext) do
    secret = billing_secret_key()
    key = binary_part(secret, 0, 16)
    padded = pkcs7_pad(plaintext, 16)
    encrypted = :crypto.crypto_one_time(:aes_128_ecb, key, padded, encrypt: true)
    Base.encode16(encrypted, case: :lower)
  end

  defp pkcs7_pad(data, block_size) do
    pad_len = block_size - rem(byte_size(data), block_size)
    data <> :binary.copy(<<pad_len>>, pad_len)
  end

  # 일반결제용 POST
  defp post_request(url, body_map) do
    client_id = Application.get_env(:gantt_phoenix, :nice_client_id)
    secret_key = Application.get_env(:gantt_phoenix, :nice_secret_key)
    auth = Base.encode64(client_id <> ":" <> secret_key)

    headers = [
      {"Authorization", "Basic #{auth}"},
      {"Content-Type", "application/json"}
    ]

    body = Jason.encode!(body_map)
    request = Finch.build(:post, url, headers, body)

    case Finch.request(request, GanttPhoenix.Finch, receive_timeout: 15_000) do
      {:ok, %Finch.Response{status: 200, body: response_body}} ->
        decoded = Jason.decode!(response_body)
        Logger.info("[NicePayments] POST #{url} → resultCode=#{decoded["resultCode"]} response=#{response_body}")

        if decoded["resultCode"] == "0000" do
          {:ok, decoded}
        else
          {:error, %{status: 200, body: decoded}}
        end

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        Logger.warning("[NicePayments] POST #{url} → HTTP #{status} response=#{response_body}")
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        Logger.error("[NicePayments] POST #{url} → 연결 실패: #{inspect(reason)}")
        {:error, %{status: 0, body: %{"resultMsg" => "연결 실패: #{inspect(reason)}"}}}
    end
  end

  # 빌링(정기결제) 전용 POST — 빌링 MID/SecretKey 사용
  defp billing_post_request(url, body_map) do
    bid_client = Application.get_env(:gantt_phoenix, :nice_billing_client_id)
    bid_secret = Application.get_env(:gantt_phoenix, :nice_billing_secret_key)

    {client_id, secret_key} =
      if bid_client in [nil, ""] or bid_secret in [nil, ""] do
        {Application.get_env(:gantt_phoenix, :nice_client_id),
         Application.get_env(:gantt_phoenix, :nice_secret_key)}
      else
        {bid_client, bid_secret}
      end

    auth = Base.encode64(client_id <> ":" <> secret_key)

    headers = [
      {"Authorization", "Basic #{auth}"},
      {"Content-Type", "application/json"}
    ]

    body = Jason.encode!(body_map)
    request = Finch.build(:post, url, headers, body)

    case Finch.request(request, GanttPhoenix.Finch, receive_timeout: 15_000) do
      {:ok, %Finch.Response{status: 200, body: response_body}} ->
        decoded = Jason.decode!(response_body)
        Logger.info("[NicePayments:billing] POST #{url} → resultCode=#{decoded["resultCode"]} response=#{response_body}")

        if decoded["resultCode"] == "0000" do
          {:ok, decoded}
        else
          {:error, %{status: 200, body: decoded}}
        end

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        Logger.warning("[NicePayments:billing] POST #{url} → HTTP #{status} response=#{response_body}")
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        Logger.error("[NicePayments:billing] POST #{url} → 연결 실패: #{inspect(reason)}")
        {:error, %{status: 0, body: %{"resultMsg" => "연결 실패: #{inspect(reason)}"}}}
    end
  end
end
