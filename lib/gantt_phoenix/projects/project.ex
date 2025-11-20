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
    field :is_premium, :boolean, default: false
    field :require_password_for_access, :boolean, default: false
    field :thumbnail_url, :string

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(project, attrs) do
    project
    |> cast(attrs, [:id, :name, :description, :password_hash, :is_public, :is_premium, :require_password_for_access])
    |> validate_required([:name])
    |> unique_constraint(:id, name: :projects_pkey)
  end

  def registration_changeset(project, attrs) do
    project
    |> changeset(attrs)
    |> cast(attrs, [:password])
    |> validate_premium_features()
    |> validate_length(:password, min: 1, max: 72)
    |> put_password_hash()
  end

  @doc """
  Changeset for updating project information (name, description, is_public, require_password_for_access).
  Does not allow updating password or id.
  """
  def update_info_changeset(project, attrs) do
    project
    |> cast(attrs, [:name, :description, :is_public, :require_password_for_access])
    |> validate_required([:name])
  end

  defp validate_premium_features(changeset) do
    is_premium = get_field(changeset, :is_premium) || false
    is_public = get_field(changeset, :is_public) || false
    require_password_for_access = get_field(changeset, :require_password_for_access) || false
    password = get_change(changeset, :password)

    cond do
      # 모든 프로젝트는 비밀번호 필수
      password == nil || password == "" ->
        add_error(changeset, :password, "비밀번호는 필수입니다.")

      # 무료 프로젝트: 공개 + 외부인 비밀번호 불필요만 가능
      !is_premium && (!is_public || require_password_for_access) ->
        add_error(changeset, :is_premium, "이 기능은 Premium 전용입니다. (비공개 프로젝트 또는 외부인 비밀번호 보호)")

      true ->
        changeset
    end
  end

  defp put_password_hash(%Ecto.Changeset{valid?: true, changes: %{password: password}} = changeset) do
    put_change(changeset, :password_hash, Pbkdf2.hash_pwd_salt(password))
  end

  defp put_password_hash(changeset), do: changeset
end
