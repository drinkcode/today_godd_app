defmodule GanttPhoenix.Repo.Migrations.MigrateBackupData do
  use Ecto.Migration

  def up do
    # 1. 기존 _backup 프로젝트 데이터를 project_backups 테이블로 이전
    execute """
    INSERT INTO project_backups (project_id, items, task_count, inserted_at)
    SELECT
      regexp_replace(p.id, '_\\d{6}_\\d{6}_backup$', '') AS project_id,
      (SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', ti.id, 'name', ti.name, 'isGroup', ti.is_group,
          'parentId', ti.parent_id, 'color', ti.color, 'isCollapsed', ti.is_collapsed,
          'start', ti.start_date, 'end', ti.end_date, 'description', ti.description,
          'pinToToday', ti.pin_to_today, 'pinToTop', ti.pin_to_top
        ) ORDER BY ti.sort_order
      ), '[]'::jsonb) FROM task_items ti WHERE ti.project_id = p.id),
      (SELECT count(*) FROM task_items ti WHERE ti.project_id = p.id),
      p.created_at
    FROM projects p
    WHERE p.id LIKE '%_backup'
      AND regexp_replace(p.id, '_\\d{6}_\\d{6}_backup$', '')
          IN (SELECT id FROM projects WHERE id NOT LIKE '%_backup')
    """

    # 2. 이전 완료 후 백업 task_items 정리
    execute """
    DELETE FROM task_items
    WHERE project_id IN (SELECT id FROM projects WHERE id LIKE '%_backup')
    """

    # 3. 백업 프로젝트 레코드 정리
    execute """
    DELETE FROM projects WHERE id LIKE '%_backup'
    """
  end

  def down do
    # 롤백 시 project_backups 데이터 삭제 (원본 복구는 불가)
    execute "DELETE FROM project_backups"
  end
end
