defmodule GanttPhoenix.Tasks do
  @moduledoc """
  The Tasks context using JSONB store.
  """

  import Ecto.Query, warn: false
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Projects.ProjectData

  @doc """
  Returns the list of items for a given project from the JSON store.
  """
  def list_items(project_id) do
    case Repo.get(ProjectData, project_id) do
      nil -> []
      %ProjectData{items: items} -> items || []
    end
  end

  @doc """
  Replaces all items for a specific project by updating the JSONB column.
  """
  def replace_items(project_id, items_params) when is_list(items_params) do
    # Prepare data for upsert
    data = %{
      project_id: project_id,
      items: items_params
    }

    # Upsert logic
    case Repo.get(ProjectData, project_id) do
      nil ->
        %ProjectData{}
        |> ProjectData.changeset(data)
        |> Repo.insert()
      existing ->
        existing
        |> ProjectData.changeset(data)
        |> Repo.update()
    end
  end

  @doc """
  Deletes an item and its descendants from the JSON structure.
  """
  def delete_item_with_descendants(project_id, item_id) do
    case Repo.get(ProjectData, project_id) do
      nil -> {:error, :not_found}
      %ProjectData{items: items} = project_data ->
        # Filter items in memory
        new_items = remove_item_recursive(items, item_id)
        
        project_data
        |> ProjectData.changeset(%{items: new_items})
        |> Repo.update()
    end
  end

  defp remove_item_recursive(items, target_id) do
    # 1. Find the target item and all its children IDs
    ids_to_remove = find_descendant_ids(items, target_id, [target_id])
    
    # 2. Filter out items that are in the removal list
    Enum.reject(items, fn item -> 
      item["id"] in ids_to_remove 
    end)
  end

  defp find_descendant_ids(items, parent_id, acc) do
    children = Enum.filter(items, fn item -> item["parentId"] == parent_id end)
    child_ids = Enum.map(children, & &1["id"])
    
    new_acc = acc ++ child_ids
    
    Enum.reduce(child_ids, new_acc, fn child_id, current_acc -> 
      find_descendant_ids(items, child_id, current_acc)
    end) |> Enum.uniq()
  end
end
