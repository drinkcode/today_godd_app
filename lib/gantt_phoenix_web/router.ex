defmodule GanttPhoenixWeb.Router do
  use GanttPhoenixWeb, :router

  pipeline :browser do
    plug :accepts, ["html"]
    plug :fetch_session
    plug :fetch_live_flash
    plug :put_root_layout, html: {GanttPhoenixWeb.Layouts, :root}
    plug :protect_from_forgery
    plug :put_secure_browser_headers
  end

  pipeline :api do
    plug :accepts, ["json"]
    plug :fetch_session
    plug GanttPhoenixWeb.Plugs.ApiKeyAuth
  end

  # NICE Payments return URL — 나이스 서버가 POST하므로 CSRF 보호 제외
  pipeline :nice_callback do
    plug :accepts, ["html"]
    plug :fetch_session
    plug :fetch_flash
    plug :put_root_layout, html: {GanttPhoenixWeb.Layouts, :root}
  end

  scope "/", GanttPhoenixWeb do
    pipe_through :browser

    get "/", PageController, :home
    get "/project/:id", PageController, :home
    get "/projects", PageController, :projects
    get "/introduce", PageController, :introduce
    get "/guide", PageController, :guide
    get "/privacy", PageController, :privacy
    get "/terms", PageController, :terms
    get "/pricing", PageController, :pricing
    get "/docs/api", PageController, :api_docs

    # Task/Group detail pages (SEO)
    get "/project/:project_id/t/:task_id/:slug", TaskDetailController, :show
    get "/project/:project_id/t/:task_id", TaskDetailController, :show_redirect

    # Password authentication (POST)
    post "/project/:project_id/authenticate", TaskDetailController, :authenticate

    # Payments
    get "/payments/fail", PaymentController, :fail

    # Billing (Pro 구독) — 레거시 URL 호환
    get "/billing/fail", PaymentController, :fail

    # Sitemap
    get "/sitemap.xml", SitemapController, :index
  end

  # NICE Payments 콜백 (CSRF 제외)
  scope "/", GanttPhoenixWeb do
    pipe_through :nice_callback
    post "/payments/nice-return", PaymentController, :nice_return
  end

  # API routes
  scope "/api", GanttPhoenixWeb do
    pipe_through :api

    # Projects
    get "/projects", ProjectController, :index
    get "/projects/mine", ProjectController, :mine
    post "/projects", ProjectController, :create
    get "/projects/:id/info", ProjectController, :info
    post "/projects/:id/auth", ProjectController, :auth
    put "/projects/:id", ProjectController, :update
    delete "/projects/:id", ProjectController, :delete
    put "/projects/:id/password", ProjectController, :update_password
    put "/projects/:id/set-password", ProjectController, :set_password
    post "/projects/:id/thumbnail", ProjectController, :update_thumbnail
    get "/projects/:id/file-upload-token", ProjectController, :file_upload_token
    post "/projects/:id/discard", ProjectController, :discard

    # API Keys
    get "/projects/:id/api-key", ApiKeyController, :show
    post "/projects/:id/api-key", ApiKeyController, :create
    delete "/projects/:id/api-key", ApiKeyController, :revoke
    put "/projects/:id/api-key/permission", ApiKeyController, :update_permission
    post "/projects/:id/api-key/regenerate", ApiKeyController, :regenerate

    # Members
    get "/projects/:id/members", MemberController, :index
    post "/projects/:id/members", MemberController, :create
    put "/projects/:id/members/:member_id", MemberController, :update
    delete "/projects/:id/members/:member_id", MemberController, :delete
    post "/projects/:id/members/:member_id/regenerate", MemberController, :regenerate
    put "/projects/:id/members/:member_id/dek", MemberController, :update_dek
    post "/projects/:id/auth/member", MemberController, :auth_member

    # E2E Encryption
    get "/projects/:id/encryption-meta", EncryptionController, :meta
    post "/projects/:id/enable-e2e", EncryptionController, :enable
    put "/projects/:id/encryption-keys", EncryptionController, :update_keys
    post "/projects/:id/disable-e2e", EncryptionController, :disable

    # Backups
    post "/projects/:project_id/backups", BackupController, :create
    get "/projects/:project_id/backups", BackupController, :index
    get "/projects/:project_id/backups/:id", BackupController, :show

    # Task Items
    get "/files/:project_id/items", TaskItemController, :index
    post "/files/:project_id/items", TaskItemController, :update_all
    post "/files/:project_id/items/create", TaskItemController, :create_one
    put "/files/:project_id/items/reorder", TaskItemController, :reorder
    put "/files/:project_id/items/reorder-tag-group", TaskItemController, :reorder_tag_group
    patch "/files/:project_id/items/:id", TaskItemController, :update_one
    delete "/files/:project_id/items/:id", TaskItemController, :delete

    # Tag Weights
    get "/files/:project_id/tag-weights", TagWeightController, :index
    put "/files/:project_id/tag-weights", TagWeightController, :batch_update

    # Context Recall
    get "/files/:project_id/context-recall", ContextRecallController, :index
    put "/files/:project_id/context-recall", ContextRecallController, :update

    # Payments
    post "/payments/orders", PaymentController, :create_order
    post "/payments/register-billing", PaymentController, :register_billing

    # Subscriptions
    post "/subscriptions/cancel", PaymentController, :cancel_subscription
    get "/subscriptions/:project_id", PaymentController, :get_subscription

    # AI Chat
    post "/ai/chat", AIController, :chat

    # YouTube Transcript
    post "/ai/youtube-transcript", AIController, :youtube_transcript
  end

  # Enable LiveDashboard and test endpoints in development
  if Application.compile_env(:gantt_phoenix, :dev_routes) do
    import Phoenix.LiveDashboard.Router

    scope "/dev" do
      pipe_through :browser

      live_dashboard "/dashboard", metrics: GanttPhoenixWeb.Telemetry
    end

    scope "/api", GanttPhoenixWeb do
      pipe_through :api

      post "/payments/test-order", PaymentController, :create_test_order
      post "/payments/test-register-billing", PaymentController, :register_test_billing
    end
  end
end
