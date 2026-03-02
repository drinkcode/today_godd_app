defmodule GanttPhoenixWeb.MemberController do
  use GanttPhoenixWeb, :controller

  alias GanttPhoenix.{Projects, Members}

  # ===========================================================================
  # GET /api/projects/:id/members
  # ===========================================================================

  def index(conn, %{"id" => project_id}) do
    with :ok <- check_access(conn, project_id) do
      members = Members.list_members(project_id)

      json(conn, %{
        members:
          Enum.map(members, fn m ->
            %{
              id: m.id,
              name: m.name,
              color: m.color,
              role: m.role,
              tokenPrefix: m.token_prefix,
              lastAccessedAt: m.last_accessed_at,
              createdAt: m.inserted_at
            }
          end)
      })
    end
  end

  # ===========================================================================
  # POST /api/projects/:id/members
  # ===========================================================================

  def create(conn, %{"id" => project_id} = params) do
    with :ok <- check_owner_access(conn, project_id),
         {:ok, _project} <- fetch_premium_project(project_id) do
      attrs = %{
        name: Map.get(params, "name", "멤버"),
        color: Map.get(params, "color", "#4A90D9"),
        role: Map.get(params, "role", "editor")
      }

      case Members.create_member(project_id, attrs) do
        {:ok, raw_token, member} ->
          conn
          |> put_status(:created)
          |> json(%{
            success: true,
            token: raw_token,
            member: %{
              id: member.id,
              name: member.name,
              color: member.color,
              role: member.role,
              tokenPrefix: member.token_prefix,
              createdAt: member.inserted_at
            }
          })

        {:error, _changeset} ->
          conn |> put_status(:bad_request) |> json(%{error: "멤버 생성에 실패했습니다."})
      end
    end
  end

  # ===========================================================================
  # PUT /api/projects/:id/members/:member_id
  # ===========================================================================

  def update(conn, %{"id" => project_id, "member_id" => member_id} = params) do
    with :ok <- check_owner_access(conn, project_id),
         %Members.Member{} = member <- Members.get_member(project_id, member_id) do
      attrs = %{}
      attrs = if params["name"], do: Map.put(attrs, :name, params["name"]), else: attrs
      attrs = if params["color"], do: Map.put(attrs, :color, params["color"]), else: attrs
      attrs = if params["role"], do: Map.put(attrs, :role, params["role"]), else: attrs

      case Members.update_member(member, attrs) do
        {:ok, updated} ->
          json(conn, %{
            success: true,
            member: %{
              id: updated.id,
              name: updated.name,
              color: updated.color,
              role: updated.role,
              tokenPrefix: updated.token_prefix
            }
          })

        {:error, _changeset} ->
          conn |> put_status(:bad_request) |> json(%{error: "멤버 수정에 실패했습니다."})
      end
    else
      nil -> conn |> put_status(:not_found) |> json(%{error: "멤버를 찾을 수 없습니다."})
      {:error, reason} -> handle_error(conn, reason)
    end
  end

  # ===========================================================================
  # DELETE /api/projects/:id/members/:member_id
  # ===========================================================================

  def delete(conn, %{"id" => project_id, "member_id" => member_id}) do
    with :ok <- check_owner_access(conn, project_id),
         %Members.Member{} = member <- Members.get_member(project_id, member_id) do
      case Members.delete_member(member) do
        {:ok, _} -> json(conn, %{success: true})
        {:error, _} -> conn |> put_status(:bad_request) |> json(%{error: "멤버 삭제에 실패했습니다."})
      end
    else
      nil -> conn |> put_status(:not_found) |> json(%{error: "멤버를 찾을 수 없습니다."})
      {:error, reason} -> handle_error(conn, reason)
    end
  end

  # ===========================================================================
  # POST /api/projects/:id/members/:member_id/regenerate
  # ===========================================================================

  def regenerate(conn, %{"id" => project_id, "member_id" => member_id}) do
    with :ok <- check_owner_access(conn, project_id),
         %Members.Member{} = member <- Members.get_member(project_id, member_id) do
      case Members.regenerate_token(member) do
        {:ok, raw_token, _updated} ->
          json(conn, %{success: true, token: raw_token})

        {:error, _} ->
          conn |> put_status(:bad_request) |> json(%{error: "토큰 재발급에 실패했습니다."})
      end
    else
      nil -> conn |> put_status(:not_found) |> json(%{error: "멤버를 찾을 수 없습니다."})
      {:error, reason} -> handle_error(conn, reason)
    end
  end

  # ===========================================================================
  # PUT /api/projects/:id/members/:member_id/dek — 멤버용 DEK 저장 (owner 전용)
  # ===========================================================================

  def update_dek(conn, %{"id" => project_id, "member_id" => member_id} = params) do
    with :ok <- check_owner_access(conn, project_id),
         %Members.Member{} = member <- Members.get_member(project_id, member_id) do
      with {:ok, enc_dek} <- decode_base64(params["memberEncryptedDek"]),
           {:ok, iv} <- decode_base64(params["memberDekIv"]),
           {:ok, salt} <- decode_base64(params["memberKekSalt"]) do
        attrs = %{
          member_encrypted_dek: enc_dek,
          member_dek_iv: iv,
          member_kek_salt: salt
        }

        case Members.update_member_dek(member, attrs) do
          {:ok, _} -> json(conn, %{success: true})
          {:error, _} -> conn |> put_status(:bad_request) |> json(%{error: "DEK 저장에 실패했습니다."})
        end
      else
        :error -> conn |> put_status(:bad_request) |> json(%{error: "잘못된 base64 데이터입니다."})
      end
    else
      nil -> conn |> put_status(:not_found) |> json(%{error: "멤버를 찾을 수 없습니다."})
      {:error, reason} -> handle_error(conn, reason)
    end
  end

  # ===========================================================================
  # POST /api/projects/:id/auth/member — 멤버 토큰으로 인증
  # ===========================================================================

  def auth_member(conn, %{"id" => project_id, "token" => raw_token}) do
    case Members.verify_token(raw_token) do
      {:ok, member} when member.project_id == project_id ->
        # 세션에 프로젝트 접근 권한 + 멤버 정보 저장
        authorized = get_session(conn, :authorized_projects) || []
        authorized = [project_id | Enum.reject(authorized, &(&1 == project_id))] |> Enum.take(10)

        member_sessions = get_session(conn, :member_sessions) || %{}
        member_sessions = Map.put(member_sessions, project_id, %{id: member.id, role: member.role})

        project = Projects.get_project!(project_id)
        token = Phoenix.Token.sign(GanttPhoenixWeb.Endpoint, "project_auth", project_id)

        response = %{
          success: true,
          project: project,
          token: token,
          member: %{
            id: member.id,
            name: member.name,
            color: member.color,
            role: member.role
          }
        }

        # E2E 프로젝트일 때 멤버 DEK 메타 포함
        response =
          if project.e2e_enabled && member.member_encrypted_dek do
            Map.put(response, :memberEncryptionMeta, %{
              memberEncryptedDek: Base.encode64(member.member_encrypted_dek),
              memberDekIv: Base.encode64(member.member_dek_iv),
              memberKekSalt: Base.encode64(member.member_kek_salt)
            })
          else
            response
          end

        conn
        |> put_session(:authorized_projects, authorized)
        |> put_session(:member_sessions, member_sessions)
        |> json(response)

      {:ok, _member} ->
        conn |> put_status(:forbidden) |> json(%{error: "이 멤버 링크는 다른 프로젝트용입니다."})

      {:error, :invalid} ->
        conn |> put_status(:unauthorized) |> json(%{error: "유효하지 않은 멤버 링크입니다."})
    end
  end

  # ===========================================================================
  # Private helpers
  # ===========================================================================

  # 프로젝트 접근 권한 (멤버 포함 누구나)
  defp check_access(conn, project_id) do
    authorized = get_session(conn, :authorized_projects) || []
    api_key_project = conn.assigns[:api_key_project_id]

    if project_id in authorized or api_key_project == project_id do
      :ok
    else
      {:error, :unauthorized}
    end
  end

  # owner 전용 (비밀번호 인증 우선, 멤버 세션은 그 다음)
  defp check_owner_access(conn, project_id) do
    authorized = get_session(conn, :authorized_projects) || []
    pw_verified = get_session(conn, :password_verified_projects) || []
    member_sessions = get_session(conn, :member_sessions) || %{}
    member_info = Map.get(member_sessions, project_id)

    cond do
      # 비밀번호로 인증된 사용자는 항상 owner
      project_id in pw_verified ->
        :ok

      # 멤버 세션이 있고 owner가 아니면 거부
      member_info != nil and member_info.role != "owner" ->
        {:error, :unauthorized}

      # 일반 세션 인증 (프로젝트 비밀번호로 접속한 사람 = owner)
      project_id in authorized ->
        :ok

      true ->
        {:error, :unauthorized}
    end
  end

  defp fetch_premium_project(project_id) do
    try do
      project = Projects.get_project!(project_id)

      if project.is_premium do
        {:ok, project}
      else
        {:error, :not_premium}
      end
    rescue
      Ecto.NoResultsError -> {:error, :not_found}
    end
  end

  defp handle_error(conn, :unauthorized),
    do: conn |> put_status(:forbidden) |> json(%{error: "권한이 없습니다."})

  defp handle_error(conn, :not_premium),
    do: conn |> put_status(:forbidden) |> json(%{error: "멤버 관리는 Premium 전용 기능입니다."})

  defp handle_error(conn, :not_found),
    do: conn |> put_status(:not_found) |> json(%{error: "프로젝트를 찾을 수 없습니다."})

  defp handle_error(conn, _),
    do: conn |> put_status(:internal_server_error) |> json(%{error: "서버 오류"})

  defp decode_base64(nil), do: :error
  defp decode_base64(str) when is_binary(str), do: Base.decode64(str)
  defp decode_base64(_), do: :error
end
