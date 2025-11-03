defmodule GanttPhoenix.ProjectsFixtures do
  @moduledoc """
  This module defines test helpers for creating
  entities via the `GanttPhoenix.Projects` context.
  """

  @doc """
  Generate a unique project id.
  """
  def unique_project_id, do: "some id#{System.unique_integer([:positive])}"

  @doc """
  Generate a project.
  """
  def project_fixture(attrs \\ %{}) do
    {:ok, project} =
      attrs
      |> Enum.into(%{
        description: "some description",
        id: unique_project_id(),
        is_public: true,
        name: "some name",
        password_hash: "some password_hash"
      })
      |> GanttPhoenix.Projects.create_project()

    project
  end
end
