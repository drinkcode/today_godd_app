defmodule GanttPhoenixWeb.AIController do
  use GanttPhoenixWeb, :controller

  require Logger

  @doc """
  AI 채팅 프록시 — 클라이언트의 메시지를 AI 프로바이더에 전달하고 SSE 스트리밍 응답 반환.
  """
  def chat(conn, %{"model" => model, "messages" => messages} = params) do
    context = params["context"] || %{}
    client_api_key = params["api_key"]

    # 시스템 메시지 구성
    system_prompt = build_system_prompt(context)

    # 메시지 형식 변환
    formatted_messages = format_messages(system_prompt, messages)

    case provider_for(model) do
      :anthropic ->
        stream_anthropic(conn, model, formatted_messages, client_api_key)

      :openai ->
        stream_openai(conn, model, formatted_messages, client_api_key)

      :google ->
        stream_google(conn, model, formatted_messages, client_api_key)

      _ ->
        conn
        |> put_status(400)
        |> json(%{error: "지원하지 않는 모델: #{model}"})
    end
  end

  # ── 프로바이더 판별 ──────────────────────────────────────────

  defp provider_for("claude" <> _), do: :anthropic
  defp provider_for("gpt" <> _), do: :openai
  defp provider_for("o1" <> _), do: :openai
  defp provider_for("o3" <> _), do: :openai
  defp provider_for("o4" <> _), do: :openai
  defp provider_for("gemini" <> _), do: :google
  defp provider_for(_), do: :unknown

  # ── 시스템 프롬프트 ──────────────────────────────────────────

  defp build_system_prompt(context) do
    parts = [
      "당신은 프로젝트 관리 AI 어시스턴트입니다.",
      "사용자의 간트 차트 프로젝트에 대해 도움을 줍니다.",
      "마크다운 형식으로 답변하세요."
    ]

    # 현재 태스크 컨텍스트
    parts = case context do
      %{"currentTask" => task} when is_map(task) ->
        task_info = "현재 편집 중인 태스크: \"#{task["name"]}\"" <>
          if(task["description"] && task["description"] != "", do: "\n설명: #{task["description"]}", else: "") <>
          if(task["tags"] && length(task["tags"]) > 0, do: "\n태그: #{Enum.join(task["tags"], ", ")}", else: "")
        parts ++ [task_info]
      _ -> parts
    end

    # 에디터 선택 영역
    parts = case context do
      %{"editorSelection" => sel} when is_binary(sel) and sel != "" ->
        parts ++ ["에디터에서 선택된 텍스트: \"#{sel}\""]
      _ -> parts
    end

    # 태스크 요약
    parts = case context do
      %{"taskSummary" => tasks} when is_list(tasks) and length(tasks) > 0 ->
        summary = tasks
        |> Enum.take(20)
        |> Enum.map(fn t -> "- #{t["name"]}" end)
        |> Enum.join("\n")
        parts ++ ["프로젝트의 태스크 목록:\n#{summary}"]
      _ -> parts
    end

    Enum.join(parts, "\n\n")
  end

  # ── 메시지 형식 변환 ────────────────────────────────────────

  defp format_messages(system_prompt, messages) do
    {system_prompt, Enum.map(messages, fn msg ->
      %{"role" => msg["role"], "content" => msg["content"]}
    end)}
  end

  # ── API 키 해석 ──────────────────────────────────────────────

  defp resolve_api_key(client_key, config_key) do
    key = client_key || Application.get_env(:gantt_phoenix, config_key)
    if key && key != "", do: key, else: nil
  end

  # ── Anthropic 스트리밍 ──────────────────────────────────────

  defp stream_anthropic(conn, model, {system_prompt, messages}, client_api_key) do
    case resolve_api_key(client_api_key, :anthropic_api_key) do
      nil ->
        conn |> put_status(400) |> json(%{error: "Anthropic API 키가 설정되지 않았습니다. 설정에서 API 키를 입력해주세요."})

      api_key ->
        body = Jason.encode!(%{
          model: model,
          max_tokens: 16000,
          system: system_prompt,
          messages: messages,
          stream: true,
          thinking: %{type: "enabled", budget_tokens: 10000}
        })

        headers = [
          {"content-type", "application/json"},
          {"x-api-key", api_key},
          {"anthropic-version", "2023-06-01"}
        ]

        conn = conn
        |> put_resp_content_type("text/event-stream")
        |> put_resp_header("cache-control", "no-cache")
        |> put_resp_header("connection", "keep-alive")
        |> send_chunked(200)

        request = Finch.build(:post, "https://api.anthropic.com/v1/messages", headers, body)
        stream_finch(conn, request, :anthropic)
    end
  end

  # ── OpenAI 스트리밍 ─────────────────────────────────────────

  defp stream_openai(conn, model, {system_prompt, messages}, client_api_key) do
    case resolve_api_key(client_api_key, :openai_api_key) do
      nil ->
        conn |> put_status(400) |> json(%{error: "OpenAI API 키가 설정되지 않았습니다. 설정에서 API 키를 입력해주세요."})

      api_key ->
        all_messages = [%{"role" => "system", "content" => system_prompt} | messages]

        body = Jason.encode!(%{
          model: model,
          messages: all_messages,
          stream: true
        })

        headers = [
          {"content-type", "application/json"},
          {"authorization", "Bearer #{api_key}"}
        ]

        conn = conn
        |> put_resp_content_type("text/event-stream")
        |> put_resp_header("cache-control", "no-cache")
        |> put_resp_header("connection", "keep-alive")
        |> send_chunked(200)

        request = Finch.build(:post, "https://api.openai.com/v1/chat/completions", headers, body)
        stream_finch(conn, request, :openai)
    end
  end

  # ── Google Gemini 스트리밍 ───────────────────────────────────

  defp stream_google(conn, model, {system_prompt, messages}, client_api_key) do
    case resolve_api_key(client_api_key, :google_api_key) do
      nil ->
        conn |> put_status(400) |> json(%{error: "Google API 키가 설정되지 않았습니다. 설정에서 API 키를 입력해주세요."})

      api_key ->
        contents = Enum.map(messages, fn msg ->
          role = if msg["role"] == "assistant", do: "model", else: "user"
          %{"role" => role, "parts" => [%{"text" => msg["content"]}]}
        end)

        body = Jason.encode!(%{
          contents: contents,
          systemInstruction: %{parts: [%{text: system_prompt}]}
        })

        url = "https://generativelanguage.googleapis.com/v1beta/models/#{model}:streamGenerateContent?key=#{api_key}&alt=sse"
        headers = [{"content-type", "application/json"}]

        conn = conn
        |> put_resp_content_type("text/event-stream")
        |> put_resp_header("cache-control", "no-cache")
        |> put_resp_header("connection", "keep-alive")
        |> send_chunked(200)

        request = Finch.build(:post, url, headers, body)
        stream_finch(conn, request, :google)
    end
  end

  # ── Finch 스트리밍 ───────────────────────────────────────────

  defp stream_finch(conn, request, provider) do
    result = Finch.stream(request, GanttPhoenix.Finch, {conn, ""}, fn
      {:status, _status}, {acc_conn, buffer} ->
        {acc_conn, buffer}

      {:headers, _headers}, {acc_conn, buffer} ->
        {acc_conn, buffer}

      {:data, data}, {acc_conn, buffer} ->
        combined = buffer <> data
        {lines, remaining} = split_sse_lines(combined)

        acc_conn = Enum.reduce(lines, acc_conn, fn line, c ->
          case parse_sse_line(line, provider) do
            {:thinking, text} ->
              case chunk(c, "data: #{Jason.encode!(%{thinking: text})}\n\n") do
                {:ok, c2} -> c2
                {:error, _} -> c
              end
            {:content, text} ->
              case chunk(c, "data: #{Jason.encode!(%{content: text})}\n\n") do
                {:ok, c2} -> c2
                {:error, _} -> c
              end
            :done ->
              case chunk(c, "data: [DONE]\n\n") do
                {:ok, c2} -> c2
                {:error, _} -> c
              end
            :skip ->
              c
          end
        end)

        {acc_conn, remaining}
    end, receive_timeout: 60_000)

    case result do
      {:ok, {final_conn, _buffer}} ->
        case chunk(final_conn, "data: [DONE]\n\n") do
          {:ok, c} -> c
          {:error, _} -> final_conn
        end

      {:error, reason} ->
        Logger.error("AI stream error: #{inspect(reason)}")
        case chunk(conn, "data: #{Jason.encode!(%{error: "API 호출 실패"})}\n\n") do
          {:ok, c} -> c
          {:error, _} -> conn
        end
    end
  end

  defp split_sse_lines(data) do
    lines = String.split(data, "\n")

    case List.last(lines) do
      "" ->
        {Enum.filter(lines, &(&1 != "")), ""}

      partial ->
        complete = lines |> Enum.drop(-1) |> Enum.filter(&(&1 != ""))
        {complete, partial}
    end
  end

  # ── SSE 이벤트 파싱 ─────────────────────────────────────────

  defp parse_sse_line("data: [DONE]", _provider), do: :done

  defp parse_sse_line("data: " <> json_str, :anthropic) do
    case Jason.decode(json_str) do
      {:ok, %{"type" => "content_block_delta", "delta" => %{"type" => "thinking_delta", "thinking" => text}}} ->
        {:thinking, text}
      {:ok, %{"type" => "content_block_delta", "delta" => %{"text" => text}}} ->
        {:content, text}
      {:ok, %{"type" => "message_stop"}} ->
        :done
      _ ->
        :skip
    end
  end

  defp parse_sse_line("data: " <> json_str, :openai) do
    case Jason.decode(json_str) do
      {:ok, %{"choices" => [%{"delta" => %{"reasoning_content" => text}} | _]}} when is_binary(text) ->
        {:thinking, text}
      {:ok, %{"choices" => [%{"delta" => %{"content" => text}} | _]}} when is_binary(text) ->
        {:content, text}
      {:ok, %{"choices" => [%{"finish_reason" => "stop"} | _]}} ->
        :done
      _ ->
        :skip
    end
  end

  defp parse_sse_line("data: " <> json_str, :google) do
    case Jason.decode(json_str) do
      {:ok, %{"candidates" => [%{"content" => %{"parts" => [%{"text" => text} | _]}} | _]}} ->
        {:content, text}
      _ ->
        :skip
    end
  end

  defp parse_sse_line(_, _), do: :skip
end
