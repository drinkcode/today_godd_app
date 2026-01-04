defmodule GanttPhoenixWeb.TaskItemJSON do
  # Since items are now just maps (from JSONB), we don't alias a Schema
  # alias GanttPhoenix.Tasks.TaskItem 

  def index(%{items: items}) do
    # items is already a list of maps, we can just return it.
    # However, if we want to ensure specific keys or transformation, we can map over it.
    # For now, let's assume the stored JSON is already in the correct format 
    # (since the frontend sends it and we store it as is).
    items
  end
end