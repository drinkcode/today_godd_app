defmodule GanttPhoenix.Projects.Project do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__, :password_hash]}
  @primary_key {:id, :string, autogenerate: false}
  @foreign_key_type :string
  schema "projects" do
    field :name, :string
    field :description, :string
    field :password, :string, virtual: true
    field :password_hash, :string
    field :is_public, :boolean, default: false

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(project, attrs) do
    project
    |> cast(attrs, [:id, :name, :description, :password_hash, :is_public])
    |> validate_required([:name])
    |> unique_constraint(:id, name: :projects_pkey)
  end

  def registration_changeset(project, attrs) do
    project
    |> changeset(attrs)
    |> cast(attrs, [:password])
    |> validate_length(:password, min: 1, max: 72)
    |> put_password_hash()
  end

  @doc """
  Changeset for updating project information (name, description, is_public).
  Does not allow updating password or id.
  """
  def update_info_changeset(project, attrs) do
    project
    |> cast(attrs, [:name, :description, :is_public])
    |> validate_required([:name])
  end

  defp put_password_hash(%Ecto.Changeset{valid?: true, changes: %{password: password}} = changeset) do
    put_change(changeset, :password_hash, Pbkdf2.hash_pwd_salt(password))
  end

  defp put_password_hash(changeset), do: changeset
end
