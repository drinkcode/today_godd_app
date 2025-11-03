defmodule GanttPhoenix.Canvas.Note do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__]}
  @primary_key {:id, :string, autogenerate: false}
  @foreign_key_type :string
  schema "canvas_notes" do
    field :project_id, :string
    field :task_id, :string
    field :title, :string
    field :content, :string
    field :color, :string
    field :bg_color, :string
    field :x, :float
    field :y, :float
    field :width, :float
    field :height, :float
    field :z_index, :integer, default: 0
    field :font_size, :float, default: 1.0
    field :scroll_offset, :float, default: 0.0
    field :is_markdown, :boolean, default: false
    field :tags, :map, default: %{}

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(note, attrs) do
    note
    |> cast(attrs, [
      :id,
      :project_id,
      :task_id,
      :title,
      :content,
      :color,
      :bg_color,
      :x,
      :y,
      :width,
      :height,
      :z_index,
      :font_size,
      :scroll_offset,
      :is_markdown,
      :tags
    ])
    |> validate_required([:id, :project_id, :x, :y, :width, :height])
  end
end
