defmodule GanttPhoenix.Tasks.TaskItem do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :string, autogenerate: false}
  schema "task_items" do
    field :project_id, :string
    field :name, :string, default: ""
    field :is_group, :boolean, default: false
    field :parent_id, :string
    field :sort_order, :integer, default: 0
    field :color, :string, default: "#C7C7C7"
    field :is_collapsed, :boolean, default: false
    field :start_date, :string
    field :end_date, :string
    field :description, :string, default: ""
    field :pin_to_today, :boolean, default: false
    field :pin_to_top, :boolean, default: false
    field :tags, {:array, :string}, default: []
    field :tag_priorities, :map, default: %{}
    field :assignee_member_id, :integer

    # E2E encrypted fields
    field :encrypted_name, :binary
    field :encrypted_description, :binary
    field :encrypted_tags, :binary
    field :encrypted_tag_priorities, :binary

    timestamps()
  end

  @required_fields [:id, :project_id, :name]
  @optional_fields [
    :is_group,
    :parent_id,
    :sort_order,
    :color,
    :is_collapsed,
    :start_date,
    :end_date,
    :description,
    :pin_to_today,
    :pin_to_top,
    :tags,
    :tag_priorities,
    :assignee_member_id,
    :encrypted_name,
    :encrypted_description,
    :encrypted_tags,
    :encrypted_tag_priorities
  ]

  def changeset(task_item, attrs) do
    task_item
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_length(:name, max: 500)
    |> validate_length(:description, max: 50_000)
    |> validate_length(:id, max: 255)
    |> validate_length(:project_id, max: 255)
    |> validate_length(:parent_id, max: 255)
    |> validate_date_format(:start_date)
    |> validate_date_format(:end_date)
    |> validate_hex_color(:color)
  end

  defp validate_date_format(changeset, field) do
    validate_change(changeset, field, fn _, value ->
      if is_nil(value) or Regex.match?(~r/^\d{4}-\d{2}-\d{2}$/, value) do
        []
      else
        [{field, "must be in YYYY-MM-DD format"}]
      end
    end)
  end

  defp validate_hex_color(changeset, field) do
    validate_change(changeset, field, fn _, value ->
      if is_nil(value) or Regex.match?(~r/^#[0-9A-Fa-f]{6}$/, value) do
        []
      else
        [{field, "must be a valid hex color"}]
      end
    end)
  end

  def update_changeset(task_item, attrs) do
    task_item
    |> cast(attrs, @optional_fields ++ [:name])
  end
end
