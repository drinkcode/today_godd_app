"""PyInstaller 빌드: faster-whisper standalone exe 생성.

Usage:
  cd electron
  pip install faster-whisper pyinstaller
  python scripts/build-stt-exe.py

Output:
  dist/faster-whisper-stt/  (onedir 빌드)
"""

import os
import sys
import subprocess

# electron/ 디렉토리에서 실행되어야 함
script_dir = os.path.dirname(os.path.abspath(__file__))
electron_dir = os.path.dirname(script_dir)
os.chdir(electron_dir)

print(f"[build] Working directory: {os.getcwd()}")
print(f"[build] Entry point: stt/faster_whisper_bridge.py")

# ctranslate2 4.6.0 고정 — 4.7.x는 PyInstaller frozen 환경에서 models.Whisper() segfault
print("[build] Installing ctranslate2==4.6.0 (4.7.x has PyInstaller regression)...")
subprocess.run(
    [sys.executable, "-m", "pip", "install", "ctranslate2==4.6.0"],
    check=True,
)

# CUDA 12.6 런타임 DLL 설치 (ctranslate2 GPU 연산에 필수)
# CUDA 12.6 호환 버전 고정 (드라이버 560+ 지원, 12.9.x는 드라이버 570+ 필요)
print("[build] Installing CUDA 12.6 runtime DLLs...")
subprocess.run(
    [
        sys.executable, "-m", "pip", "install",
        "nvidia-cublas-cu12==12.6.4.1",
        "nvidia-cuda-runtime-cu12==12.6.77",
        "nvidia-cufft-cu12==11.3.0.4",
        "nvidia-cudnn-cu12==9.5.1.17",
    ],
    check=True,
)

import PyInstaller.__main__

PyInstaller.__main__.run(
    [
        "stt/faster_whisper_bridge.py",
        "--name=faster-whisper-stt",
        "--onedir",
        "--console",
        "--noconfirm",
        "--collect-all=faster_whisper",
        "--collect-all=ctranslate2",
        "--hidden-import=huggingface_hub",
        "--hidden-import=av",
        # torch 완전 제외 — frozen 환경에서 c10.dll DllMain 초기화 실패 (WinError 1114)
        # faster-whisper 1.2.1 VAD는 onnxruntime 기반, ctranslate2도 torch 없이 동작
        "--exclude-module=torch",
        "--exclude-module=torchaudio",
        "--exclude-module=torchvision",
        # onnxruntime 제외 — frozen 환경에서 _pybind_state.pyd 로딩 시 access violation
        # VAD(silero-vad)는 onnxruntime 없이 비활성화되며, transcription은 정상 동작
        "--exclude-module=onnxruntime",
        # CUDA 12 런타임 DLL 번들 (GPU 추론 필수)
        "--collect-binaries=nvidia.cublas",
        "--collect-binaries=nvidia.cuda_runtime",
        "--collect-binaries=nvidia.cufft",
        "--collect-binaries=nvidia.cudnn",
        f"--distpath={os.path.join(electron_dir, 'dist')}",
        f"--workpath={os.path.join(electron_dir, 'build', 'pyinstaller')}",
        f"--specpath={os.path.join(electron_dir, 'build')}",
    ]
)

dist_dir = os.path.join(electron_dir, "dist", "faster-whisper-stt")
if os.path.isdir(dist_dir):
    # 네이티브 DLL을 _internal/ 루트에 복사
    # PyInstaller frozen 환경에서 os.add_dll_directory가 동작하지 않아
    # ctranslate2.dll과 같은 디렉토리에 CUDA/onnxruntime DLL이 있어야 LoadLibrary로 찾을 수 있음
    import shutil
    import glob

    internal_dir = os.path.join(dist_dir, "_internal")
    copied = 0

    # 1. nvidia CUDA DLL (cublas, cudart, cufft, cudnn)
    nvidia_dir = os.path.join(internal_dir, "nvidia")
    if os.path.isdir(nvidia_dir):
        for dll in glob.glob(os.path.join(nvidia_dir, "**", "*.dll"), recursive=True):
            dst = os.path.join(internal_dir, os.path.basename(dll))
            if not os.path.exists(dst):
                shutil.copy2(dll, dst)
                size_mb = os.path.getsize(dst) / 1024 / 1024
                print(f"[build] Copied to _internal/: {os.path.basename(dll)} ({size_mb:.1f} MB)")
                copied += 1

    # 2. onnxruntime DLL (VAD silero-vad에서 사용)
    onnxrt_capi = os.path.join(internal_dir, "onnxruntime", "capi")
    if os.path.isdir(onnxrt_capi):
        for dll in glob.glob(os.path.join(onnxrt_capi, "*.dll")):
            dst = os.path.join(internal_dir, os.path.basename(dll))
            if not os.path.exists(dst):
                shutil.copy2(dll, dst)
                size_mb = os.path.getsize(dst) / 1024 / 1024
                print(f"[build] Copied to _internal/: {os.path.basename(dll)} ({size_mb:.1f} MB)")
                copied += 1

    if copied:
        print(f"[build] {copied} native DLLs copied to _internal/ root")

    # 중복 제거: nvidia/ 원본 디렉토리 삭제 (DLLs은 이미 _internal/ 루트에 복사됨)
    if os.path.isdir(nvidia_dir):
        shutil.rmtree(nvidia_dir)
        print("[build] Removed duplicate nvidia/ dir (~1.7 GB saved)")

    # 디렉토리 크기 계산
    total_size = sum(
        os.path.getsize(os.path.join(dp, f))
        for dp, dn, filenames in os.walk(dist_dir)
        for f in filenames
    )
    print(f"\n[build] Success! Output: {dist_dir}")
    print(f"[build] Total size: {total_size / 1024 / 1024:.0f} MB")
    print(f"[build] Test: dist/faster-whisper-stt/faster-whisper-stt.exe --check")
else:
    print("[build] ERROR: dist directory not found", file=sys.stderr)
    sys.exit(1)
