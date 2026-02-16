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
  end

  scope "/", GanttPhoenixWeb do
    pipe_through :browser

    get "/", PageController, :home
    get "/project/:id", PageController, :home
    get "/projects", PageController, :projects
    get "/introduce", PageController, :introduce
  end

  # API routes
  scope "/api", GanttPhoenixWeb do
    pipe_through :api

    # Projects
    get "/projects", ProjectController, :index
    post "/projects", ProjectController, :create
    get "/projects/:id/info", ProjectController, :info
    post "/projects/:id/auth", ProjectController, :auth
    put "/projects/:id", ProjectController, :update
    delete "/projects/:id", ProjectController, :delete
    put "/projects/:id/password", ProjectController, :update_password
    post "/projects/:id/thumbnail", ProjectController, :update_thumbnail

    # Canvas - Initialize
    post "/postgres/initialize", CanvasController, :initialize

    # Canvas - Notes
    get "/postgres/:project_id/notes", CanvasController, :list_notes
    post "/postgres/:project_id/notes", CanvasController, :upsert_note
    delete "/postgres/:project_id/notes/:id", CanvasController, :delete_note

    # Canvas - Connections
    get "/postgres/:project_id/connections", CanvasController, :list_connections
    post "/postgres/:project_id/connections", CanvasController, :upsert_connection
    delete "/postgres/:project_id/connections/:id", CanvasController, :delete_connection

    # Canvas - Elements
    get "/postgres/:project_id/canvas-elements", CanvasController, :list_elements
    post "/postgres/:project_id/canvas-elements", CanvasController, :upsert_element
    delete "/postgres/:project_id/canvas-elements/:id", CanvasController, :delete_element

    # Canvas - State
    get "/postgres/:project_id/canvas-state", CanvasController, :get_state
    post "/postgres/:project_id/canvas-state", CanvasController, :upsert_state

    # Backups
    post "/projects/:project_id/backups", BackupController, :create
    get "/projects/:project_id/backups", BackupController, :index
    get "/projects/:project_id/backups/:id", BackupController, :show

    # Task Items
    get "/files/:project_id/items", TaskItemController, :index
    post "/files/:project_id/items", TaskItemController, :update_all
    post "/files/:project_id/items/create", TaskItemController, :create_one
    put "/files/:project_id/items/reorder", TaskItemController, :reorder
    patch "/files/:project_id/items/:id", TaskItemController, :update_one
    delete "/files/:project_id/items/:id", TaskItemController, :delete
  end

  # Enable LiveDashboard in development
  if Application.compile_env(:gantt_phoenix, :dev_routes) do
    # If you want to use the LiveDashboard in production, you should put
    # it behind authentication and allow only admins to access it.
    # If your application does not have an admins-only section yet,
    # you can use Plug.BasicAuth to set up some basic authentication
    # as long as you are also using SSL (which you should anyway).
    import Phoenix.LiveDashboard.Router

    scope "/dev" do
      pipe_through :browser

      live_dashboard "/dashboard", metrics: GanttPhoenixWeb.Telemetry
    end
  end
end
