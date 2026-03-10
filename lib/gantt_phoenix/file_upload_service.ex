defmodule GanttPhoenix.FileUploadService do
  @base_url "https://fileupload.godd.app/api/admin/tokens"

  @free_quota 104_857_600        # 100MB
  @premium_quota 10_737_418_240  # 10GB

  def default_quota(true), do: @premium_quota
  def default_quota(_), do: @free_quota

  def create_token(label, quota_bytes) do
    admin_key = Application.get_env(:gantt_phoenix, :file_upload_admin_key)

    headers = [
      {"Authorization", "Bearer #{admin_key}"},
      {"Content-Type", "application/json"}
    ]

    body = Jason.encode!(%{label: label, quota_bytes: quota_bytes})
    request = Finch.build(:post, @base_url, headers, body)

    case Finch.request(request, GanttPhoenix.Finch) do
      {:ok, %Finch.Response{status: status, body: response_body}} when status in [200, 201] ->
        data = Jason.decode!(response_body)
        {:ok, %{token: data["token"], id: data["id"]}}

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        {:error, %{status: 0, body: %{"message" => "연결 실패: #{inspect(reason)}"}}}
    end
  end

  def delete_token(nil), do: :ok

  def delete_token(token_id) do
    admin_key = Application.get_env(:gantt_phoenix, :file_upload_admin_key)

    headers = [
      {"Authorization", "Bearer #{admin_key}"}
    ]

    request = Finch.build(:delete, "#{@base_url}/#{token_id}", headers)

    case Finch.request(request, GanttPhoenix.Finch) do
      {:ok, %Finch.Response{status: status}} when status in [200, 204] ->
        :ok

      {:ok, %Finch.Response{status: status, body: response_body}} ->
        {:error, %{status: status, body: Jason.decode!(response_body)}}

      {:error, reason} ->
        {:error, %{status: 0, body: %{"message" => "연결 실패: #{inspect(reason)}"}}}
    end
  end
end
