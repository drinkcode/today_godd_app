defmodule GanttPhoenix.Canvas.Connection do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__]}
  @primary_key {:id, :id, autogenerate: true}
  @foreign_key_type :string
  schema "canvas_connections" do
    field :project_id, :string
    field :source_id, :string
    field :target_id, :string
    field :type, :string, default: "relation"
    field :label, :string

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(connection, attrs) do
    connection
    |> cast(attrs, [:project_id, :source_id, :target_id, :type, :label])
    |> validate_required([:project_id, :source_id, :target_id])
    |> unique_constraint([:project_id, :source_id, :target_id])
  end
end
