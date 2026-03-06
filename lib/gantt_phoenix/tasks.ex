defmodule GanttPhoenix.Tasks do
  @moduledoc """
  The Tasks context — row-based storage in task_items table.
  """

  import Ecto.Query, warn: false
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Tasks.TaskItem
  alias GanttPhoenix.Tasks.TagWeight

  # ===========================================================================
  # LIST
  # ===========================================================================

  @doc "Returns all items for a project, ordered by sort_order."
  def list_items(project_id) do
    TaskItem
    |> where([t], t.project_id == ^project_id)
    |> order_by([t], asc: t.sort_order)
    |> Repo.all()
  end

  # ===========================================================================
  # CREATE
  # ===========================================================================

  @doc "Creates a single task item."
  def create_item(attrs) do
    %TaskItem{}
    |> TaskItem.changeset(attrs)
    |> Repo.insert()
  end

  # ===========================================================================
  # UPDATE ONE
  # ===========================================================================

  @doc "Updates a single task item by ID."
  def update_item(id, attrs) do
    case Repo.get(TaskItem, id) do
      nil ->
        {:error, :not_found}

      item ->
        item
        |> TaskItem.update_changeset(attrs)
        |> Repo.update()
    end
  end

  # ===========================================================================
  # REORDER (100K optimized: VALUES + UPDATE JOIN, single query)
  # ===========================================================================

  @doc """
  Batch update sort_order and parent_id for changed items.
  Expects a list of maps: [%{"id" => ..., "sort_order" => ..., "parent_id" => ...}, ...]
  Only changed items should be sent by the frontend for optimal performance.
  """
  def reorder_items(_project_id, []), do: {:ok, 0}

  def reorder_items(project_id, items_order) when is_list(items_order) do
    # SECURITY: Use parameterized VALUES to prevent SQL injection
    {placeholders, params} =
      items_order
      |> Enum.with_index(1)
      |> Enum.reduce({[], []}, fn {item, index}, {ph_acc, param_acc} ->
        id = item["id"] || to_string(item[:id])
        sort = to_string(item["sort_order"] || item[:sort_order])
        parent = normalize_parent_id(item["parent_id"] || item[:parent_id])

        # Build placeholders: ($2, $3, $4), ($5, $6, $7), ($8, $9, $10), ...
        base_idx = index * 3 - 1
        placeholder = "($#{base_idx}, $#{base_idx + 1}, $#{base_idx + 2})"

        {[placeholder | ph_acc], [parent, sort, id | param_acc]}
      end)

    values_clause = placeholders |> Enum.reverse() |> Enum.join(", ")
    all_params = [project_id | Enum.reverse(params)]

    Repo.query(
      """
      UPDATE task_items ti
      SET sort_order = v.sort_order::integer,
          parent_id = v.parent_id,
          updated_at = NOW()
      FROM (VALUES #{values_clause}) AS v(id, sort_order, parent_id)
      WHERE ti.id = v.id AND ti.project_id = $1
      """,
      all_params
    )
  end

  # ===========================================================================
  # REPLACE ALL (bulk / backup, 100K optimized: insert_all + chunk)
  # ===========================================================================

  @doc """
  Replaces ALL items for a project. Used for backup writes and legacy bulk save.
  Deletes existing items and inserts new ones in a transaction.
  """
  def replace_all_items(project_id, items_params, e2e_enabled \\ false)
      when is_list(items_params) do
    now = NaiveDateTime.utc_now() |> NaiveDateTime.truncate(:second)

    entries =
      items_params
      |> Enum.with_index()
      |> Enum.map(fn {item, index} ->
        convert_frontend_to_db(item, project_id, index, e2e_enabled)
        |> Map.put(:inserted_at, now)
        |> Map.put(:updated_at, now)
      end)

    Repo.transaction(fn ->
      TaskItem
      |> where([t], t.project_id == ^project_id)
      |> Repo.delete_all()

      entries
      |> Enum.chunk_every(5000)
      |> Enum.each(fn chunk ->
        Repo.insert_all(TaskItem, chunk, on_conflict: :nothing)
      end)
    end)
  end

  # ===========================================================================
  # DELETE (recursive CTE for descendants)
  # ===========================================================================

  @doc "Deletes an item and all its descendants."
  def delete_item_with_descendants(project_id, item_id) do
    descendant_ids = find_all_descendant_ids(project_id, item_id)
    all_ids = [item_id | descendant_ids]

    {count, _} =
      TaskItem
      |> where([t], t.project_id == ^project_id and t.id in ^all_ids)
      |> Repo.delete_all()

    {:ok, count}
  end

  defp find_all_descendant_ids(project_id, parent_id) do
    query = """
    WITH RECURSIVE descendants AS (
      SELECT id FROM task_items
      WHERE project_id = $1 AND parent_id = $2
      UNION ALL
      SELECT ti.id FROM task_items ti
      INNER JOIN descendants d ON ti.parent_id = d.id
      WHERE ti.project_id = $1
    )
    SELECT id FROM descendants
    """

    case Repo.query(query, [project_id, parent_id]) do
      {:ok, %{rows: rows}} -> Enum.map(rows, fn [id] -> id end)
      _ -> []
    end
  end

  # ===========================================================================
  # Conversion: frontend camelCase <-> DB snake_case
  # ===========================================================================

  @doc "Convert frontend camelCase map to DB snake_case attrs."
  def convert_frontend_to_db(item, project_id, sort_order),
    do: convert_frontend_to_db(item, project_id, sort_order, false)

  def convert_frontend_to_db(item, project_id, sort_order, e2e_enabled) do
    base = %{
      id: item["id"],
      project_id: project_id,
      is_group: item["isGroup"] || false,
      parent_id: normalize_parent_id(item["parentId"]),
      sort_order: sort_order,
      color: item["color"] || "#C7C7C7",
      is_collapsed: item["isCollapsed"] || false,
      start_date: item["start"],
      end_date: item["end"],
      pin_to_today: item["pinToToday"] || false,
      pin_to_top: item["pinToTop"] || false,
      tags: item["tags"] || [],
      tag_priorities: item["tagPriorities"] || %{},
      assignee_member_id: item["assigneeMemberId"]
    }

    if e2e_enabled do
      Map.merge(base, %{
        name: "[encrypted]",
        description: "",
        tags: [],
        tag_priorities: %{},
        encrypted_name: safe_base64_decode(item["encryptedName"]),
        encrypted_description: safe_base64_decode(item["encryptedDescription"]),
        encrypted_tags: safe_base64_decode(item["encryptedTags"]),
        encrypted_tag_priorities: safe_base64_decode(item["encryptedTagPriorities"])
      })
    else
      Map.merge(base, %{
        name: item["name"] || "",
        description: item["description"] || ""
      })
    end
  end

  defp safe_base64_decode(nil), do: nil

  defp safe_base64_decode(str) when is_binary(str) do
    case Base.decode64(str) do
      {:ok, binary} -> binary
      :error -> nil
    end
  end

  @doc "Convert DB row to frontend camelCase map."
  def convert_db_to_frontend(%TaskItem{} = item), do: convert_db_to_frontend(item, false)

  def convert_db_to_frontend(%TaskItem{} = item, e2e_enabled) do
    base = %{
      "id" => item.id,
      "isGroup" => item.is_group,
      "parentId" => item.parent_id,
      "color" => item.color,
      "isCollapsed" => item.is_collapsed,
      "start" => item.start_date,
      "end" => item.end_date,
      "pinToToday" => item.pin_to_today || false,
      "pinToTop" => item.pin_to_top || false,
      "tags" => item.tags || [],
      "tagPriorities" => item.tag_priorities || %{},
      "assigneeMemberId" => item.assignee_member_id
    }

    if e2e_enabled do
      Map.merge(base, %{
        "encryptedName" => safe_base64_encode(item.encrypted_name),
        "encryptedDescription" => safe_base64_encode(item.encrypted_description),
        "encryptedTags" => safe_base64_encode(item.encrypted_tags),
        "encryptedTagPriorities" => safe_base64_encode(item.encrypted_tag_priorities),
        "name" => "[encrypted]",
        "description" => "",
        "tags" => [],
        "tagPriorities" => %{}
      })
    else
      Map.merge(base, %{
        "name" => item.name,
        "description" => item.description || ""
      })
    end
  end

  defp safe_base64_encode(nil), do: nil
  defp safe_base64_encode(binary) when is_binary(binary), do: Base.encode64(binary)

  # ===========================================================================
  # SINGLE ITEM LOOKUP (for detail pages)
  # ===========================================================================

  @doc "Gets a single task item by project_id and task_id."
  def get_item(project_id, task_id) do
    TaskItem
    |> where([t], t.project_id == ^project_id and t.id == ^task_id)
    |> Repo.one()
  end

  @doc "Gets direct children of a parent item, ordered by sort_order."
  def get_children(project_id, parent_id) do
    TaskItem
    |> where([t], t.project_id == ^project_id and t.parent_id == ^parent_id)
    |> order_by([t], asc: t.sort_order)
    |> Repo.all()
  end

  @doc "Builds ancestor chain from parent_id up to root, for breadcrumb navigation."
  def build_parent_chain(_project_id, nil), do: []

  def build_parent_chain(project_id, parent_id) do
    do_build_parent_chain(project_id, parent_id, [], 0)
  end

  defp do_build_parent_chain(_project_id, nil, acc, _depth), do: Enum.reverse(acc)

  defp do_build_parent_chain(_project_id, _parent_id, acc, depth) when depth > 20,
    do: Enum.reverse(acc)

  defp do_build_parent_chain(project_id, parent_id, acc, depth) do
    case get_item(project_id, parent_id) do
      nil -> Enum.reverse(acc)
      parent -> do_build_parent_chain(project_id, parent.parent_id, [parent | acc], depth + 1)
    end
  end

  # ===========================================================================
  # TAG GROUP REORDER — update tag_priorities for tasks within a tag group
  # ===========================================================================

  @doc """
  Batch update tag_priorities for multiple tasks within a tag group.
  Sets each task's rank (0-based index) for the given tag_path.
  """
  def reorder_tag_group(_project_id, _tag_path, []), do: {:ok, 0}

  def reorder_tag_group(project_id, tag_path, ordered_task_ids) when is_list(ordered_task_ids) do
    # SECURITY: Use parameterized VALUES to prevent SQL injection
    {placeholders, params} =
      ordered_task_ids
      |> Enum.with_index()
      |> Enum.reduce({[], []}, fn {id, rank}, {ph_acc, param_acc} ->
        # Build placeholders: ($3, $4), ($5, $6), ($7, $8), ...
        # $1 = project_id, $2 = [tag_path]
        base_idx = length(param_acc) + 3
        placeholder = "($#{base_idx}, $#{base_idx + 1})"

        {[placeholder | ph_acc], [id, rank | param_acc]}
      end)

    values_clause = placeholders |> Enum.reverse() |> Enum.join(", ")
    all_params = [project_id, [tag_path] | Enum.reverse(params)]

    Repo.query(
      """
      UPDATE task_items
      SET tag_priorities = jsonb_set(
            COALESCE(tag_priorities, '{}')::jsonb,
            $2::text[],
            to_jsonb(v.rank::integer)
          ),
          updated_at = NOW()
      FROM (VALUES #{values_clause}) AS v(id, rank)
      WHERE task_items.id = v.id AND task_items.project_id = $1
      """,
      all_params
    )
  end

  # ===========================================================================
  # TAG WEIGHTS — per-project tag importance
  # ===========================================================================

  @doc "List all tag weights for a project."
  def list_tag_weights(project_id) do
    TagWeight
    |> where([tw], tw.project_id == ^project_id)
    |> order_by([tw], asc: tw.tag_path)
    |> Repo.all()
  end

  @doc "Upsert a single tag weight."
  def upsert_tag_weight(project_id, tag_path, weight) do
    id = "tw_#{project_id}_#{tag_path}"
    attrs = %{id: id, project_id: project_id, tag_path: tag_path, weight: weight}

    case Repo.get_by(TagWeight, project_id: project_id, tag_path: tag_path) do
      nil ->
        %TagWeight{} |> TagWeight.changeset(attrs) |> Repo.insert()

      existing ->
        existing |> TagWeight.changeset(%{weight: weight}) |> Repo.update()
    end
  end

  @doc "Batch upsert tag weights (단일 insert_all 쿼리, N+1 제거)."
  def batch_upsert_tag_weights(_project_id, weights_map) when map_size(weights_map) == 0,
    do: {:ok, 0}

  def batch_upsert_tag_weights(project_id, weights_map) when is_map(weights_map) do
    now = NaiveDateTime.utc_now() |> NaiveDateTime.truncate(:second)

    entries =
      Enum.map(weights_map, fn {tag_path, weight} ->
        %{
          id: "tw_#{project_id}_#{tag_path}",
          project_id: project_id,
          tag_path: tag_path,
          weight: weight,
          inserted_at: now,
          updated_at: now
        }
      end)

    {count, _} =
      Repo.insert_all(
        TagWeight,
        entries,
        on_conflict: {:replace, [:weight, :updated_at]},
        conflict_target: [:project_id, :tag_path]
      )

    {:ok, count}
  end

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  defp normalize_parent_id(nil), do: nil
  defp normalize_parent_id("null"), do: nil
  defp normalize_parent_id(""), do: nil
  defp normalize_parent_id(id), do: id
end
