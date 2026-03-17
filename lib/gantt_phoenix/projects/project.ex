defmodule GanttPhoenix.Projects.Project do
  use Ecto.Schema
  import Ecto.Changeset

  @derive {Jason.Encoder, except: [:__meta__, :password_hash, :encrypted_dek, :dek_iv,
    :kek_salt, :recovery_encrypted_dek, :recovery_dek_iv, :recovery_key_hash,
    :encrypted_tag_weights, :encrypted_context_recall_data,
    :file_upload_token, :file_upload_token_id]}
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
    field :require_password_every_access, :boolean, default: false
    field :premium_plan, :string
    field :premium_until, :utc_datetime
    field :thumbnail_url, :string

    # E2E encryption metadata
    field :e2e_enabled, :boolean, default: false
    field :encrypted_dek, :binary
    field :dek_iv, :binary
    field :kek_salt, :binary
    field :kek_iterations, :integer, default: 100_000
    field :recovery_encrypted_dek, :binary
    field :recovery_dek_iv, :binary
    field :recovery_key_hash, :string
    field :encryption_version, :integer, default: 1
    field :encrypted_tag_weights, :binary

    # File upload token (external service)
    field :file_upload_token, :string
    field :file_upload_token_id, :string

    # Context Recall data
    field :context_recall_data, :map, default: %{}
    field :encrypted_context_recall_data, :binary

    timestamps(type: :utc_datetime, inserted_at: :created_at, updated_at: :updated_at)
  end

  @doc false
  def changeset(project, attrs) do
    project
    |> cast(attrs, [:id, :name, :description, :password_hash, :is_public, :is_premium, :require_password_for_access, :require_password_every_access, :premium_plan, :premium_until])
    |> validate_required([:name])
    |> unique_constraint(:id, name: :projects_pkey)
  end

  def registration_changeset(project, attrs) do
    project
    |> changeset(attrs)
    |> cast(attrs, [:password])
    |> validate_premium_features()
    |> then(fn cs ->
      if get_change(cs, :password),
        do: validate_length(cs, :password, min: 1, max: 72),
        else: cs
    end)
    |> put_password_hash()
  end

  @doc """
  Changeset for updating project information (name, description, is_public, require_password_for_access).
  Does not allow updating password or id.
  """
  def update_info_changeset(project, attrs) do
    project
    |> cast(attrs, [:name, :description, :is_public, :require_password_for_access, :require_password_every_access])
    |> validate_required([:name])
    |> auto_set_premium()
  end

  defp auto_set_premium(changeset) do
    cond do
      get_field(changeset, :premium_plan) in ["pro", "lifetime", "three_month"] -> changeset
      get_field(changeset, :is_premium) -> changeset
      true ->
        is_public = get_field(changeset, :is_public) || false
        require_password = get_field(changeset, :require_password_for_access) || false
        put_change(changeset, :is_premium, !is_public || require_password)
    end
  end

  @e2e_fields [:e2e_enabled, :encrypted_dek, :dek_iv, :kek_salt, :kek_iterations,
                :recovery_encrypted_dek, :recovery_dek_iv, :recovery_key_hash, :encryption_version]

  def enable_e2e_changeset(project, attrs) do
    project
    |> cast(attrs, @e2e_fields)
    |> validate_required([:encrypted_dek, :dek_iv, :kek_salt])
    |> validate_e2e_eligibility()
    |> put_change(:e2e_enabled, true)
  end

  def update_encryption_keys_changeset(project, attrs) do
    project
    |> cast(attrs, [:encrypted_dek, :dek_iv, :kek_salt, :kek_iterations,
                     :recovery_encrypted_dek, :recovery_dek_iv, :recovery_key_hash])
    |> validate_required([:encrypted_dek, :dek_iv, :kek_salt])
  end

  def disable_e2e_changeset(project) do
    project
    |> change(%{
      e2e_enabled: false,
      encrypted_dek: nil,
      dek_iv: nil,
      kek_salt: nil,
      recovery_encrypted_dek: nil,
      recovery_dek_iv: nil,
      recovery_key_hash: nil
    })
  end

  defp validate_e2e_eligibility(changeset) do
    is_premium = get_field(changeset, :is_premium) || false
    is_public = get_field(changeset, :is_public) || false
    require_password = get_field(changeset, :require_password_for_access) || false

    if is_premium && (require_password || !is_public) do
      changeset
    else
      add_error(changeset, :e2e_enabled, "E2E 암호화는 프리미엄 비공개 프로젝트 또는 비밀번호 필수 프로젝트에서만 사용 가능합니다.")
    end
  end

  defp validate_premium_features(changeset) do
    is_premium = get_field(changeset, :is_premium) || false
    is_public = get_field(changeset, :is_public) || false
    require_password_for_access = get_field(changeset, :require_password_for_access) || false
    password = get_change(changeset, :password)

    cond do
      # 비밀번호가 빈 문자열이면 에러 (nil은 허용 — 퀵스타트 프로젝트)
      password == "" ->
        add_error(changeset, :password, "비밀번호는 빈 문자열일 수 없습니다.")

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
