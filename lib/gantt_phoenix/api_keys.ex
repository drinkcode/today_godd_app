defmodule GanttPhoenix.ApiKeys do
  @moduledoc """
  Context for managing project API keys.
  """

  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.ApiKeys.ApiKey

  @prefix "gnt_"

  @doc """
  Generate a new API key for a project.
  Returns {:ok, raw_key, api_key} or {:error, changeset}.
  The raw_key is only returned once and should be shown to the user immediately.
  Uses PBKDF2 (v2) hashing.
  """
  def generate_key(project_id) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_key = @prefix <> raw_secret
    {hash_pbkdf2, salt} = hash_key_v2(raw_key)
    key_prefix = String.slice(raw_key, 0, 8)

    attrs = %{
      project_id: project_id,
      key_hash_pbkdf2: hash_pbkdf2,
      key_salt: salt,
      hash_version: 2,
      key_prefix: key_prefix,
      permission: "read"
    }

    case %ApiKey{} |> ApiKey.changeset(attrs) |> Repo.insert() do
      {:ok, api_key} -> {:ok, raw_key, api_key}
      {:error, changeset} -> {:error, changeset}
    end
  end

  @doc """
  Verify an API key from a raw Bearer token.
  Returns {:ok, api_key} or {:error, :invalid}.
  Updates last_used_at asynchronously.
  Supports both v1 (SHA256) and v2 (PBKDF2) hashing.
  """
  def verify_key(raw_key) do
    # Try v2 (PBKDF2) first
    case find_key_by_v2(raw_key) do
      {:ok, api_key} ->
        update_last_used(api_key)
        {:ok, api_key}

      {:error, :not_found} ->
        # Fallback to v1 (SHA256) for legacy keys
        case find_key_by_v1(raw_key) do
          {:ok, api_key} ->
            update_last_used(api_key)
            {:ok, api_key}

          {:error, :not_found} ->
            {:error, :invalid}
        end
    end
  end

  defp find_key_by_v2(raw_key) do
    # Get all non-revoked v2 keys (since we need to check each with PBKDF2)
    keys = Repo.all(from ak in ApiKey, where: ak.hash_version == 2 and is_nil(ak.revoked_at))

    Enum.find_value(keys, {:error, :not_found}, fn api_key ->
      if verify_pbkdf2(raw_key, api_key.key_hash_pbkdf2, api_key.key_salt) do
        {:ok, api_key}
      else
        nil
      end
    end)
  end

  defp find_key_by_v1(raw_key) do
    key_hash = hash_key_v1(raw_key)

    case Repo.one(from ak in ApiKey, where: ak.key_hash == ^key_hash and ak.hash_version == 1 and is_nil(ak.revoked_at)) do
      nil -> {:error, :not_found}
      api_key -> {:ok, api_key}
    end
  end

  defp update_last_used(api_key) do
    Task.start(fn ->
      api_key |> ApiKey.touch_last_used_changeset() |> Repo.update()
    end)
  end

  @doc """
  Get the active (non-revoked) API key for a project.
  """
  def get_key_for_project(project_id) do
    Repo.one(from ak in ApiKey, where: ak.project_id == ^project_id and is_nil(ak.revoked_at))
  end

  @doc """
  Revoke (soft-delete) the API key for a project.
  """
  def revoke_key(project_id) do
    case get_key_for_project(project_id) do
      nil -> {:error, :not_found}
      api_key -> api_key |> ApiKey.revoke_changeset() |> Repo.update()
    end
  end

  @doc """
  Update the permission level of an existing key.
  """
  def update_permission(project_id, permission) do
    case get_key_for_project(project_id) do
      nil -> {:error, :not_found}
      api_key -> api_key |> ApiKey.update_permission_changeset(%{permission: permission}) |> Repo.update()
    end
  end

  @doc """
  Regenerate: revoke old key and create new one in a transaction.
  Returns {:ok, {raw_key, api_key}} or {:error, reason}.
  """
  def regenerate_key(project_id) do
    Repo.transaction(fn ->
      case get_key_for_project(project_id) do
        nil -> :ok
        old_key -> old_key |> ApiKey.revoke_changeset() |> Repo.update!()
      end

      case generate_key(project_id) do
        {:ok, raw_key, api_key} -> {raw_key, api_key}
        {:error, changeset} -> Repo.rollback(changeset)
      end
    end)
  end

  # Legacy SHA256 hashing (v1)
  defp hash_key_v1(raw_key) do
    :crypto.hash(:sha256, raw_key) |> Base.encode16(case: :lower)
  end

  # PBKDF2 hashing (v2)
  defp hash_key_v2(raw_key) do
    salt = :crypto.strong_rand_bytes(32)
    iterations = 100_000
    key_length = 64

    hash = :crypto.pbkdf2_hmac(:sha512, raw_key, salt, iterations, key_length)

    {hash, salt}
  end

  defp verify_pbkdf2(raw_key, stored_hash, salt) do
    iterations = 100_000
    key_length = 64

    computed_hash = :crypto.pbkdf2_hmac(:sha512, raw_key, salt, iterations, key_length)

    # Constant-time comparison
    Plug.Crypto.secure_compare(computed_hash, stored_hash)
  end
end
