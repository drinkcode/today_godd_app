# This file is responsible for configuring your application
# and its dependencies with the aid of the Config module.
#
# This configuration file is loaded before any dependency and
# is restricted to this project.

# General application configuration
import Config

config :gantt_phoenix,
  ecto_repos: [GanttPhoenix.Repo],
  generators: [timestamp_type: :utc_datetime],
  nice_client_id: System.get_env("NICE_CLIENT_ID") || "",
  nice_secret_key: System.get_env("NICE_SECRET_KEY") || "",
  nice_billing_client_id: System.get_env("NICE_BILLING_CLIENT_ID") || "",
  nice_billing_secret_key: System.get_env("NICE_BILLING_SECRET_KEY") || ""

# Configures the endpoint
config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Phoenix.Endpoint.Cowboy2Adapter,
  render_errors: [
    formats: [html: GanttPhoenixWeb.ErrorHTML, json: GanttPhoenixWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: GanttPhoenix.PubSub,
  live_view: [signing_salt: "QYvUm28s"]

# Configure esbuild (the version is required)
config :esbuild,
  version: "0.25.0",
  default: [
    args:
      ~w(ts/main.ts --bundle --outfile=../priv/static/assets/js/app.bundle.js --target=es2020 --format=iife --allow-overwrite --log-override:duplicate-case=silent),
    cd: Path.expand("../assets", __DIR__),
    env: %{"NODE_PATH" => Path.expand("../deps", __DIR__)}
  ],
  task_detail: [
    args:
      ~w(ts/taskDetail.ts --bundle --outfile=../priv/static/assets/js/task-detail.js --target=es2020 --format=iife --allow-overwrite --log-override:duplicate-case=silent),
    cd: Path.expand("../assets", __DIR__),
    env: %{"NODE_PATH" => Path.expand("../deps", __DIR__)}
  ]

# Configure tailwind (the version is required)
config :tailwind,
  version: "3.3.2",
  default: [
    args: ~w(
      --config=tailwind.config.js
      --input=css/app.css
      --output=../priv/static/assets/app.css
    ),
    cd: Path.expand("../assets", __DIR__)
  ]

# Configures Elixir's Logger
config :logger, :console,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason

# Import environment specific config. This must remain at the bottom
# of this file so it overrides the configuration defined above.
import_config "#{config_env()}.exs"
