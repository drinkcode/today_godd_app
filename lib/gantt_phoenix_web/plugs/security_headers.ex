defmodule GanttPhoenixWeb.Plugs.SecurityHeaders do
  @moduledoc """
  Custom security headers plug that allows NICE Payments integration.

  This plug replaces Phoenix's default `put_secure_browser_headers` to customize
  the Content Security Policy (CSP) while maintaining other security headers.

  The CSP is configured to allow:
  - NICE Payments SDK scripts from pay.nicepay.co.kr
  - NICE Payments iframes from *.nicepay.co.kr
  - API calls to api.nicepay.co.kr
  """
  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    conn
    |> put_csp_header()
    |> put_other_security_headers()
  end

  defp put_csp_header(conn) do
    csp_value = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://pay.nicepay.co.kr",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "frame-src https://*.nicepay.co.kr",
      "connect-src 'self' https://api.nicepay.co.kr wss://today.godd.app http://localhost:* http://127.0.0.1:*"
    ] |> Enum.join("; ")

    put_resp_header(conn, "content-security-policy", csp_value)
  end

  defp put_other_security_headers(conn) do
    conn
    |> put_resp_header("x-content-type-options", "nosniff")
    |> put_resp_header("x-frame-options", "SAMEORIGIN")
    |> put_resp_header("x-xss-protection", "1; mode=block")
  end
end
