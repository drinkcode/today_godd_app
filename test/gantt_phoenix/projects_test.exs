defmodule GanttPhoenix.ProjectsTest do
  use GanttPhoenix.DataCase

  alias GanttPhoenix.Projects

  describe "projects" do
    alias GanttPhoenix.Projects.Project

    import GanttPhoenix.ProjectsFixtures

    @invalid_attrs %{id: nil, name: nil, description: nil, password_hash: nil, is_public: nil}

    test "list_projects/0 returns all projects" do
      project = project_fixture()
      assert Projects.list_projects() == [project]
    end

    test "get_project!/1 returns the project with given id" do
      project = project_fixture()
      assert Projects.get_project!(project.id) == project
    end

    test "create_project/1 with valid data creates a project" do
      valid_attrs = %{id: "some id", name: "some name", description: "some description", password_hash: "some password_hash", is_public: true}

      assert {:ok, %Project{} = project} = Projects.create_project(valid_attrs)
      assert project.id == "some id"
      assert project.name == "some name"
      assert project.description == "some description"
      assert project.password_hash == "some password_hash"
      assert project.is_public == true
    end

    test "create_project/1 with invalid data returns error changeset" do
      assert {:error, %Ecto.Changeset{}} = Projects.create_project(@invalid_attrs)
    end

    test "update_project/2 with valid data updates the project" do
      project = project_fixture()
      update_attrs = %{id: "some updated id", name: "some updated name", description: "some updated description", password_hash: "some updated password_hash", is_public: false}

      assert {:ok, %Project{} = project} = Projects.update_project(project, update_attrs)
      assert project.id == "some updated id"
      assert project.name == "some updated name"
      assert project.description == "some updated description"
      assert project.password_hash == "some updated password_hash"
      assert project.is_public == false
    end

    test "update_project/2 with invalid data returns error changeset" do
      project = project_fixture()
      assert {:error, %Ecto.Changeset{}} = Projects.update_project(project, @invalid_attrs)
      assert project == Projects.get_project!(project.id)
    end

    test "delete_project/1 deletes the project" do
      project = project_fixture()
      assert {:ok, %Project{}} = Projects.delete_project(project)
      assert_raise Ecto.NoResultsError, fn -> Projects.get_project!(project.id) end
    end

    test "change_project/1 returns a project changeset" do
      project = project_fixture()
      assert %Ecto.Changeset{} = Projects.change_project(project)
    end
  end
end
