defmodule GanttPhoenix.RateLimiter do
  @moduledoc """
  ETS 기반 인증 시도 Rate Limiter.

  프로젝트 비밀번호 무차별 대입 공격을 방지합니다.
  {project_id, client_ip} 키 기준으로 실패 횟수를 추적하고,
  최대 시도 횟수 초과 시 일정 시간 잠금합니다.
  """
  use GenServer

  @table :auth_rate_limit
  @api_table :api_rate_limit
  @max_attempts 5
  @lockout_ms :timer.minutes(15)
  @cleanup_interval_ms :timer.minutes(5)
  @api_read_limit 60
  @api_write_limit 30

  # ===========================================================================
  # Client API
  # ===========================================================================

  def start_link(_opts), do: GenServer.start_link(__MODULE__, :ok, name: __MODULE__)

  @doc """
  인증 시도 전 호출. 잠금 상태면 {:locked, remaining_seconds} 반환.
  시도 가능하면 :ok 반환.
  """
  def check_rate_limit(project_id, client_ip) do
    key = {project_id, client_ip}
    now = System.monotonic_time(:millisecond)

    case :ets.lookup(@table, key) do
      [{^key, _count, _first_at, locked_until}] when is_integer(locked_until) and locked_until > 0 ->
        if now < locked_until do
          remaining = div(locked_until - now, 1000) + 1
          {:locked, remaining}
        else
          # 잠금 만료 → 기록 삭제 후 허용
          :ets.delete(@table, key)
          :ok
        end

      _ ->
        :ok
    end
  end

  @doc """
  인증 실패 시 호출. 시도 횟수를 증가시키고 결과 반환.
  {:failed, attempts_remaining} 또는 {:locked, remaining_seconds}.
  """
  def record_failed_attempt(project_id, client_ip) do
    key = {project_id, client_ip}
    now = System.monotonic_time(:millisecond)

    case :ets.lookup(@table, key) do
      [{^key, count, first_at, locked_until}] when is_integer(locked_until) and locked_until > 0 and now < locked_until ->
        # 이미 잠긴 상태
        remaining = div(locked_until - now, 1000) + 1
        {:locked, remaining}

      [{^key, count, first_at, _locked_until}] ->
        # 잠금 윈도우 초과 시 리셋
        if now - first_at > @lockout_ms do
          :ets.insert(@table, {key, 1, now, 0})
          {:failed, @max_attempts - 1}
        else
          new_count = count + 1

          if new_count >= @max_attempts do
            locked_until = now + @lockout_ms
            :ets.insert(@table, {key, new_count, first_at, locked_until})
            remaining = div(@lockout_ms, 1000)
            {:locked, remaining}
          else
            :ets.insert(@table, {key, new_count, first_at, 0})
            {:failed, @max_attempts - new_count}
          end
        end

      [] ->
        :ets.insert(@table, {key, 1, now, 0})
        {:failed, @max_attempts - 1}
    end
  end

  @doc """
  인증 성공 시 호출. 해당 키의 시도 기록 삭제.
  """
  def record_success(project_id, client_ip) do
    :ets.delete(@table, {project_id, client_ip})
    :ok
  end

  @doc """
  API 키 요청 rate limit 체크. 분당 슬라이딩 윈도우.
  {:ok, remaining, limit, reset_seconds} 또는 {:error, :rate_limited, retry_after_seconds}.
  """
  def check_api_rate(api_key_id, permission) do
    now_sec = System.system_time(:second)
    window = div(now_sec, 60)
    key = {api_key_id, window}
    limit = if permission == "read_write", do: @api_write_limit, else: @api_read_limit
    reset = (window + 1) * 60 - now_sec

    case :ets.lookup(@api_table, key) do
      [{^key, count}] when count >= limit ->
        {:error, :rate_limited, reset}

      [{^key, count}] ->
        :ets.update_counter(@api_table, key, 1)
        {:ok, limit - count - 1, limit, reset}

      [] ->
        :ets.insert(@api_table, {key, 1})
        {:ok, limit - 1, limit, reset}
    end
  end

  # ===========================================================================
  # GenServer callbacks
  # ===========================================================================

  @impl true
  def init(:ok) do
    :ets.new(@table, [:set, :public, :named_table, read_concurrency: true])
    :ets.new(@api_table, [:set, :public, :named_table, read_concurrency: true])
    schedule_cleanup()
    {:ok, %{}}
  end

  @impl true
  def handle_info(:cleanup, state) do
    now = System.monotonic_time(:millisecond)
    cutoff = now - @lockout_ms

    # 잠금이 만료되었고 첫 시도가 충분히 오래된 항목 삭제
    :ets.foldl(
      fn {key, _count, first_at, locked_until}, acc ->
        expired_lock = locked_until > 0 and now >= locked_until
        old_entry = first_at < cutoff and (locked_until == 0 or locked_until <= 0)

        if expired_lock or old_entry do
          :ets.delete(@table, key)
        end

        acc
      end,
      nil,
      @table
    )

    # API rate limit 테이블: 2분 이상 지난 윈도우 항목 삭제
    current_window = div(System.system_time(:second), 60)

    :ets.foldl(
      fn {{_id, window} = key, _count}, acc ->
        if window < current_window - 1 do
          :ets.delete(@api_table, key)
        end

        acc
      end,
      nil,
      @api_table
    )

    schedule_cleanup()
    {:noreply, state}
  end

  defp schedule_cleanup do
    Process.send_after(self(), :cleanup, @cleanup_interval_ms)
  end
end
