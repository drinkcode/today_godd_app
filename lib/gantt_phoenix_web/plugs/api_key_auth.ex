defmodule GanttPhoenixWeb.Plugs.ApiKeyAuth do
  @moduledoc """
  Plug that authenticates requests via API key (Bearer token).
  If no Authorization header is present, the request passes through
  for session-based auth handling downstream.
  """

  import Plug.Conn
  alias GanttPhoenix.ApiKeys
  alias GanttPhoenix.RateLimiter

  def init(opts), do: opts

  def call(conn, _opts) do
    case get_req_header(conn, "authorization") do
      ["Bearer " <> raw_key] ->
        authenticate_with_key(conn, raw_key)

      _ ->
        conn
    end
  end

  defp authenticate_with_key(conn, raw_key) do
    case ApiKeys.verify_key(raw_key) do
      {:ok, api_key} ->
        case RateLimiter.check_api_rate(api_key.id, api_key.permission) do
          {:ok, remaining, limit, reset} ->
            conn
            |> assign(:api_key, api_key)
            |> assign(:api_key_project_id, api_key.project_id)
            |> assign(:api_key_permission, api_key.permission)
            |> put_resp_header("x-ratelimit-limit", to_string(limit))
            |> put_resp_header("x-ratelimit-remaining", to_string(remaining))
            |> put_resp_header("x-ratelimit-reset", to_string(reset))

          {:error, :rate_limited, retry_after} ->
            conn
            |> put_status(:too_many_requests)
            |> put_resp_header("retry-after", to_string(retry_after))
            |> Phoenix.Controller.json(%{error: "Rate limit exceeded", retryAfter: retry_after})
            |> halt()
        end

      {:error, :invalid} ->
        conn
        |> put_status(:unauthorized)
        |> Phoenix.Controller.json(%{error: "Invalid API key"})
        |> halt()
    end
  end
end
