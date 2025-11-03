defmodule GanttPhoenix.Repo.Migrations.CreateCanvasTables do
  use Ecto.Migration

  def change do
    # Canvas Notes table
    create_if_not_exists table(:canvas_notes, primary_key: false) do
      add :id, :string, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :task_id, :string
      add :title, :text
      add :content, :text
      add :color, :string
      add :bg_color, :string
      add :x, :float, null: false
      add :y, :float, null: false
      add :width, :float, null: false
      add :height, :float, null: false
      add :z_index, :integer, default: 0
      add :font_size, :float, default: 1.0
      add :scroll_offset, :float, default: 0.0
      add :is_markdown, :boolean, default: false
      add :tags, :map, default: %{}

      timestamps(type: :timestamptz, inserted_at: :created_at, updated_at: :updated_at)
    end

    create_if_not_exists index(:canvas_notes, [:project_id])
    create_if_not_exists index(:canvas_notes, [:project_id, :task_id])

    # Canvas Connections table
    create_if_not_exists table(:canvas_connections, primary_key: false) do
      add :id, :serial, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :source_id, :string, null: false
      add :target_id, :string, null: false
      add :type, :string, default: "relation"
      add :label, :text

      timestamps(type: :timestamptz, inserted_at: :created_at, updated_at: :updated_at)
    end

    create_if_not_exists index(:canvas_connections, [:project_id])
    create_if_not_exists index(:canvas_connections, [:project_id, :source_id])
    create_if_not_exists unique_index(:canvas_connections, [:project_id, :source_id, :target_id])

    # Canvas State table
    create_if_not_exists table(:canvas_state, primary_key: false) do
      add :id, :string, default: "default", primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false, primary_key: true
      add :zoom, :float, default: 1.0
      add :pan_x, :float, default: 0.0
      add :pan_y, :float, default: 0.0
      add :last_modified, :timestamptz, default: fragment("CURRENT_TIMESTAMP")
    end

    # Canvas Elements table
    create_if_not_exists table(:canvas_elements, primary_key: false) do
      add :id, :string, primary_key: true
      add :project_id, references(:projects, type: :string, on_delete: :delete_all), null: false
      add :type, :string, null: false
      add :x, :float, null: false
      add :y, :float, null: false
      add :width, :float
      add :height, :float
      add :radius, :float
      add :text, :text
      add :font_size, :integer, default: 14
      add :font_weight, :string, default: "normal"
      add :font_style, :string, default: "normal"
      add :text_decoration, :string, default: "none"
      add :fill, :string, default: "#000000"
      add :stroke, :string
      add :stroke_width, :integer, default: 2
      add :z_index, :integer, default: 0

      timestamps(type: :timestamptz, inserted_at: :created_at, updated_at: :updated_at)
    end

    create_if_not_exists index(:canvas_elements, [:project_id])
    create_if_not_exists index(:canvas_elements, [:project_id, :type])
  end
end
