defmodule GanttPhoenix.Projects.ProjectData do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:project_id, :string, autogenerate: false}
  schema "project_data" do
    field :items, {:array, :map}, default: []
    belongs_to :project, GanttPhoenix.Projects.Project, define_field: false, foreign_key: :project_id, references: :id, type: :string
    timestamps()
  end

  @doc false
  def changeset(project_data, attrs) do
    project_data
    |> cast(attrs, [:project_id, :items])
    |> validate_required([:project_id, :items])
  end
end
