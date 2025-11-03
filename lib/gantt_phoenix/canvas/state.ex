defmodule GanttPhoenix.Canvas.State do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__]}
  @primary_key false
  schema "canvas_state" do
    field :id, :string, primary_key: true, default: "default"
    field :project_id, :string, primary_key: true
    field :zoom, :float, default: 1.0
    field :pan_x, :float, default: 0.0
    field :pan_y, :float, default: 0.0
    field :last_modified, :utc_datetime
  end

  @doc false
  def changeset(state, attrs) do
    state
    |> cast(attrs, [:id, :project_id, :zoom, :pan_x, :pan_y])
    |> validate_required([:project_id])
    |> put_change(:last_modified, DateTime.utc_now())
  end
end
