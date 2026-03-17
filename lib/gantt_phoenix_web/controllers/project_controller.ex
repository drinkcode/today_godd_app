defmodule GanttPhoenixWeb.ProjectController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.Projects
  alias GanttPhoenix.Projects.Project
  alias GanttPhoenix.RateLimiter
  alias GanttPhoenix.FileUploadService

  require Logger

  action_fallback GanttPhoenixWeb.FallbackController

  def index(conn, _params) do
    projects = Projects.list_projects()
    json(conn, projects)
  end

  def mine(conn, _params) do
    authorized = get_session(conn, :authorized_projects) || []
    viewed = get_session(conn, :viewed_projects) || []
    all_ids = Enum.uniq(authorized ++ viewed)
    projects = Projects.list_projects_by_ids(all_ids)
    json(conn, projects)
  end

  def create(conn, %{"name" => name} = params) do
    name = String.trim(name)
    password = Map.get(params, "password")
    password = if password, do: String.trim(password), else: nil

    project_params = %{
      id: UUID.uuid4(),
      name: name,
      description: Map.get(params, "description"),
      is_public: Map.get(params, "is_public", true),
      is_premium: Map.get(params, "is_premium", false),
      require_password_for_access: Map.get(params, "require_password_for_access", false),
      password: password
    }

    with {:ok, %Project{} = project} <- Projects.create_project(project_params) do
      # Store project ID in session (최대 10개, 중복 제거)
      authorized = get_session(conn, :authorized_projects) || []
      authorized = [project.id | Enum.reject(authorized, &(&1 == project.id))] |> Enum.take(10)

      # 생성자는 비밀번호를 알고 있으므로 password_verified에도 추가
      pw_verified = get_session(conn, :password_verified_projects) || []
      pw_verified = [project.id | Enum.reject(pw_verified, &(&1 == project.id))] |> Enum.take(10)

      # 파일 업로드 토큰 생성
      file_upload_token =
        case FileUploadService.create_token("project-#{project.id}", FileUploadService.default_quota(project.is_premium)) do
          {:ok, %{token: token, id: token_id}} ->
            Projects.set_file_upload_token(project.id, token, token_id)
            token

          {:error, reason} ->
            Logger.warning("File upload token creation failed for project #{project.id}: #{inspect(reason)}")
            nil
        end

      discard_token = Phoenix.Token.sign(GanttPhoenixWeb.Endpoint, "qs_discard", project.id)
      response = %{success: true, project: project, discard_token: discard_token}
      response = if file_upload_token, do: Map.put(response, :file_upload_token, file_upload_token), else: response

      conn
      |> put_session(:authorized_projects, authorized)
      |> put_session(:password_verified_projects, pw_verified)
      |> put_status(:created)
      |> json(response)
    end
  end

  def create(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "프로젝트 이름은 필수입니다."})
  end

  def info(conn, %{"id" => id}) do
    try do
      project = Projects.get_project_info!(id)
      json(conn, project)
    rescue
      Ecto.NoResultsError ->
        conn
        |> put_status(:not_found)
        |> json(%{error: "프로젝트를 찾을 수 없습니다."})
    end
  end

  def auth(conn, %{"id" => id, "password" => password}) do
    client_ip = get_client_ip(conn)

    case RateLimiter.check_rate_limit(id, client_ip) do
      {:locked, remaining_seconds} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: "너무 많은 시도가 있었습니다. #{remaining_seconds}초 후에 다시 시도하세요.", lockedUntilSeconds: remaining_seconds})

      :ok ->
        password = String.trim(password)
        case Projects.authenticate_project(id, password) do
          {:ok, project} ->
            RateLimiter.record_success(id, client_ip)

            # Store project ID in session (최대 10개, 중복 제거)
            authorized = get_session(conn, :authorized_projects) || []
            authorized = [id | Enum.reject(authorized, &(&1 == id))] |> Enum.take(10)

            # 비밀번호 인증 성공 → password_verified에도 추가
            pw_verified = get_session(conn, :password_verified_projects) || []
            pw_verified = [id | Enum.reject(pw_verified, &(&1 == id))] |> Enum.take(10)

            token = generate_project_token(id)
            file_upload_token = get_file_upload_token(project)

            response = %{success: true, project: project, token: token}
            response = if file_upload_token, do: Map.put(response, :file_upload_token, file_upload_token), else: response

            conn
            |> put_session(:authorized_projects, authorized)
            |> put_session(:password_verified_projects, pw_verified)
            |> json(response)

          {:error, :invalid_password} ->
            case RateLimiter.record_failed_attempt(id, client_ip) do
              {:locked, remaining_seconds} ->
                conn
                |> put_status(:too_many_requests)
                |> json(%{error: "너무 많은 시도가 있었습니다. #{remaining_seconds}초 후에 다시 시도하세요.", lockedUntilSeconds: remaining_seconds})

              {:failed, attempts_remaining} ->
                conn
                |> put_status(:unauthorized)
                |> json(%{error: "비밀번호가 올바르지 않습니다.", attemptsRemaining: attempts_remaining})
            end

          {:error, :not_found} ->
            RateLimiter.record_failed_attempt(id, client_ip)
            conn
            |> put_status(:not_found)
            |> json(%{error: "프로젝트를 찾을 수 없습니다."})
        end
    end
  end

  def auth(conn, %{"id" => id} = params) do
    # No password provided, check if already authorized in session
    authorized = get_session(conn, :authorized_projects) || []
    pw_verified = get_session(conn, :password_verified_projects) || []

    # 토큰 기반 세션 복원 시도
    {authorized, pw_verified, conn} =
      if id not in authorized && is_binary(params["token"]) do
        case Phoenix.Token.verify(GanttPhoenixWeb.Endpoint, "project_auth", params["token"], max_age: 604_800) do
          {:ok, ^id} ->
            try do
              project = Projects.get_project!(id)
              if project.require_password_every_access do
                # 매번 비밀번호 요구 설정 → 토큰 복원 거부
                {authorized, pw_verified, conn}
              else
                new_auth = [id | Enum.reject(authorized, &(&1 == id))] |> Enum.take(10)
                new_pw = [id | Enum.reject(pw_verified, &(&1 == id))] |> Enum.take(10)
                conn = conn
                  |> put_session(:authorized_projects, new_auth)
                  |> put_session(:password_verified_projects, new_pw)
                {new_auth, new_pw, conn}
              end
            rescue
              Ecto.NoResultsError -> {authorized, pw_verified, conn}
            end
          _ -> {authorized, pw_verified, conn}
        end
      else
        {authorized, pw_verified, conn}
      end

    if id in authorized do
      # Already in general session — but check password requirement
      try do
        project = Projects.get_project!(id)

        member_sessions = get_session(conn, :member_sessions) || %{}
        has_member_session = Map.has_key?(member_sessions, id)

        if (project.require_password_for_access && id not in pw_verified && !has_member_session) ||
           project.require_password_every_access do
          # 비밀번호 필수이거나 매번 비밀번호 요구 설정
          conn
          |> put_status(:unauthorized)
          |> json(%{error: "비밀번호가 필요합니다.", requiresPassword: true})
        else
          token = generate_project_token(id)
          file_upload_token = get_file_upload_token(project)
          member_info = Map.get(member_sessions, id)
          response = %{success: true, project: project, token: token}
          response = if file_upload_token, do: Map.put(response, :file_upload_token, file_upload_token), else: response
          response = if member_info, do: Map.put(response, :member, member_info), else: response
          json(conn, response)
        end
      rescue
        Ecto.NoResultsError ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      # Not authorized yet - check if project requires password for access
      try do
        case Projects.get_project!(id) do
          %{require_password_for_access: false} = project ->
            # 공개 프로젝트: 읽기 전용 세션(viewed_projects)에만 저장 — 쓰기 권한 없음
            viewed = get_session(conn, :viewed_projects) || []
            viewed = [id | Enum.reject(viewed, &(&1 == id))] |> Enum.take(10)
            token = generate_project_token(id)
            file_upload_token = get_file_upload_token(project)

            response = %{success: true, project: project, token: token}
            response = if file_upload_token, do: Map.put(response, :file_upload_token, file_upload_token), else: response

            conn
            |> put_session(:viewed_projects, viewed)
            |> json(response)

          _project ->
            # Password required for external access
            conn
            |> put_status(:unauthorized)
            |> json(%{error: "비밀번호가 필요합니다.", requiresPassword: true})
        end
      rescue
        Ecto.NoResultsError ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    end
  end

  def update(conn, %{"id" => id, "name" => _name, "password" => password} = params) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      # Verify password before update
      password = String.trim(password)
      case Projects.authenticate_project(id, password) do
        {:ok, _project} ->
          attrs = %{
            name: Map.get(params, "name"),
            description: Map.get(params, "description"),
            is_public: Map.get(params, "is_public"),
            require_password_for_access: Map.get(params, "require_password_for_access"),
            require_password_every_access: Map.get(params, "require_password_every_access")
          }

          case Projects.update_project_info(id, attrs) do
            {:ok, project} ->
              json(conn, %{success: true, project: project})

            {:error, :not_found} ->
              conn
              |> put_status(:not_found)
              |> json(%{error: "프로젝트를 찾을 수 없습니다."})

            {:error, changeset} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "프로젝트 정보 업데이트에 실패했습니다.", details: changeset})
          end

        {:error, :invalid_password} ->
          conn
          |> put_status(:unauthorized)
          |> json(%{error: "비밀번호가 올바르지 않습니다."})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def update(conn, %{"id" => id, "name" => _name} = params) do
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      # password_hash가 nil인 프로젝트만 비밀번호 없이 업데이트 허용
      project = Projects.get_project!(id)

      if is_nil(project.password_hash) do
        attrs =
          %{
            name: Map.get(params, "name"),
            description: Map.get(params, "description"),
            is_public: Map.get(params, "is_public"),
            require_password_for_access: Map.get(params, "require_password_for_access"),
            require_password_every_access: Map.get(params, "require_password_every_access")
          }
          |> Enum.reject(fn {_k, v} -> is_nil(v) end)
          |> Map.new()

        case Projects.update_project_info(id, attrs) do
          {:ok, project} ->
            json(conn, %{success: true, project: project})

          {:error, :not_found} ->
            conn
            |> put_status(:not_found)
            |> json(%{error: "프로젝트를 찾을 수 없습니다."})

          {:error, changeset} ->
            conn
            |> put_status(:bad_request)
            |> json(%{error: "프로젝트 정보 업데이트에 실패했습니다.", details: changeset})
        end
      else
        conn
        |> put_status(:bad_request)
        |> json(%{error: "비밀번호가 필요합니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def update(conn, %{"id" => _id}) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "비밀번호가 필요합니다."})
  end

  def update_password(conn, %{"id" => id, "current_password" => current_password, "new_password" => new_password}) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      client_ip = get_client_ip(conn)

      case RateLimiter.check_rate_limit(id, client_ip) do
        {:locked, remaining_seconds} ->
          conn
          |> put_status(:too_many_requests)
          |> json(%{error: "너무 많은 시도가 있었습니다. #{remaining_seconds}초 후에 다시 시도하세요.", lockedUntilSeconds: remaining_seconds})

        :ok ->
          current_password = String.trim(current_password)
          new_password = String.trim(new_password)
          case Projects.update_project_password(id, current_password, new_password) do
            {:ok, _project} ->
              RateLimiter.record_success(id, client_ip)
              json(conn, %{success: true, message: "비밀번호가 변경되었습니다."})

            {:error, :not_found} ->
              conn
              |> put_status(:not_found)
              |> json(%{error: "프로젝트를 찾을 수 없습니다."})

            {:error, :invalid_password} ->
              case RateLimiter.record_failed_attempt(id, client_ip) do
                {:locked, remaining_seconds} ->
                  conn
                  |> put_status(:too_many_requests)
                  |> json(%{error: "너무 많은 시도가 있었습니다. #{remaining_seconds}초 후에 다시 시도하세요.", lockedUntilSeconds: remaining_seconds})

                {:failed, attempts_remaining} ->
                  conn
                  |> put_status(:unauthorized)
                  |> json(%{error: "현재 비밀번호가 올바르지 않습니다.", attemptsRemaining: attempts_remaining})
              end

            {:error, :no_password_set} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "비밀번호가 설정되어 있지 않습니다."})

            {:error, _} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "비밀번호 변경에 실패했습니다."})
          end
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def update_password(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "현재 비밀번호와 새 비밀번호가 필요합니다."})
  end

  def set_password(conn, %{"id" => id, "password" => password}) when is_binary(password) do
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      password = String.trim(password)

      if password == "" do
        conn
        |> put_status(:bad_request)
        |> json(%{error: "비밀번호를 입력해주세요."})
      else
        case Projects.set_initial_password(id, password) do
          {:ok, _project} ->
            pw_verified = get_session(conn, :password_verified_projects) || []
            pw_verified = [id | Enum.reject(pw_verified, &(&1 == id))] |> Enum.take(10)

            conn
            |> put_session(:password_verified_projects, pw_verified)
            |> json(%{success: true, message: "비밀번호가 설정되었습니다."})

          {:error, :password_already_set} ->
            conn
            |> put_status(:conflict)
            |> json(%{error: "이미 비밀번호가 설정되어 있습니다."})

          {:error, :not_found} ->
            conn
            |> put_status(:not_found)
            |> json(%{error: "프로젝트를 찾을 수 없습니다."})

          {:error, _} ->
            conn
            |> put_status(:bad_request)
            |> json(%{error: "비밀번호 설정에 실패했습니다."})
        end
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def set_password(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "비밀번호가 필요합니다."})
  end

  def delete(conn, %{"id" => id, "password" => password}) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      # Verify password before deletion
      password = String.trim(password)
      case Projects.authenticate_project(id, password) do
        {:ok, project} ->
          # 외부 파일 업로드 토큰 정리 (비동기)
          if project.file_upload_token_id do
            Task.start(fn -> FileUploadService.delete_token(project.file_upload_token_id) end)
          end

          case Projects.delete_project(project) do
            {:ok, _project} ->
              # Remove from authorized list
              new_authorized = Enum.reject(authorized, &(&1 == id))
              conn = put_session(conn, :authorized_projects, new_authorized)

              json(conn, %{success: true, message: "프로젝트가 삭제되었습니다."})

            {:error, _changeset} ->
              conn
              |> put_status(:bad_request)
              |> json(%{error: "프로젝트 삭제에 실패했습니다."})
          end

        {:error, :invalid_password} ->
          conn
          |> put_status(:unauthorized)
          |> json(%{error: "비밀번호가 올바르지 않습니다."})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def delete(conn, %{"id" => _id}) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "비밀번호가 필요합니다."})
  end

  def discard(conn, %{"id" => id} = params) do
    authorized = get_session(conn, :authorized_projects) || []
    token = Map.get(params, "token")

    is_authorized =
      id in authorized ||
      match?(
        {:ok, ^id},
        Phoenix.Token.verify(GanttPhoenixWeb.Endpoint, "qs_discard", token, max_age: 86400 * 7)
      )

    if is_authorized do
      try do
        project = Projects.get_project!(id)

        if project.file_upload_token_id do
          Task.start(fn -> FileUploadService.delete_token(project.file_upload_token_id) end)
        end

        case Projects.delete_project(project) do
          {:ok, _} ->
            new_authorized = Enum.reject(authorized, &(&1 == id))
            conn
            |> put_session(:authorized_projects, new_authorized)
            |> json(%{success: true})

          {:error, _} ->
            conn
            |> put_status(:bad_request)
            |> json(%{error: "삭제 실패"})
        end
      rescue
        Ecto.NoResultsError ->
          json(conn, %{success: true})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "권한 없음"})
    end
  end

  def update_thumbnail(conn, %{"id" => id, "thumbnail_url" => thumbnail_url}) do
    # Check authorization
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      case Projects.update_thumbnail(id, thumbnail_url) do
        {:ok, _project} ->
          json(conn, %{success: true, message: "썸네일이 업데이트되었습니다."})

        {:error, :not_found} ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})

        {:error, _} ->
          conn
          |> put_status(:bad_request)
          |> json(%{error: "썸네일 업데이트에 실패했습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  def update_thumbnail(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{error: "썸네일 URL이 필요합니다."})
  end

  def file_upload_token(conn, %{"id" => id}) do
    authorized = get_session(conn, :authorized_projects) || []

    if id in authorized do
      try do
        project = Projects.get_project!(id)
        token = get_file_upload_token(project)

        if token do
          json(conn, %{file_upload_token: token})
        else
          conn
          |> put_status(:service_unavailable)
          |> json(%{error: "파일 업로드 토큰 생성에 실패했습니다."})
        end
      rescue
        Ecto.NoResultsError ->
          conn
          |> put_status(:not_found)
          |> json(%{error: "프로젝트를 찾을 수 없습니다."})
      end
    else
      conn
      |> put_status(:forbidden)
      |> json(%{error: "프로젝트에 대한 권한이 없습니다."})
    end
  end

  defp generate_project_token(project_id) do
    Phoenix.Token.sign(GanttPhoenixWeb.Endpoint, "project_auth", project_id)
  end

  defp get_file_upload_token(%Project{file_upload_token: token}) when not is_nil(token), do: token
  defp get_file_upload_token(%Project{} = project) do
    case Projects.ensure_file_upload_token(project) do
      {:ok, token} -> token
      {:error, _} -> nil
    end
  end

  defp get_client_ip(conn) do
    case Plug.Conn.get_req_header(conn, "x-forwarded-for") do
      [forwarded | _] ->
        forwarded |> String.split(",") |> List.first() |> String.trim()

      [] ->
        conn.remote_ip |> :inet.ntoa() |> to_string()
    end
  end
end
