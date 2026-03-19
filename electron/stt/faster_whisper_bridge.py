"""faster-whisper bridge — Electron STT subprocess.

Electron에서 subprocess로 호출되어 음성 인식을 수행합니다.
stdout으로 JSON Lines를 출력하여 실시간 세그먼트 진행을 전달합니다.

Usage:
  faster-whisper-stt --input audio.wav [--language ko] [--model large-v3]
  faster-whisper-stt --server [--model large-v3] [--device auto]
  faster-whisper-stt --check
"""

import sys
import json
import argparse
import os
import time
import faulthandler
import tqdm

# tqdm 모니터 데몬 스레드 비활성화 (os._exit 불필요하게 만듦)
tqdm.tqdm.monitor_interval = 0

# 네이티브 크래시(segfault 등) 시 traceback을 stderr에 출력
faulthandler.enable()

# Windows PyInstaller frozen exe에서 stdout 인코딩이 cp949로 설정되어
# 한국어 JSON 출력이 깨지는 문제 방지 — UTF-8 강제
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')
if sys.stderr.encoding != 'utf-8':
    sys.stderr.reconfigure(encoding='utf-8')

# stdin도 UTF-8로 설정 (서버 모드에서 JSON 명령 수신용)
if sys.stdin and sys.stdin.encoding != 'utf-8':
    sys.stdin.reconfigure(encoding='utf-8')

# huggingface_hub symlink 경고 억제 (Windows에서 Developer Mode 없을 때)
# 경고가 stderr로 출력되면 fasterWhisper.js가 이를 에러로 오인함
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

# PyInstaller frozen 환경에서 DLL 검색 경로 수정 (어떤 패키지보다 먼저 실행)
# ctranslate2 DLL이 _internal/ 하위에 위치 — PATH와 add_dll_directory로 검색 경로 추가
if sys.platform == "win32":
    _dll_dirs = []

    # frozen 환경: _internal/ 및 하위 DLL
    if hasattr(sys, "_MEIPASS"):
        _base = sys._MEIPASS
        for _subdir in [
            "",
            "ctranslate2",
            # nvidia pip 패키지에서 번들된 CUDA 12 런타임 DLL
            "nvidia/cublas/bin",
            "nvidia/cuda_runtime/bin",
            "nvidia/cufft/bin",
            "nvidia/cudnn/bin",
            # lib 경로도 확인 (패키지 구조가 다를 수 있음)
            "nvidia/cublas/lib",
            "nvidia/cuda_runtime/lib",
            "nvidia/cufft/lib",
            "nvidia/cudnn/lib",
        ]:
            _dll_dir = os.path.join(_base, _subdir) if _subdir else _base
            if os.path.isdir(_dll_dir):
                _dll_dirs.append(_dll_dir)

    # CUDA DLL 경로: 환경변수 또는 시스템 CUDA 자동 감지
    _cuda_dir = os.environ.get("CUDA_DLL_DIR")
    if not _cuda_dir or not os.path.isdir(_cuda_dir):
        # 시스템 CUDA 자동 감지: CUDA_PATH 환경변수 → 기본 설치 경로
        for _env_key in sorted(
            [k for k in os.environ if k.upper().startswith("CUDA_PATH")],
            reverse=True,  # CUDA_PATH_V12_* 우선
        ):
            _candidate = os.path.join(os.environ[_env_key], "bin")
            if os.path.isfile(os.path.join(_candidate, "cudart64_12.dll")):
                _cuda_dir = _candidate
                break
        if not _cuda_dir:
            for _ver in ["12.9", "12.8", "12.6", "12.5", "12.4", "12.3", "12.2", "12.1", "12.0"]:
                _candidate = rf"C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v{_ver}\bin"
                if os.path.isfile(os.path.join(_candidate, "cudart64_12.dll")):
                    _cuda_dir = _candidate
                    break
    if _cuda_dir and os.path.isdir(_cuda_dir):
        _dll_dirs.append(_cuda_dir)
        print(f"[faster-whisper] CUDA DLL dir: {_cuda_dir}", file=sys.stderr, flush=True)

    for _d in _dll_dirs:
        try:
            os.add_dll_directory(_d)
        except OSError:
            pass
    if _dll_dirs:
        os.environ["PATH"] = ";".join(_dll_dirs) + ";" + os.environ.get("PATH", "")


def emit(obj):
    """JSON 한 줄 출력 (flush 즉시)."""
    print(json.dumps(obj, ensure_ascii=False), flush=True)


def emit_error(message):
    emit({"type": "error", "message": str(message)})


def detect_device(device, compute_type):
    """디바이스 사전 감지 — WhisperModel 내부 CUDA 초기화 시 네이티브 크래시 방지."""
    if device == "auto":
        try:
            import ctranslate2

            if ctranslate2.get_cuda_device_count() > 0:
                device = "cuda"
            else:
                device = "cpu"
                compute_type = "int8"
        except Exception:
            device = "cpu"
            compute_type = "int8"
    return device, compute_type


