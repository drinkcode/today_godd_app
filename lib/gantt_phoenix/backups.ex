defmodule GanttPhoenix.Backups do
  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Backups.ProjectBackup

  @max_backups_per_project 10

  def create_backup(project_id, items) when is_list(items) do
    Repo.transaction(fn ->
      {:ok, backup} =
        %ProjectBackup{}
        |> ProjectBackup.changeset(%{
          project_id: project_id,
          items: items,
          task_count: length(items)
        })
        |> Repo.insert()

      cleanup_old_backups(project_id)
      backup
    end)
  end

  def list_backups(project_id) do
    ProjectBackup
    |> where([b], b.project_id == ^project_id)
    |> select([b], %{id: b.id, task_count: b.task_count, inserted_at: b.inserted_at})
    |> order_by([b], desc: b.inserted_at)
    |> Repo.all()
  end

  def get_backup(id), do: Repo.get(ProjectBackup, id)

  def delete_backup(id) do
    case Repo.get(ProjectBackup, id) do
      nil -> {:error, :not_found}
      backup -> Repo.delete(backup)
    end
  end

  defp cleanup_old_backups(project_id) do
    keep_ids =
      ProjectBackup
      |> where([b], b.project_id == ^project_id)
      |> order_by([b], desc: b.inserted_at)
      |> limit(@max_backups_per_project)
      |> select([b], b.id)
      |> Repo.all()

    ProjectBackup
    |> where([b], b.project_id == ^project_id and b.id not in ^keep_ids)
    |> Repo.delete_all()
  end
end
