defmodule GanttPhoenix.Repo.Migrations.MigrateJsonbToTaskItems do
  use Ecto.Migration

  def up do
    execute """
    INSERT INTO task_items (id, project_id, name, is_group, parent_id, sort_order, color,
                            is_collapsed, start_date, end_date, description,
                            pin_to_today, pin_to_top, inserted_at, updated_at)
    SELECT
      elem->>'id',
      pd.project_id,
      COALESCE(elem->>'name', ''),
      COALESCE((elem->>'isGroup')::boolean, false),
      NULLIF(elem->>'parentId', 'null'),
      (row_number() OVER (PARTITION BY pd.project_id ORDER BY ordinality))::integer - 1,
      COALESCE(elem->>'color', '#4CAF50'),
      COALESCE((elem->>'isCollapsed')::boolean, false),
      NULLIF(elem->>'start', ''),
      NULLIF(elem->>'end', ''),
      COALESCE(elem->>'description', ''),
      COALESCE((elem->>'pinToToday')::boolean, false),
      COALESCE((elem->>'pinToTop')::boolean, false),
      NOW(), NOW()
    FROM project_data pd,
         jsonb_array_elements(pd.items) WITH ORDINALITY AS t(elem, ordinality)
    WHERE pd.items IS NOT NULL AND jsonb_array_length(pd.items) > 0
    ON CONFLICT (id) DO NOTHING
    """
  end

  def down do
    execute "DELETE FROM task_items"
  end
end