def load_model(model_name, device, compute_type):
    """WhisperModel을 로드하고 (model, device, use_vad)를 반환."""
    from faster_whisper import WhisperModel

    print(
        f"[faster-whisper] Loading model: {model_name} (device={device}, compute_type={compute_type})",
        file=sys.stderr,
        flush=True,
    )
    t0 = time.time()

    try:
        model = WhisperModel(model_name, device=device, compute_type=compute_type)
    except Exception as e:
        if device != "cpu":
            print(
                f"[faster-whisper] {device} failed ({e}), falling back to CPU",
                file=sys.stderr,
                flush=True,
            )
            model = WhisperModel(model_name, device="cpu", compute_type="int8")
        else:
            raise

    print(
        f"[faster-whisper] Model loaded in {time.time() - t0:.1f}s",
        file=sys.stderr,
        flush=True,
    )

    # VAD 필터: onnxruntime이 PyInstaller frozen 환경에서 crash하므로
    # frozen exe에서는 비활성화
    use_vad = not getattr(sys, "frozen", False)
    if use_vad:
        try:
            import onnxruntime  # noqa: F401
        except Exception:
            use_vad = False
            print("[faster-whisper] onnxruntime unavailable, VAD disabled", file=sys.stderr, flush=True)

    return model, use_vad


def transcribe_file(model, input_path, language, use_vad):
    """파일 하나를 인식하고 segment/result를 emit."""
    if not os.path.isfile(input_path):
        emit_error(f"Input file not found: {input_path}")
        return

    t1 = time.time()
    transcribe_kwargs = {
        "language": language,
        "beam_size": 5,
    }
    if use_vad:
        transcribe_kwargs["vad_filter"] = True
        transcribe_kwargs["vad_parameters"] = {"min_silence_duration_ms": 500}

    segments_iter, info = model.transcribe(input_path, **transcribe_kwargs)

    results = []
    for i, seg in enumerate(segments_iter):
        text = seg.text.strip()
        if not text:
            continue
        entry = {"start": round(seg.start, 2), "end": round(seg.end, 2), "text": text}
        results.append(entry)
        emit({"type": "segment", "index": i, "data": entry, "duration": round(info.duration, 1)})

    elapsed = time.time() - t1
    full_text = " ".join(r["text"] for r in results)

    print(
        f"[faster-whisper] Done: {len(results)} segments in {elapsed:.1f}s (audio: {info.duration:.1f}s, ratio: {info.duration / elapsed:.1f}x)",
        file=sys.stderr,
        flush=True,
    )

    emit(
        {
            "type": "result",
            "text": full_text,
            "segments": results,
            "duration": round(info.duration, 1),
            "elapsed": round(elapsed, 1),
        }
    )


def run_server(args):
    """상주 서버 모드: 모델을 한 번 로드하고 stdin에서 명령을 대기."""
    try:
        from faster_whisper import WhisperModel  # noqa: F401
    except ImportError as e:
        emit_error(f"faster-whisper not installed: {e}")
        sys.exit(1)

    device, compute_type = detect_device(args.device, args.compute_type)

    try:
        model, use_vad = load_model(args.model, device, compute_type)
    except Exception as e:
        emit_error(f"Failed to load model: {e}")
        sys.exit(1)

    emit({"type": "ready", "cuda": device == "cuda"})

    # stdin 명령 루프
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            cmd = json.loads(line)
        except json.JSONDecodeError:
            emit_error("Invalid JSON command")
            continue

        action = cmd.get("cmd")
        if action == "ping":
            emit({"type": "pong"})
        elif action == "shutdown":
            break
        elif action == "transcribe":
            input_path = cmd.get("input")
            language = cmd.get("language", "ko")
            if not input_path:
                emit_error("transcribe: missing 'input' field")
                continue
            try:
                transcribe_file(model, input_path, language, use_vad)
            except Exception as e:
                emit_error(str(e))
        else:
            emit_error(f"Unknown command: {action}")


def run_oneshot(args):
    """원샷 모드: 파일 하나를 인식하고 종료."""
    try:
        from faster_whisper import WhisperModel  # noqa: F401
    except ImportError as e:
        emit_error(f"faster-whisper not installed: {e}")
        sys.exit(1)

    # --check: 가용성 확인만
    if args.check:
        try:
            import ctranslate2

            cuda_available = ctranslate2.get_cuda_device_count() > 0
        except Exception:
            cuda_available = False
        emit({"type": "ready", "cuda": cuda_available})
        return

    if not args.input:
        emit_error("--input is required")
        sys.exit(1)

    if not os.path.isfile(args.input):
        emit_error(f"Input file not found: {args.input}")
        sys.exit(1)

    device, compute_type = detect_device(args.device, args.compute_type)

    try:
        model, use_vad = load_model(args.model, device, compute_type)
    except Exception as e:
        emit_error(f"Failed to load model: {e}")
        sys.exit(1)

    transcribe_file(model, args.input, args.language, use_vad)


def main():
    parser = argparse.ArgumentParser(description="faster-whisper STT bridge")
    parser.add_argument("--input", help="Audio file path")
    parser.add_argument("--language", default="ko")
    parser.add_argument("--model", default="large-v3")
    parser.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"])
    parser.add_argument("--compute-type", default="float16")
    parser.add_argument(
        "--check", action="store_true", help="Check availability and exit"
    )
    parser.add_argument(
        "--server", action="store_true", help="Run as persistent server (stdin commands)"
    )
    args = parser.parse_args()

    if args.server:
        run_server(args)
    else:
        run_oneshot(args)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        emit_error(str(e))
        sys.exit(1)
