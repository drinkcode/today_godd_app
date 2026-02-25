defmodule GanttPhoenix.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      GanttPhoenixWeb.Telemetry,
      GanttPhoenix.Repo,
      {DNSCluster, query: Application.get_env(:gantt_phoenix, :dns_cluster_query) || :ignore},
      {Phoenix.PubSub, name: GanttPhoenix.PubSub},
      {Task.Supervisor, name: GanttPhoenix.TaskSupervisor},
      GanttPhoenix.Cache,
      GanttPhoenix.RateLimiter,
      {Finch, name: GanttPhoenix.Finch},
      GanttPhoenix.BillingScheduler,
      # Start to serve requests, typically the last entry
      GanttPhoenixWeb.Endpoint
    ]

    # See https://hexdocs.pm/elixir/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: GanttPhoenix.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    GanttPhoenixWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
