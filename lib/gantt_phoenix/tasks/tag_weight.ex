defmodule GanttPhoenix.Tasks.TagWeight do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :string, autogenerate: false}
  schema "tag_weights" do
    field :project_id, :string
    field :tag_path, :string
    field :weight, :integer, default: 1

    timestamps()
  end

  @required_fields [:id, :project_id, :tag_path]
  @optional_fields [:weight]

  def changeset(tag_weight, attrs) do
    tag_weight
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_number(:weight, greater_than_or_equal_to: 0, less_than_or_equal_to: 100)
    |> unique_constraint([:project_id, :tag_path])
  end
end
