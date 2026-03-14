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

  # ── YouTube 스크립트 추출 ─────────────────────────────────────

  @doc """
  YouTube 영상의 자막/스크립트를 추출합니다.
  영상 페이지 HTML에서 자막 트랙 URL을 파싱하고, timedtext XML을 가져와 텍스트로 변환합니다.
  """
  def youtube_transcript(conn, %{"video_id" => video_id}) do
    case fetch_youtube_transcript(video_id) do
      {:ok, result} ->
        json(conn, result)

      {:error, reason} ->
        conn
        |> put_status(422)
        |> json(%{error: reason})
    end
  end

  defp fetch_youtube_transcript(video_id) do
    Logger.info("[YT] Fetching transcript for video: #{video_id}")

    # Step 1: YouTube 페이지에서 INNERTUBE_API_KEY 추출
    page_url = "https://www.youtube.com/watch?v=#{video_id}"
    page_headers = [
      {"user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"},
      {"accept-language", "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7"},
      {"cookie", "CONSENT=PENDING+999"}
    ]

    page_request = Finch.build(:get, page_url, page_headers)

    case Finch.request(page_request, GanttPhoenix.Finch, receive_timeout: 15_000) do
      {:ok, %{status: 200, body: html}} ->
        api_key = extract_innertube_api_key(html)
        Logger.info("[YT] API key: #{api_key}")

        # Step 2: Innertube API로 ANDROID 클라이언트로 player 데이터 요청
        # ANDROID 클라이언트는 exp=xpe 없는 자막 URL을 반환하여 직접 접근 가능
        fetch_via_innertube(video_id, api_key)

      {:ok, %{status: status}} ->
        Logger.warning("[YT] HTTP #{status} for video #{video_id}")
        {:error, "YouTube 페이지 로드 실패 (HTTP #{status})"}

      {:error, reason} ->
        Logger.error("[YT] Connection failed: #{inspect(reason)}")
        {:error, "YouTube 연결 실패: #{inspect(reason)}"}
    end
  end

  defp extract_innertube_api_key(html) do
    case Regex.run(~r/"INNERTUBE_API_KEY"\s*:\s*"([a-zA-Z0-9_-]+)"/, html) do
      [_, key] -> key
      nil -> "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8"
    end
  end

  defp fetch_via_innertube(video_id, api_key) do
    innertube_url = "https://www.youtube.com/youtubei/v1/player?key=#{api_key}"
    innertube_body = Jason.encode!(%{
      "context" => %{
        "client" => %{
          "clientName" => "ANDROID",
          "clientVersion" => "20.10.38"
        }
      },
      "videoId" => video_id
    })

    innertube_headers = [
      {"content-type", "application/json"},
      {"user-agent", "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip"}
    ]

    request = Finch.build(:post, innertube_url, innertube_headers, innertube_body)

    case Finch.request(request, GanttPhoenix.Finch, receive_timeout: 15_000) do
      {:ok, %{status: 200, body: body}} ->
        case Jason.decode(body) do
          {:ok, player_response} ->
            metadata = extract_metadata(player_response, video_id)
            caption_tracks = get_in(player_response, ["captions", "playerCaptionsTracklistRenderer", "captionTracks"])
            Logger.info("[YT] captionTracks count: #{if is_list(caption_tracks), do: length(caption_tracks), else: 0}")

            if is_list(caption_tracks) && length(caption_tracks) > 0 do
              track = select_best_track(caption_tracks)
              fetch_and_parse_captions(track["baseUrl"], metadata)
            else
              {:ok, Map.put(metadata, :transcript, nil)}
            end

          {:error, _} ->
            {:error, "YouTube 응답 파싱 실패"}
        end

      {:ok, %{status: status}} ->
        Logger.warning("[YT] Innertube HTTP #{status}")
        {:error, "YouTube API 호출 실패 (HTTP #{status})"}

      {:error, reason} ->
        Logger.error("[YT] Innertube error: #{inspect(reason)}")
        {:error, "YouTube API 연결 실패: #{inspect(reason)}"}
    end
  end

  defp extract_metadata(player_response, video_id) do
    video_details = player_response["videoDetails"] || %{}

    %{
      video_id: video_id,
      title: video_details["title"] || "제목 없음",
      channel: video_details["author"] || "알 수 없음",
      duration_seconds: parse_int(video_details["lengthSeconds"]),
      thumbnail: "https://img.youtube.com/vi/#{video_id}/mqdefault.jpg"
    }
  end

  defp parse_int(nil), do: 0
  defp parse_int(s) when is_binary(s) do
    case Integer.parse(s) do
      {n, _} -> n
      :error -> 0
    end
  end
  defp parse_int(n) when is_integer(n), do: n

  defp select_best_track(tracks) do
    # 우선순위: 한국어 수동 > 영어 수동 > 한국어 자동 > 첫 번째
    manual_ko = Enum.find(tracks, fn t ->
      String.starts_with?(t["languageCode"] || "", "ko") && t["kind"] != "asr"
    end)

    manual_en = Enum.find(tracks, fn t ->
      String.starts_with?(t["languageCode"] || "", "en") && t["kind"] != "asr"
    end)

    auto_ko = Enum.find(tracks, fn t ->
      String.starts_with?(t["languageCode"] || "", "ko")
    end)

    manual_ko || manual_en || auto_ko || List.first(tracks)
  end

  defp fetch_and_parse_captions(nil, metadata) do
    {:ok, Map.put(metadata, :transcript, nil)}
  end

  defp fetch_and_parse_captions(base_url, metadata) do
    # JSON 내 유니코드 이스케이프가 남아있을 수 있으므로 디코딩
    clean_url = base_url
    |> String.replace("\\u0026", "&")
    |> String.replace("\\u003d", "=")

    Logger.info("[YT] Fetching captions from: #{String.slice(clean_url, 0, 120)}...")
    request = Finch.build(:get, clean_url)

    case Finch.request(request, GanttPhoenix.Finch, receive_timeout: 10_000) do
      {:ok, %{status: 200, body: xml_body}} ->
        segments = parse_timedtext_xml(xml_body)
        Logger.info("[YT] Parsed #{length(segments)} caption segments")
        {:ok, Map.put(metadata, :transcript, segments)}

      {:ok, %{status: status}} ->
        Logger.warning("[YT] Caption fetch HTTP #{status}")
        {:ok, Map.put(metadata, :transcript, nil)}

      {:error, reason} ->
        Logger.error("[YT] Caption fetch error: #{inspect(reason)}")
        {:ok, Map.put(metadata, :transcript, nil)}
    end
  end

  defp parse_timedtext_xml(xml) do
    # ANDROID API: <p t="18640" d="3240">text</p> (밀리초)
    #   자동 생성 자막은 <p t="..." d="..."><s ac="255">텍스트</s></p> 형태
    # WEB API:     <text start="1.23" dur="4.56">text</text> (초)
    segments =
      cond do
        String.contains?(xml, "<p t=") ->
          Regex.scan(~r/<p t="([^"]*)"[^>]*>(.*?)<\/p>/s, xml)
          |> Enum.map(fn [_, ms_str, raw_text] ->
            text = strip_xml_tags(raw_text) |> String.trim()
            seconds = parse_float(ms_str) / 1000.0
            cleaned = decode_xml_entities(text) |> strip_noise_markers()
            %{time: format_timestamp(seconds), text: cleaned, seconds: seconds, last_seconds: seconds}
          end)

        true ->
          Regex.scan(~r/<text start="([^"]*)"[^>]*>(.*?)<\/text>/s, xml)
          |> Enum.map(fn [_, start_str, raw_text] ->
            text = strip_xml_tags(raw_text) |> String.trim()
            seconds = parse_float(start_str)
            cleaned = decode_xml_entities(text) |> strip_noise_markers()
            %{time: format_timestamp(seconds), text: cleaned, seconds: seconds, last_seconds: seconds}
          end)
      end

    segments
    |> Enum.reject(&skip_transcript_entry?/1)
    |> merge_transcript_segments()
  end

  defp strip_xml_tags(text) do
    Regex.replace(~r/<[^>]*>/, text, "")
  end

  defp strip_noise_markers(text) do
    Regex.replace(~r/\s*\[[^\]]*(?:music|음악|박수|웃음|applause|laughter)\]\s*/i, text, " ")
    |> String.trim()
  end

  defp skip_transcript_entry?(%{text: text}) do
    text == "" or Regex.match?(~r/^\[.*\]$/, text)
  end

  defp merge_transcript_segments(segments) do
    segments
    |> Enum.reduce([], fn seg, acc ->
      case acc do
        [] ->
          [seg]

        [current | rest] ->
          gap = seg.seconds - current.last_seconds
          duration = seg.seconds - current.seconds
          should_break = gap > 5 or (duration >= 20 and ends_with_sentence?(current.text))
          if should_break do
            [seg | acc]
          else
            merged = %{
              time: current.time,
              seconds: current.seconds,
              last_seconds: seg.seconds,
              text: current.text <> " " <> seg.text
            }
            [merged | rest]
          end
      end
    end)
    |> Enum.reverse()
    |> Enum.map(fn seg -> %{time: seg.time, text: seg.text} end)
  end

  defp ends_with_sentence?(text) do
    Regex.match?(~r/[.!?。]\s*$/, text)
  end

  defp parse_float(s) do
    case Float.parse(s) do
      {f, _} -> f
      :error -> 0.0
    end
  end

  defp format_timestamp(seconds) do
    total = round(seconds)
    h = div(total, 3600)
    m = div(rem(total, 3600), 60)
    s = rem(total, 60)

    if h > 0 do
      :io_lib.format("~2..0B:~2..0B:~2..0B", [h, m, s]) |> to_string()
    else
      :io_lib.format("~2..0B:~2..0B", [m, s]) |> to_string()
    end
  end

  defp decode_xml_entities(text) do
    text
    |> String.replace("&amp;", "&")
    |> String.replace("&lt;", "<")
    |> String.replace("&gt;", ">")
    |> String.replace("&quot;", "\"")
    |> String.replace("&#39;", "'")
    |> String.replace("\\n", "\n")
  end
end
