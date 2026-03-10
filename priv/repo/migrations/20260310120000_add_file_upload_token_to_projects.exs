defmodule GanttPhoenix.Repo.Migrations.AddFileUploadTokenToProjects do
  use Ecto.Migration

  def change do
    alter table(:projects) do
      add :file_upload_token, :string
      add :file_upload_token_id, :string
    end
  end
end
