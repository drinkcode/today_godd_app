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
  """
  def generate_key(project_id) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_key = @prefix <> raw_secret
    key_hash = hash_key(raw_key)
    key_prefix = String.slice(raw_key, 0, 8)

    attrs = %{
      project_id: project_id,
      key_hash: key_hash,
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
  """
  def verify_key(raw_key) do
    key_hash = hash_key(raw_key)

    case Repo.one(from ak in ApiKey, where: ak.key_hash == ^key_hash and is_nil(ak.revoked_at)) do
      nil ->
        {:error, :invalid}

      api_key ->
        Task.start(fn ->
          api_key |> ApiKey.touch_last_used_changeset() |> Repo.update()
        end)

        {:ok, api_key}
    end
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

  defp hash_key(raw_key) do
    :crypto.hash(:sha256, raw_key) |> Base.encode16(case: :lower)
  end
end
