defmodule GanttPhoenix.ApiKeys.ApiKey do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :string

  schema "api_keys" do
    field :key_hash, :string
    field :key_prefix, :string
    field :permission, :string, default: "read"
    field :last_used_at, :utc_datetime
    field :revoked_at, :utc_datetime

    # PBKDF2 hashing fields
    field :key_hash_pbkdf2, :binary
    field :key_salt, :binary
    field :hash_version, :integer, default: 2

    belongs_to :project, GanttPhoenix.Projects.Project

    timestamps(type: :utc_datetime)
  end

  def changeset(api_key, attrs) do
    api_key
    |> cast(attrs, [:project_id, :key_hash, :key_prefix, :permission, :key_hash_pbkdf2, :key_salt, :hash_version])
    |> validate_required([:project_id, :key_prefix, :permission])
    |> validate_inclusion(:permission, ["read", "read_write"])
    |> unique_constraint(:project_id, name: :api_keys_project_id_active_index)
  end

  def update_permission_changeset(api_key, attrs) do
    api_key
    |> cast(attrs, [:permission])
    |> validate_required([:permission])
    |> validate_inclusion(:permission, ["read", "read_write"])
  end

  def revoke_changeset(api_key) do
    api_key
    |> change(%{revoked_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  end

  def touch_last_used_changeset(api_key) do
    api_key
    |> change(%{last_used_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  end
end
