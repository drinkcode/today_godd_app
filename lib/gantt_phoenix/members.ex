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
  """
  def create_member(project_id, attrs) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_token = @prefix <> raw_secret
    token_hash = hash_token(raw_token)
    token_prefix = String.slice(raw_token, 0, 12)

    member_attrs =
      attrs
      |> Map.put(:project_id, project_id)
      |> Map.put(:token_hash, token_hash)
      |> Map.put(:token_prefix, token_prefix)

    case %Member{} |> Member.changeset(member_attrs) |> Repo.insert() do
      {:ok, member} -> {:ok, raw_token, member}
      {:error, changeset} -> {:error, changeset}
    end
  end

  @doc """
  Verify a member token. Returns {:ok, member} or {:error, :invalid}.
  Updates last_accessed_at asynchronously.
  """
  def verify_token(raw_token) do
    token_hash = hash_token(raw_token)

    case Repo.one(from m in Member, where: m.token_hash == ^token_hash) do
      nil ->
        {:error, :invalid}

      member ->
        Task.start(fn ->
          member |> Member.touch_last_accessed_changeset() |> Repo.update()
        end)

        {:ok, member}
    end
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
  """
  def regenerate_token(member) do
    raw_secret = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)
    raw_token = @prefix <> raw_secret
    token_hash = hash_token(raw_token)
    token_prefix = String.slice(raw_token, 0, 12)

    case member
         |> Ecto.Changeset.change(%{token_hash: token_hash, token_prefix: token_prefix})
         |> Repo.update() do
      {:ok, updated_member} -> {:ok, raw_token, updated_member}
      {:error, changeset} -> {:error, changeset}
    end
  end

  defp hash_token(raw_token) do
    :crypto.hash(:sha256, raw_token) |> Base.encode16(case: :lower)
  end
end
