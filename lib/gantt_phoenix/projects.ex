defmodule GanttPhoenix.Projects do
  @moduledoc """
  The Projects context.
  """

  import Ecto.Query, warn: false
  alias GanttPhoenix.Repo

  alias GanttPhoenix.Projects.Project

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
      select: %{id: p.id, name: p.name, description: p.description, is_public: p.is_public, created_at: p.created_at}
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
  def get_project!(id), do: Repo.get!(Project, id)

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
        project
        |> Project.update_info_changeset(attrs)
        |> Repo.update()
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
    Repo.delete(project)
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
      select: %{id: p.id, name: p.name, is_public: p.is_public}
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
          project
          |> Project.registration_changeset(%{password: new_password})
          |> Repo.update()
        else
          {:error, :invalid_password}
        end
    end
  end

  @doc """
  Adds password to a project that doesn't have one.
  """
  def add_project_password(id, password) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      %Project{password_hash: nil} = project ->
        project
        |> Project.registration_changeset(%{password: password})
        |> Repo.update()

      _project ->
        {:error, :password_already_set}
    end
  end

  @doc """
  Removes password from a project.
  Requires current password verification.
  """
  def remove_project_password(id, current_password) do
    case Repo.get(Project, id) do
      nil ->
        {:error, :not_found}

      %Project{password_hash: nil} ->
        {:error, :no_password_set}

      %Project{password_hash: hash} = project ->
        if Pbkdf2.verify_pass(current_password, hash) do
          project
          |> Project.changeset(%{password_hash: nil})
          |> Repo.update()
        else
          {:error, :invalid_password}
        end
    end
  end
end
