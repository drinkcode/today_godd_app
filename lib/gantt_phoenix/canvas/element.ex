defmodule GanttPhoenix.Canvas.Element do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__]}
  @primary_key {:id, :string, autogenerate: false}
  @foreign_key_type :string
  schema "canvas_elements" do
    field :project_id, :string
    field :type, :string
    field :x, :float
    field :y, :float
    field :width, :float
    field :height, :float
    field :radius, :float
    field :text, :string
    field :font_size, :integer, default: 14
    field :font_weight, :string, default: "normal"
    field :font_style, :string, default: "normal"
    field :text_decoration, :string, default: "none"
    field :fill, :string, default: "#000000"
    field :stroke, :string
    field :stroke_width, :integer, default: 2
    field :z_index, :integer, default: 0

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(element, attrs) do
    element
    |> cast(attrs, [
      :id,
      :project_id,
      :type,
      :x,
      :y,
      :width,
      :height,
      :radius,
      :text,
      :font_size,
      :font_weight,
      :font_style,
      :text_decoration,
      :fill,
      :stroke,
      :stroke_width,
      :z_index
    ])
    |> validate_required([:id, :project_id, :type, :x, :y])
    |> validate_inclusion(:type, ["text", "rect", "circle", "line"])
  end
end
