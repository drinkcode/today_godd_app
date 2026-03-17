defmodule GanttPhoenix.Projects do
  @moduledoc """
  The Projects context.
  """

  import Ecto.Query, warn: false
  alias GanttPhoenix.Repo

  alias GanttPhoenix.Projects.Project
  alias GanttPhoenix.FileUploadService

  @doc """
  Returns the list of public projects (or projects where is_public is not false).

  ## Examples

      iex> list_projects()
      [%Project{}, ...]

  """
  def list_projects do
    Repo.all(
      from p in Project,
      where: p.is_public != false or is_nil(p.is_public),
      order_by: [desc: p.created_at],
      select: %{
        id: p.id,
        name: p.name,
        description: p.description,
        is_public: p.is_public,
        require_password_for_access: p.require_password_for_access,
        is_premium: p.is_premium,
        e2e_enabled: p.e2e_enabled,
        created_at: p.created_at,
        thumbnail_url: p.thumbnail_url
      }
    )
  end

  @doc """
  Returns projects matching the given IDs (for "my projects" feature).
  """
  def list_projects_by_ids([]), do: []
  def list_projects_by_ids(ids) do
    Repo.all(
      from p in Project,
      where: p.id in ^ids,
      order_by: [desc: p.updated_at],
      select: %{
        id: p.id,
        name: p.name,
        description: p.description,
        is_public: p.is_public,
        require_password_for_access: p.require_password_for_access,
        is_premium: p.is_premium,
        premium_plan: p.premium_plan,
        e2e_enabled: p.e2e_enabled,
        created_at: p.created_at,
        thumbnail_url: p.thumbnail_url
      }
    )
  end

  @doc """
  Gets a single project.

  Raises `Ecto.NoResultsError` if the Project does not exist.

  ## Examples

      iex> get_project!(123)
      %Project{}

      iex> get_project!(456)
      ** (Ecto.NoResultsError)

  """
  def get_project!(id) do
    case GanttPhoenix.Cache.get_project(id) do
      {:ok, project} ->
        project

      :miss ->
        project = Repo.get!(Project, id)
        GanttPhoenix.Cache.put_project(project)
        project
    end
  end

  @doc """
  Creates a project.

  ## Examples

      iex> create_project(%{field: value})
      {:ok, %Project{}}

      iex> create_project(%{field: bad_value})
      {:error, %Ecto.Changeset{}}

  """
  def create_project(attrs \\ %{}) do
    %Project{}
    |> Project.registration_changeset(attrs)
    |> Repo.insert()
  end

  @doc """
  Updates a project.

  ## Examples

      iex> update_project(project, %{field: new_value})
      {:ok, %Project{}}

      iex> update_project(project, %{field: bad_value})
      {:error, %Ecto.Changeset{}}

  """
  def update_project(%Project{} = project, attrs) do
    project
    |> Project.changeset(attrs)
    |> Repo.update()
  end

  @doc """
  Updates project information (name, description, is_public only).
  """
  def update_project_info(id, attrs) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      project ->
        result =
          project
          |> Project.update_info_changeset(attrs)
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(id)
          _ -> :ok
        end

        result
    end
  end

  @doc """
  Deletes a project.

  ## Examples

      iex> delete_project(project)
      {:ok, %Project{}}

      iex> delete_project(project)
      {:error, %Ecto.Changeset{}}

  """
  def delete_project(%Project{} = project) do
    result = Repo.delete(project)

    case result do
      {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project.id)
      _ -> :ok
    end

    result
  end

  def count_items_for_project(project_id) do
    alias GanttPhoenix.Tasks.TaskItem
    Repo.aggregate(from(t in TaskItem, where: t.project_id == ^project_id), :count, :id)
  end

  @doc """
  Returns an `%Ecto.Changeset{}` for tracking project changes.

  ## Examples

      iex> change_project(project)
      %Ecto.Changeset{data: %Project{}}

  """
  def change_project(%Project{} = project, attrs \\ %{}) do
    Project.changeset(project, attrs)
  end

  @doc """
  Gets project info (minimal data without password hash).
  """
  def get_project_info!(id) do
    Repo.one!(
      from p in Project,
      where: p.id == ^id,
      select: %{id: p.id, name: p.name, is_public: p.is_public, require_password_for_access: p.require_password_for_access, require_password_every_access: p.require_password_every_access, is_premium: p.is_premium, e2e_enabled: p.e2e_enabled}
    )
  end

  @doc """
  Authenticates a project with password.
  """
  def authenticate_project(id, password) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      %Project{password_hash: nil} = project ->
        {:ok, project}

      %Project{password_hash: hash} = project ->
        if Pbkdf2.verify_pass(password, hash) do
          {:ok, project}
        else
          {:error, :invalid_password}
        end
    end
  end

  @doc """
  Updates project password.
  Requires current password verification.
  """
  def update_project_password(id, current_password, new_password) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      %Project{password_hash: nil} ->
        {:error, :no_password_set}

      %Project{password_hash: hash} = project ->
        if Pbkdf2.verify_pass(current_password, hash) do
          result =
            project
            |> Project.registration_changeset(%{password: new_password})
            |> Repo.update()

          case result do
            {:ok, _} -> GanttPhoenix.Cache.invalidate_project(id)
            _ -> :ok
          end

          result
        else
          {:error, :invalid_password}
        end
    end
  end

  @doc """
  Sets the initial password for a passwordless (quickstart) project.
  Only works when password_hash is nil.
  """
  def set_initial_password(id, password) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      %Project{password_hash: nil} = project ->
        result =
          project
          |> Project.registration_changeset(%{password: password})
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(id)
          _ -> :ok
        end

        result

      %Project{} ->
        {:error, :password_already_set}
    end
  end

  # ===========================================================================
  # File Upload Token
  # ===========================================================================

  @doc "Store file upload token and token ID for a project."
  def set_file_upload_token(project_id, token, token_id) do
    case Repo.get(Project, project_id) do
      nil ->
        {:error, :not_found}

      project ->
        result =
          project
          |> Ecto.Changeset.change(%{file_upload_token: token, file_upload_token_id: token_id})
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project_id)
          _ -> :ok
        end

        result
    end
  end

  @doc "Ensure a project has a file upload token. Creates one lazily if missing."
  def ensure_file_upload_token(%Project{file_upload_token: token} = project) when not is_nil(token) do
    {:ok, token}
  end

  def ensure_file_upload_token(%Project{} = project) do
    quota = FileUploadService.default_quota(project.is_premium)

    case FileUploadService.create_token("project-#{project.id}", quota) do
      {:ok, %{token: token, id: token_id}} ->
        set_file_upload_token(project.id, token, token_id)
        {:ok, token}

      {:error, reason} ->
        require Logger
        Logger.warning("File upload token creation failed for project #{project.id}: #{inspect(reason)}")
        {:error, reason}
    end
  end

  # ===========================================================================
  # E2E Encryption
  # ===========================================================================

  @doc "Enable E2E encryption for a project."
  def enable_e2e(%Project{} = project, attrs) do
    result =
      project
      |> Project.enable_e2e_changeset(attrs)
      |> Repo.update()

    case result do
      {:ok, _} ->
        GanttPhoenix.Cache.invalidate_project(project.id)
        # E2E 활성화 시 기존 API 키 자동 무효화 (서버가 복호화 불가)
        GanttPhoenix.ApiKeys.revoke_key(project.id)
      _ ->
        :ok
    end

    result
  end

  @doc "Update encryption keys (e.g., after password change)."
  def update_encryption_keys(%Project{} = project, attrs) do
    result =
      project
      |> Project.update_encryption_keys_changeset(attrs)
      |> Repo.update()

    case result do
      {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project.id)
      _ -> :ok
    end

    result
  end

  @doc "Disable E2E encryption for a project."
  def disable_e2e(%Project{} = project) do
    result =
      project
      |> Project.disable_e2e_changeset()
      |> Repo.update()

    case result do
      {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project.id)
      _ -> :ok
    end

    result
  end

  @doc """
  Updates the thumbnail URL for a project.
  """
  def update_thumbnail(id, thumbnail_url) when is_binary(thumbnail_url) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      project ->
        result =
          project
          |> Ecto.Changeset.change(%{thumbnail_url: thumbnail_url})
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(id)
          _ -> :ok
        end

        result
    end
  end

  @doc "Update encrypted tag weights for E2E projects."
  def update_encrypted_tag_weights(%Project{} = project, encrypted_binary) do
    project
    |> Ecto.Changeset.change(%{encrypted_tag_weights: encrypted_binary})
    |> Repo.update()
  end

  # ===========================================================================
  # Context Recall
  # ===========================================================================

  @doc "Get context recall data for a project."
  def get_context_recall_data(project_id) do
    case Repo.get(Project, project_id) do
      nil -> {:error, :not_found}
      project -> {:ok, project}
    end
  end

  @doc "Update context recall data (non-E2E: JSONB map)."
  def update_context_recall_data(%Project{} = project, data) when is_map(data) do
    project
    |> Ecto.Changeset.change(%{context_recall_data: data})
    |> Repo.update()
  end

  @doc "Update encrypted context recall data (E2E: binary blob)."
  def update_encrypted_context_recall_data(%Project{} = project, encrypted_binary) do
    project
    |> Ecto.Changeset.change(%{encrypted_context_recall_data: encrypted_binary})
    |> Repo.update()
  end

  # ===========================================================================
  # Premium Management
  # ===========================================================================

  @doc "Activate premium with plan and optional expiration."
  def activate_premium(project_id, plan, premium_until \\ nil) do
    case Repo.get(Project, project_id) do
      nil ->
        {:error, :not_found}

      project ->
        result =
          project
          |> Project.changeset(%{is_premium: true, premium_plan: plan, premium_until: premium_until})
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project_id)
          _ -> :ok
        end

        result
    end
  end

  @doc "Deactivate premium (when subscription expires)."
  def deactivate_premium(project_id) do
    case Repo.get(Project, project_id) do
      nil ->
        {:error, :not_found}

      project ->
        result =
          project
          |> Project.changeset(%{is_premium: false, premium_plan: nil, premium_until: nil})
          |> Repo.update()

        case result do
          {:ok, _} -> GanttPhoenix.Cache.invalidate_project(project_id)
          _ -> :ok
        end

        result
    end
  end

  @doc "Deactivate projects whose Pro subscription has expired with no active subscription."
  def deactivate_expired_pro do
    now = DateTime.utc_now()

    from(p in Project,
      where:
        p.is_premium == true and
        p.premium_plan == "pro" and
        not is_nil(p.premium_until) and
        p.premium_until < ^now,
      left_join: s in GanttPhoenix.Subscriptions.Subscription,
        on: s.project_id == p.id and s.status == "active",
      where: is_nil(s.id)
    )
    |> Repo.all()
    |> Enum.each(fn project ->
      project
      |> Project.changeset(%{is_premium: false, premium_plan: nil, premium_until: nil})
      |> Repo.update()

      GanttPhoenix.Cache.invalidate_project(project.id)
    end)
  end

end
