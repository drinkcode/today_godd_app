/**
 * postinstall: sherpa-onnx-win-x64에서 불필요한 train DLL만 제거
 *
 * cuDNN train DLL은 추론(STT)에 불필요하므로 항상 삭제합니다.
 * CUDA 런타임 DLL은 유지 — 시스템 CUDA가 없는 사용자도 GPU 사용 가능하도록.
 */

const fs = require('fs');
const path = require('path');

const SHERPA_WIN_DIR = path.join(__dirname, '..', 'node_modules', 'sherpa-onnx-win-x64');

// 추론에 불필요한 train DLL만 삭제
const TRAIN_DLLS = [
  'cudnn_adv_train64_8.dll',
  'cudnn_cnn_train64_8.dll',
  'cudnn_ops_train64_8.dll',
];

if (!fs.existsSync(SHERPA_WIN_DIR)) {
  console.log('[strip-cuda] sherpa-onnx-win-x64 not found, skipping');
  process.exit(0);
}

let removed = 0;
let freedBytes = 0;

for (const dll of TRAIN_DLLS) {
  const dllPath = path.join(SHERPA_WIN_DIR, dll);
  if (fs.existsSync(dllPath)) {
    const size = fs.statSync(dllPath).size;
    fs.unlinkSync(dllPath);
    freedBytes += size;
    removed++;
    console.log('[strip-cuda] Removed train DLL: %s (%.1f MB)', dll, size / 1024 / 1024);
  }
}

if (removed > 0) {
  console.log('[strip-cuda] Removed %d train DLLs, freed %.0f MB', removed, freedBytes / 1024 / 1024);
} else {
  console.log('[strip-cuda] No train DLLs found (already stripped)');
}
