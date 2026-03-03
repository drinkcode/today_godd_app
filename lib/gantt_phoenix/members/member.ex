defmodule GanttPhoenix.Members.Member do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, only: [:id, :project_id, :name, :color, :role, :token_prefix, :last_accessed_at, :inserted_at]}

  schema "project_members" do
    field :name, :string
    field :color, :string, default: "#4A90D9"
    field :role, :string, default: "editor"
    field :token_hash, :string
    field :token_prefix, :string
    field :last_accessed_at, :utc_datetime
    field :member_encrypted_dek, :binary
    field :member_dek_iv, :binary
    field :member_kek_salt, :binary

    # PBKDF2 hashing fields
    field :token_hash_pbkdf2, :binary
    field :token_salt, :binary
    field :hash_version, :integer, default: 2

    belongs_to :project, GanttPhoenix.Projects.Project, type: :string

    timestamps(type: :utc_datetime)
  end

  def changeset(member, attrs) do
    member
    |> cast(attrs, [:project_id, :name, :color, :role, :token_hash, :token_prefix, :token_hash_pbkdf2, :token_salt, :hash_version])
    |> validate_required([:project_id, :name, :token_prefix])
    |> validate_inclusion(:role, ["owner", "editor", "viewer"])
    |> unique_constraint(:token_hash)
  end

  def update_changeset(member, attrs) do
    member
    |> cast(attrs, [:name, :color, :role])
    |> validate_required([:name])
    |> validate_inclusion(:role, ["owner", "editor", "viewer"])
  end

  def dek_changeset(member, attrs) do
    member
    |> cast(attrs, [:member_encrypted_dek, :member_dek_iv, :member_kek_salt])
    |> validate_required([:member_encrypted_dek, :member_dek_iv, :member_kek_salt])
  end

  def touch_last_accessed_changeset(member) do
    member
    |> change(%{last_accessed_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  end
end
