defmodule GanttPhoenix.Repo.Migrations.AddThumbnailUrlToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :thumbnail_url, :string
      remove :thumbnail_data
      remove :thumbnail_updated_at
    end
  end
end
