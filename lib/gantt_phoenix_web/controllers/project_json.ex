defmodule GanttPhoenixWeb.ProjectJSON do
  alias GanttPhoenix.Projects.Project

  @doc """
  Renders a list of projects.
  """
  def index(%{projects: projects}) do
    for(project <- projects, do: data(project))
  end

  @doc """
  Renders a single project.
  """
  def show(%{project: project}) do
    %{
      success: true,
      project: data(project)
    }
  end

  @doc """
  Renders project info (minimal data).
  """
  def info(%{project: project}) do
    %{
      id: project.id,
      name: project.name,
      is_public: project.is_public
    }
  end

  defp data(%Project{} = project) do
    %{
      id: project.id,
      name: project.name,
      description: project.description,
      is_public: project.is_public,
      created_at: project.created_at
    }
  end
end
