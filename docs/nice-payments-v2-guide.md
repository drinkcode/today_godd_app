# NICE Payments V2 결제 연동 가이드

실제 구현 및 디버깅 경험을 바탕으로 작성된 NICE V2 결제 연동 가이드.
일반결제(결제창)와 정기결제(빌링키 서버-투-서버) 두 플로우를 모두 다룬다.

---

## 목차

1. [환경 설정](#1-환경-설정)
2. [인증 방식](#2-인증-방식)
3. [일반결제 (결제창)](#3-일반결제-결제창)
4. [정기결제 (빌링키)](#4-정기결제-빌링키)
5. [AES 암호화 스펙](#5-aes-암호화-스펙)
6. [API 엔드포인트 요약](#6-api-엔드포인트-요약)
7. [DB 스키마](#7-db-스키마)
8. [자동 갱신 (스케줄러)](#8-자동-갱신-스케줄러)
9. [주의사항 및 삽질 기록](#9-주의사항-및-삽질-기록)

---

## 1. 환경 설정

### 환경변수

```
NICE_CLIENT_ID=R2_xxxxxxxxxxxxxxxxxxxx        # 일반결제용 Client ID
NICE_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # 일반결제용 Secret Key
NICE_BILLING_CLIENT_ID=                         # 빌링 전용 (없으면 일반키 사용)
NICE_BILLING_SECRET_KEY=                        # 빌링 전용 (없으면 일반키 사용)
```

- 나이스 관리자에서 발급받은 `Client ID`와 `Secret Key`를 사용
- 빌링 전용 MID가 별도로 있으면 `NICE_BILLING_*`에 설정, 없으면 일반키로 폴백

### Elixir 설정 예시

```elixir
# config/config.exs
config :my_app,
  nice_client_id: System.get_env("NICE_CLIENT_ID") || "",
  nice_secret_key: System.get_env("NICE_SECRET_KEY") || "",
  nice_billing_client_id: System.get_env("NICE_BILLING_CLIENT_ID") || "",
  nice_billing_secret_key: System.get_env("NICE_BILLING_SECRET_KEY") || ""
```

---

## 2. 인증 방식

모든 NICE V2 API는 **Basic Auth**를 사용한다.

```
Authorization: Basic {Base64(ClientID:SecretKey)}
Content-Type: application/json
```

```elixir
auth = Base.encode64(client_id <> ":" <> secret_key)
headers = [
  {"Authorization", "Basic #{auth}"},
  {"Content-Type", "application/json"}
]
```

---

## 3. 일반결제 (결제창)

일회성 결제 (예: Lifetime 이용권). NICE 결제창을 띄우고, 사용자가 결제 후 서버 콜백으로 승인 처리.

### 3.1 플로우

```
[프론트엔드]                    [백엔드]                    [NICE]
    |                              |                          |
    |-- POST /api/payments/orders ->|                          |
    |<- {orderId, amount, clientId} |                          |
    |                              |                          |
    |-- AUTHNICE.requestPay() ----------------------->|        |
    |                              |                  |        |
    |                              |<- POST /payments/nice-return (콜백)
    |                              |                          |
    |                              |-- POST /v1/payments/{tid} (승인요청) ->|
    |                              |<- {resultCode: "0000"} ---|
    |                              |                          |
    |<- 성공/실패 페이지 렌더링 ----|                          |
```

### 3.2 프론트엔드 — 결제창 호출

```html
<script src="https://pay.nicepay.co.kr/v1/js/"></script>
<script>
function pay(orderId, amount, orderName, clientId) {
    AUTHNICE.requestPay({
        clientId: clientId,
        method: 'card',
        orderId: orderId,
        amount: amount,
        goodsName: orderName,
        returnUrl: window.location.origin + '/payments/nice-return',
        failUrl: window.location.origin + '/payments/fail'
    });
}
</script>
```

### 3.3 백엔드 — 주문 생성

```elixir
def create_order(conn, %{"project_id" => project_id, "plan" => plan}) do
  case Payments.create_order(project_id, plan) do
    {:ok, payment} ->
      json(conn, %{
        orderId: payment.order_id,
        amount: payment.amount,
        orderName: "상품명",
        clientId: NicePayments.client_id()
      })
    {:error, _} ->
      conn |> put_status(422) |> json(%{error: "주문 생성 실패"})
  end
end
```

### 3.4 백엔드 — 콜백 처리 (nice_return)

NICE 결제창 콜백 파라미터는 `authResultCode`를 사용한다 (**`resultCode`가 아님!**).

```elixir
# 성공 콜백
def nice_return(conn, %{
  "authResultCode" => "0000",
  "tid" => tid,
  "orderId" => order_id,
  "amount" => amount_str
}) do
  amount = String.to_integer(amount_str)
  payment = Payments.get_payment_by_order_id(order_id)

  # 금액 검증
  if payment.amount != amount do
    # 에러 처리
  end

  # NICE 서버에 승인 요청
  case NicePayments.confirm_payment(tid, amount) do
    {:ok, response} ->
      # DB 업데이트, 프리미엄 활성화 등
    {:error, _} ->
      # 실패 처리
  end
end

# 실패 콜백 (catch-all)
def nice_return(conn, params) do
  # 실패 페이지 렌더링
end
```

### 3.5 승인 API

```
POST https://api.nicepay.co.kr/v1/payments/{tid}
Body: {"amount": 180000}
```

성공 시 `resultCode: "0000"` 반환.

---

## 4. 정기결제 (빌링키)

월간 구독 등 반복 결제. **NICE V2 결제창은 빌링키 발급을 지원하지 않는다** (`subscYn: 'Y'`는 V2에서 무효). 반드시 카드 정보를 직접 받아 서버-투-서버 API로 빌링키를 발급해야 한다.

### 4.1 플로우

```
[프론트엔드]                    [백엔드]                           [NICE]
    |                              |                                 |
    |-- 카드 정보 입력             |                                 |
    |-- POST /api/payments/register-billing ->|                      |
    |                              |                                 |
    |                              |-- POST /v1/subscribe/regist --->|
    |                              |   (AES 암호화된 카드 데이터)     |
    |                              |<- {bid: "BIK...", resultCode: "0000"}
    |                              |                                 |
    |                              |-- POST /v1/subscribe/{bid}/payments ->|
    |                              |   (첫 결제)                     |
    |                              |<- {resultCode: "0000", tid: ...}|
    |                              |                                 |
    |                              |-- DB: 구독 생성, 결제 기록      |
    |<- {success: true} ----------|                                 |
```

### 4.2 프론트엔드 — 카드 입력 폼

```html
<form id="cardForm">
  <input type="text" id="cardNo" placeholder="카드번호" maxlength="19">
  <input type="text" id="expiry" placeholder="MM/YY" maxlength="5">
  <input type="text" id="birthDate" placeholder="생년월일 6자리" maxlength="6">
  <input type="password" id="cardPw" placeholder="비밀번호 앞 2자리" maxlength="2">
</form>

<script>
async function registerBilling(projectId) {
    const expiry = document.getElementById('expiry').value; // "MM/YY"
    const [expMonth, expYear] = expiry.split('/');

    const res = await fetch('/api/payments/register-billing', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'include',
        body: JSON.stringify({
            project_id: projectId,
            card_no: document.getElementById('cardNo').value,
            exp_month: expMonth,
            exp_year: expYear,
            id_no: document.getElementById('birthDate').value,
            card_pw: document.getElementById('cardPw').value
        })
    });
    const data = await res.json();
    if (data.success) {
        // 성공 처리
    } else {
        // data.error 표시
    }
}
</script>
```

### 4.3 백엔드 — 빌링키 발급

```elixir
def register_billing(conn, %{
  "card_no" => card_no,
  "exp_month" => exp_month,
  "exp_year" => exp_year,
  "id_no" => id_no,
  "card_pw" => card_pw,
  "project_id" => project_id
}) do
  card_data = %{
    card_no: String.replace(card_no, ~r/\D/, ""),
    exp_month: exp_month,
    exp_year: exp_year,
    id_no: id_no,
    card_pw: card_pw
  }

  order_id = "billing_#{System.system_time(:second)}"

  case NicePayments.register_billing_key(card_data, order_id) do
    {:ok, response} ->
      bid = response["bid"]
      # bid로 첫 결제 실행 → 구독 생성
    {:error, %{body: body}} ->
      # body["resultMsg"]로 에러 표시
  end
end
```

### 4.4 빌링키 발급 API

```
POST https://api.nicepay.co.kr/v1/subscribe/regist
Body: {
  "encData": "AES 암호화된 카드 데이터 (HEX)",
  "orderId": "주문번호"
}
```

#### encData 생성 과정

1. 평문 조합: `cardNo=카드번호&expYear=YY&expMonth=MM&idNo=생년월일6자리&cardPw=비밀번호앞2자리`
2. AES-128-ECB 암호화 (키: SecretKey 앞 16바이트)
3. PKCS7 패딩
4. HEX 인코딩 (소문자)

성공 응답:
```json
{
  "resultCode": "0000",
  "bid": "BIKYUT00230xxxx",
  "cardCode": "02",
  "cardName": "[KB국민]"
}
```

### 4.5 빌링키로 결제 API

```
POST https://api.nicepay.co.kr/v1/subscribe/{bid}/payments
Body: {
  "orderId": "주문번호",
  "amount": 3800,
  "goodsName": "상품명",
  "cardQuota": 0,
  "useShopInterest": false
}
```

**필수 파라미터**: `cardQuota`와 `useShopInterest`를 반드시 포함해야 한다. 누락 시 `U100` 에러 발생.

- `cardQuota: 0` → 일시불
- `useShopInterest: false` → 상점 부담 무이자 미사용

---

## 5. AES 암호화 스펙

NICE V2 빌링키 발급용 카드 데이터 암호화.

| 항목 | 값 |
|------|-----|
| 알고리즘 | AES-128-ECB |
| 패딩 | PKCS5/PKCS7 |
| 키 | SecretKey 앞 16바이트 |
| IV | 없음 (ECB 모드) |
| 출력 인코딩 | HEX (소문자) |

### Elixir 구현

```elixir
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
```

### Python 구현

```python
from Crypto.Cipher import AES
import binascii

def aes_encrypt(plaintext: str, secret_key: str) -> str:
    key = secret_key[:16].encode('utf-8')
    data = plaintext.encode('utf-8')

    # PKCS7 padding
    pad_len = 16 - (len(data) % 16)
    data += bytes([pad_len] * pad_len)

    cipher = AES.new(key, AES.MODE_ECB)
    encrypted = cipher.encrypt(data)
    return binascii.hexlify(encrypted).decode('utf-8')
```

### Node.js 구현

```javascript
const crypto = require('crypto');

function aesEncrypt(plaintext, secretKey) {
    const key = Buffer.from(secretKey.slice(0, 16), 'utf-8');
    const cipher = crypto.createCipheriv('aes-128-ecb', key, null);
    cipher.setAutoPadding(true); // PKCS7 자동 패딩
    let encrypted = cipher.update(plaintext, 'utf-8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
}
```

### Java 구현

```java
import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;
import org.apache.commons.codec.binary.Hex;

public static String aesEncrypt(String plaintext, String secretKey) throws Exception {
    byte[] key = secretKey.substring(0, 16).getBytes("UTF-8");
    SecretKeySpec keySpec = new SecretKeySpec(key, "AES");
    Cipher cipher = Cipher.getInstance("AES/ECB/PKCS5Padding");
    cipher.init(Cipher.ENCRYPT_MODE, keySpec);
    byte[] encrypted = cipher.doFinal(plaintext.getBytes("UTF-8"));
    return Hex.encodeHexString(encrypted);
}
```

### 평문 포맷

```
cardNo=카드번호&expYear=YY&expMonth=MM&idNo=생년월일6자리&cardPw=비밀번호앞2자리
```

예시:
```
cardNo=5310123412341234&expYear=28&expMonth=12&idNo=900101&cardPw=12
```

---

## 6. API 엔드포인트 요약

| 용도 | Method | URL | 비고 |
|------|--------|-----|------|
| 결제 승인 | POST | `/v1/payments/{tid}` | 결제창 결제 승인 |
| 빌링키 발급 | POST | `/v1/subscribe/regist` | 서버-투-서버, encData 필수 |
| 빌링 결제 | POST | `/v1/subscribe/{bid}/payments` | cardQuota, useShopInterest 필수 |

Base URL: `https://api.nicepay.co.kr`

---

## 7. DB 스키마

### payments 테이블

| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID | PK |
| order_id | string | 주문번호 (유니크) |
| payment_key | string | NICE tid |
| project_id | string | 프로젝트/사용자 식별자 |
| plan | string | "pro" / "lifetime" |
| amount | integer | 결제 금액 (원) |
| status | string | "PENDING" / "DONE" / "FAILED" |
| method | string | 결제 수단 |
| approved_at | utc_datetime | 승인 시각 |
| cancelled_at | utc_datetime | 취소 시각 |
| pg_response | map (jsonb) | NICE 응답 전체 저장 |
| inserted_at | utc_datetime | 생성 시각 |
| updated_at | utc_datetime | 수정 시각 |

### subscriptions 테이블

| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID | PK |
| project_id | string | 프로젝트/사용자 식별자 (유니크) |
| billing_key | string | NICE bid |
| customer_key | string | 고객 식별자 |
| card_company | string | 카드사 이름 |
| card_number | string | 마스킹된 카드번호 |
| status | string | "active" / "cancelled" / "expired" |
| current_period_start | utc_datetime | 현재 구독 기간 시작 |
| current_period_end | utc_datetime | 현재 구독 기간 종료 |
| next_charge_at | utc_datetime | 다음 결제 예정일 |
| last_charged_at | utc_datetime | 마지막 결제 시각 |
| retry_count | integer | 결제 실패 재시도 횟수 |
| cancelled_at | utc_datetime | 구독 취소 시각 |
| pg_response | map (jsonb) | 최근 PG 응답 |
| inserted_at | utc_datetime | 생성 시각 |
| updated_at | utc_datetime | 수정 시각 |

---

## 8. 자동 갱신 (스케줄러)

GenServer 기반으로 15분마다 구독 갱신을 체크한다.

```elixir
defmodule BillingScheduler do
  use GenServer

  @check_interval :timer.minutes(15)

  def handle_info(:check_billing, state) do
    process_due_charges()       # next_charge_at <= now인 구독 결제
    process_expired_subscriptions()  # retry_count 초과 구독 만료
    deactivate_expired_pro()    # premium_until 지난 프로젝트 비활성화
    schedule_check()
    {:noreply, state}
  end

  defp process_due_charges do
    subscriptions = get_subscriptions_due_for_charge()

    Enum.each(subscriptions, fn sub ->
      case NicePayments.charge_billing(sub.billing_key, order_id, amount, goods_name) do
        {:ok, response} ->
          # 결제 성공: payments 기록, 구독 갱신, 프리미엄 연장
          period_end = DateTime.add(now, 30, :day)
          record_charge_success(sub, now, period_end)
          activate_premium(sub.project_id, "pro", period_end)

        {:error, _} ->
          # 실패: retry_count 증가
          record_charge_failure(sub)
      end
    end)
  end
end
```

---

## 9. 주의사항 및 삽질 기록

실제 연동 과정에서 겪은 문제들. 공식 문서에 명확하지 않은 부분이 많으므로 참고.

### `subscYn: 'Y'`는 V2에서 무효

NICE V2 결제창(`AUTHNICE.requestPay`)은 **빌링키 발급을 지원하지 않는다**. `subscYn: 'Y'` 파라미터를 넣어도 무시되고, 실제 금액이 일반결제로 청구된다. 빌링키는 반드시 `/v1/subscribe/regist` 서버-투-서버 API를 사용해야 한다.

### 콜백 파라미터: `authResultCode` (not `resultCode`)

NICE 결제창 콜백(returnUrl)으로 전달되는 파라미터는 `authResultCode`이다. `resultCode`가 아니다. 패턴 매칭 시 주의.

```
# 콜백 파라미터 예시
authResultCode=0000
authResultMsg=인증 성공
authToken=NICEUNTT...
tid=UT00230...
orderId=oh_lifetime_xxxx
amount=180000
```

### AES 암호화: ECB 모드 + HEX 인코딩

| 흔한 실수 | 올바른 값 |
|-----------|-----------|
| AES-128-**CBC** | AES-128-**ECB** |
| **Base64** 인코딩 | **HEX** 인코딩 (소문자) |
| IV 사용 | IV 없음 (ECB는 IV 불필요) |

잘못 설정하면 `F101` 에러(PKCS 관련) 발생.

### `cardQuota`와 `useShopInterest` 필수

`/v1/subscribe/{bid}/payments` 호출 시 이 두 파라미터를 누락하면 `U100` 에러 발생.

```json
{
  "cardQuota": 0,
  "useShopInterest": false
}
```

### 빈 문자열 tid 주의

에러 응답에서 `tid`가 빈 문자열(`""`)로 올 수 있다. Elixir에서 빈 문자열은 truthy이므로 명시적 체크 필요.

```elixir
# 잘못된 코드
if body["tid"] do  # "" 도 true

# 올바른 코드
if body["tid"] && body["tid"] != "" do
```

### 빌링 전용 MID는 별도 확인 필요

나이스 관리자에서 빌링 전용 MID가 발급되어 있는지 확인. 없으면 일반 MID로 폴백하되, 빌링 API 자체는 정상 동작한다.

### 카드 데이터 보안

- 카드 데이터(card_no, card_pw 등)는 **절대 로그에 기록하지 말 것**
- 서버 메모리에서만 처리하고 즉시 폐기
- HTTPS 필수
- 프론트엔드에서 백엔드로 전송 시에도 HTTPS 경유
