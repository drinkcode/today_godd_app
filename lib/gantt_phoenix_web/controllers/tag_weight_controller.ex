defmodule GanttPhoenixWeb.TagWeightController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Tasks
  alias GanttPhoenix.Projects
  alias GanttPhoenixWeb.Broadcast

  # ===========================================================================
  # GET /api/files/:project_id/tag-weights
  # ===========================================================================

  def index(conn, %{"project_id" => project_id}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      weights = Tasks.list_tag_weights(project_id)
      json(conn, Enum.map(weights, fn tw ->
        %{"tagPath" => tw.tag_path, "weight" => tw.weight}
      end))
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # PUT /api/files/:project_id/tag-weights
  # ===========================================================================

  def batch_update(conn, %{"project_id" => project_id, "_json" => weights}) do
    with {:ok, project} <- fetch_project(project_id),
         :ok <- check_authorization(conn, project) do
      weights_map = Map.new(weights, fn w -> {w["tagPath"], w["weight"]} end)
      case Tasks.batch_upsert_tag_weights(project_id, weights_map) do
        {:ok, _} ->
          Broadcast.notify(project_id, "task:updated")
          json(conn, %{success: true})
        {:error, reason} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{error: "Update failed: #{inspect(reason)}"})
      end
    else
      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Project not found"})
      {:error, :unauthorized} ->
        conn |> put_status(:forbidden) |> json(%{error: "Access denied"})
    end
  end

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  defp fetch_project(project_id) do
    try do
      project = Projects.get_project!(project_id)
      {:ok, project}
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp check_authorization(conn, project) do
    if project.require_password_for_access do
      authorized_ids = get_session(conn, :authorized_projects) || []
      if project.id in authorized_ids do
        :ok
      else
        {:error, :unauthorized}
      end
    else
      :ok
    end
  end
end
