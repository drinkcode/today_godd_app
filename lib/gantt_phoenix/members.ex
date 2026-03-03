defmodule GanttPhoenix.Members do
  @moduledoc """
  Context for managing project members with token-based authentication.
  No user accounts needed — each member gets a unique link.
  """

  import Ecto.Query
  alias GanttPhoenix.Repo
  alias GanttPhoenix.Members.Member

  @prefix "mbr_"

  @doc """
  Create a new member for a project.
  Returns {:ok, raw_token, member} — raw_token is shown only once.
  Uses PBKDF2 (v2) hashing.
  """
  def create_member(project_id, attrs) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_token = @prefix <> raw_secret
    {hash_pbkdf2, salt} = hash_token_v2(raw_token)
    token_prefix = String.slice(raw_token, 0, 12)

    member_attrs =
      attrs
      |> Map.put(:project_id, project_id)
      |> Map.put(:token_hash_pbkdf2, hash_pbkdf2)
      |> Map.put(:token_salt, salt)
      |> Map.put(:hash_version, 2)
      |> Map.put(:token_prefix, token_prefix)

    case %Member{} |> Member.changeset(member_attrs) |> Repo.insert() do
      {:ok, member} -> {:ok, raw_token, member}
      {:error, changeset} -> {:error, changeset}
    end
  end

  @doc """
  Verify a member token. Returns {:ok, member} or {:error, :invalid}.
  Updates last_accessed_at asynchronously.
  Supports both v1 (SHA256) and v2 (PBKDF2) hashing.
  Auto-migrates v1 tokens to v2 on successful verification.
  """
  def verify_token(raw_token) do
    # Try v2 (PBKDF2) first
    case find_member_by_v2(raw_token) do
      {:ok, member} ->
        update_last_accessed(member)
        {:ok, member}

      {:error, :not_found} ->
        # Fallback to v1 (SHA256) for legacy tokens
        case find_member_by_v1(raw_token) do
          {:ok, member} ->
            # Auto-migrate to v2
            migrate_member_to_v2(member, raw_token)
            update_last_accessed(member)
            {:ok, member}

          {:error, :not_found} ->
            {:error, :invalid}
        end
    end
  end

  defp find_member_by_v2(raw_token) do
    # Get all v2 members (need to check each with PBKDF2)
    members = Repo.all(from m in Member, where: m.hash_version == 2)

    Enum.find_value(members, {:error, :not_found}, fn member ->
      if verify_pbkdf2(raw_token, member.token_hash_pbkdf2, member.token_salt) do
        {:ok, member}
      else
        nil
      end
    end)
  end

  defp find_member_by_v1(raw_token) do
    token_hash = hash_token_v1(raw_token)

    case Repo.one(from m in Member, where: m.token_hash == ^token_hash and m.hash_version == 1) do
      nil -> {:error, :not_found}
      member -> {:ok, member}
    end
  end

  defp migrate_member_to_v2(member, raw_token) do
    {hash, salt} = hash_token_v2(raw_token)

    member
    |> Ecto.Changeset.change(%{
      token_hash_pbkdf2: hash,
      token_salt: salt,
      hash_version: 2
    })
    |> Repo.update()
  end

  defp update_last_accessed(member) do
    Task.start(fn ->
      member |> Member.touch_last_accessed_changeset() |> Repo.update()
    end)
  end

  @doc """
  List all members for a project (token info excluded by schema derive).
  """
  def list_members(project_id) do
    Repo.all(
      from m in Member,
        where: m.project_id == ^project_id,
        order_by: [asc: m.inserted_at]
    )
  end

  @doc """
  Get a single member by ID, scoped to project.
  """
  def get_member(project_id, member_id) do
    Repo.one(
      from m in Member,
        where: m.id == ^member_id and m.project_id == ^project_id
    )
  end

  @doc """
  Update member name, color, or role.
  """
  def update_member(member, attrs) do
    member |> Member.update_changeset(attrs) |> Repo.update()
  end

  @doc """
  Store member-wrapped DEK (encrypted with member's raw token via PBKDF2).
  """
  def update_member_dek(member, attrs) do
    member |> Member.dek_changeset(attrs) |> Repo.update()
  end

  @doc """
  Delete a member (invalidates their token link).
  """
  def delete_member(member) do
    Repo.delete(member)
  end

  @doc """
  Regenerate a member's token. Returns {:ok, raw_token, member}.
  Uses PBKDF2 (v2) hashing.
  """
  def regenerate_token(member) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_token = @prefix <> raw_secret
    {hash_pbkdf2, salt} = hash_token_v2(raw_token)
    token_prefix = String.slice(raw_token, 0, 12)

    case member
         |> Ecto.Changeset.change(%{
           token_hash_pbkdf2: hash_pbkdf2,
           token_salt: salt,
           hash_version: 2,
           token_prefix: token_prefix
         })
         |> Repo.update() do
      {:ok, updated_member} -> {:ok, raw_token, updated_member}
      {:error, changeset} -> {:error, changeset}
    end
  end

  # Legacy SHA256 hashing (v1)
  defp hash_token_v1(raw_token) do
    :crypto.hash(:sha256, raw_token) |> Base.encode16(case: :lower)
  end

  # PBKDF2 hashing (v2)
  defp hash_token_v2(raw_token) do
    salt = :crypto.strong_rand_bytes(32)
    iterations = 100_000
    key_length = 64

    hash = :crypto.pbkdf2_hmac(:sha512, raw_token, salt, iterations, key_length)

    {hash, salt}
  end

  defp verify_pbkdf2(raw_token, stored_hash, salt) do
    iterations = 100_000
    key_length = 64

    computed_hash = :crypto.pbkdf2_hmac(:sha512, raw_token, salt, iterations, key_length)

    # Constant-time comparison
    Plug.Crypto.secure_compare(computed_hash, stored_hash)
  end
end
