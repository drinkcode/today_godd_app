defmodule GanttPhoenixWeb.TaskItemJSON do
  @moduledoc """
  JSON rendering for task items.
  Note: The controller now uses json/2 directly with Tasks.convert_db_to_frontend/1.
  This module is kept for backward compatibility but is no longer actively used.
  """

  def index(%{items: items}) do
    items
  end
end
