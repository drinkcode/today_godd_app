import Config

# config/runtime.exs is executed for all environments, including
# during releases. It is executed after compilation and before the
# system starts, so it is typically used to load production configuration
# and secrets from environment variables or elsewhere. Do not define
# any compile-time configuration in here, as it won't be applied.
# The block below contains prod specific runtime configuration.

# ## Using releases
#
# If you use `mix release`, you need to explicitly enable the server
# by passing the PHX_SERVER=true when you start it:
#
#     PHX_SERVER=true bin/gantt_phoenix start
#
# Alternatively, you can use `mix phx.gen.release` to generate a `bin/server`
# script that automatically sets the env var above.
if System.get_env("PHX_SERVER") do
  config :gantt_phoenix, GanttPhoenixWeb.Endpoint, server: true
end

# NICE Payments
if nice_client_id = System.get_env("NICE_CLIENT_ID") do
  config :gantt_phoenix, :nice_client_id, nice_client_id
end

if nice_secret_key = System.get_env("NICE_SECRET_KEY") do
  config :gantt_phoenix, :nice_secret_key, nice_secret_key
end

# NICE Payments 빌링(정기결제) 전용 MID
if nice_billing_client_id = System.get_env("NICE_BILLING_CLIENT_ID") do
  config :gantt_phoenix, :nice_billing_client_id, nice_billing_client_id
end

if nice_billing_secret_key = System.get_env("NICE_BILLING_SECRET_KEY") do
  config :gantt_phoenix, :nice_billing_secret_key, nice_billing_secret_key
end

# File Upload Service
if file_upload_admin_key = System.get_env("FILE_UPLOAD_ADMIN_KEY") do
  config :gantt_phoenix, :file_upload_admin_key, file_upload_admin_key
end

# AI API Keys
if anthropic_api_key = System.get_env("ANTHROPIC_API_KEY") do
  config :gantt_phoenix, :anthropic_api_key, anthropic_api_key
end

if openai_api_key = System.get_env("OPENAI_API_KEY") do
  config :gantt_phoenix, :openai_api_key, openai_api_key
end

if google_api_key = System.get_env("GOOGLE_API_KEY") do
  config :gantt_phoenix, :google_api_key, google_api_key
end

if config_env() == :prod do
  database_url =
    System.get_env("DATABASE_URL") ||
      raise """
      environment variable DATABASE_URL is missing.
      For example: ecto://USER:PASS@HOST/DATABASE
      """

  maybe_ipv6 = if System.get_env("ECTO_IPV6") in ~w(true 1), do: [:inet6], else: []

  config :gantt_phoenix, GanttPhoenix.Repo,
    # ssl: true,
    url: database_url,
    pool_size: String.to_integer(System.get_env("POOL_SIZE") || "10"),
    socket_options: maybe_ipv6

  # The secret key base is used to sign/encrypt cookies and other secrets.
  # A default value is used in config/dev.exs and config/test.exs but you
  # want to use a different value for prod and you most likely don't want
  # to check this value into version control, so we use an environment
  # variable instead.
  secret_key_base =
    System.get_env("SECRET_KEY_BASE") ||
      raise """
      environment variable SECRET_KEY_BASE is missing.
      You can generate one by calling: mix phx.gen.secret
      """

  host = System.get_env("PHX_HOST") || "example.com"
  port = String.to_integer(System.get_env("PORT") || "4000")

  config :gantt_phoenix, :dns_cluster_query, System.get_env("DNS_CLUSTER_QUERY")

  config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    http: [
      # Enable IPv6 and bind on all interfaces.
      # Set it to  {0, 0, 0, 0, 0, 0, 0, 1} for local network only access.
      # See the documentation on https://hexdocs.pm/plug_cowboy/Plug.Cowboy.html
      # for details about using IPv6 vs IPv4 and loopback vs public addresses.
      ip: {0, 0, 0, 0, 0, 0, 0, 0},
      port: port
    ],
    secret_key_base: secret_key_base,
    check_origin: ["//today.godd.app", "//gantt.godd.app"]

  # ## SSL Support
  #
  # To get SSL working, you will need to add the `https` key
  # to your endpoint configuration:
  #
  #     config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  #       https: [
  #         ...,
  #         port: 443,
  #         cipher_suite: :strong,
  #         keyfile: System.get_env("SOME_APP_SSL_KEY_PATH"),
  #         certfile: System.get_env("SOME_APP_SSL_CERT_PATH")
  #       ]
  #
  # The `cipher_suite` is set to `:strong` to support only the
  # latest and more secure SSL ciphers. This means old browsers
  # and clients may not be supported. You can set it to
  # `:compatible` for wider support.
  #
  # `:keyfile` and `:certfile` expect an absolute path to the key
  # and cert in disk or a relative path inside priv, for example
  # "priv/ssl/server.key". For all supported SSL configuration
  # options, see https://hexdocs.pm/plug/Plug.SSL.html#configure/1
  #
  # We also recommend setting `force_ssl` in your endpoint, ensuring
  # no data is ever sent via http, always redirecting to https:
  #
  #     config :gantt_phoenix, GanttPhoenixWeb.Endpoint,
  #       force_ssl: [hsts: true]
  #
  # Check `Plug.SSL` for all available options in `force_ssl`.
end
