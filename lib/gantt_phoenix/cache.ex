defmodule GanttPhoenix.Cache do
  @moduledoc """
  ETS 기반 캐시 GenServer.

  프로젝트 데이터 등 빈번하게 읽히지만 드물게 변경되는 데이터를 캐싱하여
  매 API 요청마다 DB를 조회하는 비용을 제거합니다.
  """
  use GenServer

  @projects_table :projects_cache
  @ttl_ms :timer.minutes(10)

  # ===== Client API =====

  def start_link(_opts), do: GenServer.start_link(__MODULE__, :ok, name: __MODULE__)

  @doc "캐시에서 프로젝트를 조회합니다. 히트 시 {:ok, project}, 미스 시 :miss 반환."
  def get_project(id) do
    case :ets.lookup(@projects_table, id) do
      [{^id, project, inserted_at}] ->
        if System.monotonic_time(:millisecond) - inserted_at < @ttl_ms do
          {:ok, project}
        else
          :ets.delete(@projects_table, id)
          :miss
        end

      [] ->
        :miss
    end
  end

  @doc "프로젝트를 캐시에 저장합니다."
  def put_project(%{id: id} = project) do
    :ets.insert(@projects_table, {id, project, System.monotonic_time(:millisecond)})
    project
  end

  @doc "프로젝트 캐시를 무효화합니다."
  def invalidate_project(id) do
    :ets.delete(@projects_table, id)
  end

  # ===== GenServer callbacks =====

  @impl true
  def init(:ok) do
    :ets.new(@projects_table, [:set, :public, :named_table, read_concurrency: true])
    {:ok, %{}}
  end
end
