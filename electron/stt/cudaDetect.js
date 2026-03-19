/**
 * CUDA 자동 감지
 *
 * 1. 시스템에 설치된 CUDA Toolkit 11.x를 감지
 * 2. sherpa-onnx-win-x64 패키지 내 번들 CUDA DLL 감지
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

let _cached = null;

/**
 * CUDA 런타임 DLL을 찾습니다.
 *
 * @returns {{ found: boolean, cudaBinPath: string|null, source: 'system'|'bundled'|null, version: string|null, hasCudnn: boolean }}
 */
function detectSystemCuda() {
  if (_cached) return _cached;

  if (process.platform !== 'win32') {
    _cached = { found: false, cudaBinPath: null, source: null, version: null, hasCudnn: false };
    return _cached;
  }

  console.log('[CUDA] Detecting CUDA runtime...');

  // 1. 시스템 CUDA 확인 (우선순위 높음 — 최신 버전일 가능성)
  // CUDA 12 우선 탐색, CUDA 11 호환 유지
  let cudaBinPath = findCudaFromEnv() || findCudaFromRegistry() || findCudaFromDefaultPaths();

  if (cudaBinPath) {
    const version = extractVersion(cudaBinPath);
    const hasCudnn = fs.existsSync(path.join(cudaBinPath, 'cudnn64_9.dll'))
                  || fs.existsSync(path.join(cudaBinPath, 'cudnn64_8.dll'));
    console.log('[CUDA] Found system CUDA %s at: %s (cuDNN: %s)', version || 'unknown', cudaBinPath, hasCudnn ? 'yes' : 'no');
    _cached = { found: true, cudaBinPath, source: 'system', version, hasCudnn };
    return _cached;
  }

  // 2. 번들 CUDA 확인 (sherpa-onnx-win-x64 패키지 내)
  const bundledPath = findBundledCuda();
  if (bundledPath) {
    const hasCudnn = fs.existsSync(path.join(bundledPath, 'cudnn64_9.dll'))
                  || fs.existsSync(path.join(bundledPath, 'cudnn64_8.dll'));
    console.log('[CUDA] Found bundled CUDA in sherpa-onnx-win-x64 (cuDNN 9: %s)',
      fs.existsSync(path.join(bundledPath, 'cudnn64_9.dll')) ? 'yes' : 'no');
    // GPU 빌드가 설치되었지만 cuDNN 9가 없으면 경고
    if (fs.existsSync(path.join(bundledPath, 'onnxruntime_providers_cuda.dll'))
        && !fs.existsSync(path.join(bundledPath, 'cudnn64_9.dll'))) {
      console.warn('[CUDA] GPU build detected but cuDNN 9 missing! Run: cd electron && node scripts/setup-gpu.js');
    }
    // cuDNN 9 서브 DLL을 application directory에 하드링크 (DLL 검색 경로 확보)
    ensureCudaDllsAccessible(bundledPath);
    _cached = { found: true, cudaBinPath: bundledPath, source: 'bundled', version: null, hasCudnn };
    return _cached;
  }

  console.log('[CUDA] No CUDA runtime found (system or bundled)');
  _cached = { found: false, cudaBinPath: null, source: null, version: null, hasCudnn: false };
  return _cached;
}

// ── 시스템 CUDA 감지 ──────────────────────────────────

function findCudaFromEnv() {
  // CUDA 12 우선, 11 호환 (CUDA_PATH_V12_*, CUDA_PATH_V11_*)
  for (const prefix of [/^CUDA_PATH_V12_/i, /^CUDA_PATH_V11_/i]) {
    for (const [key, val] of Object.entries(process.env)) {
      if (prefix.test(key) && val) {
        const binPath = path.join(val, 'bin');
        if (hasCudaRuntime(binPath)) {
          console.log('[CUDA] Found via env %s', key);
          return binPath;
        }
      }
    }
  }

  const cudaPath = process.env.CUDA_PATH;
  if (cudaPath) {
    const binPath = path.join(cudaPath, 'bin');
    if (hasCudaRuntime(binPath)) {
      console.log('[CUDA] Found via CUDA_PATH');
      return binPath;
    }
  }

  return null;
}

function findCudaFromRegistry() {
  try {
    const output = execFileSync('reg', [
      'query',
      'HKLM\\SOFTWARE\\NVIDIA Corporation\\GPU Computing Toolkit\\CUDA',
      '/s', '/v', 'InstallDir',
    ], { timeout: 5000, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] });

    const lines = output.split('\n');
    // CUDA 12 우선, 11 호환
    for (const pattern of [/\\v12\.\d/i, /\\v11\.\d/i]) {
      for (let i = 0; i < lines.length; i++) {
        if (pattern.test(lines[i].trim())) {
          for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
            const match = lines[j].match(/InstallDir\s+REG_SZ\s+(.+)/i);
            if (match) {
              const binPath = path.join(match[1].trim(), 'bin');
              if (hasCudaRuntime(binPath)) {
                console.log('[CUDA] Found via registry');
                return binPath;
              }
            }
          }
        }
      }
    }
  } catch {
    // 레지스트리 조회 실패
  }
  return null;
}

function findCudaFromDefaultPaths() {
  const baseDirs = [
    'C:\\Program Files\\NVIDIA GPU Computing Toolkit\\CUDA',
    'C:\\CUDA',
  ];

  for (const baseDir of baseDirs) {
    if (!fs.existsSync(baseDir)) continue;
    try {
      // CUDA 12 우선, 11 호환
      const cudaDirs = fs.readdirSync(baseDir, { withFileTypes: true })
        .filter(e => e.isDirectory() && /^v1[12]\.\d+$/i.test(e.name))
        .map(e => e.name)
        .sort()
        .reverse(); // v12.x가 v11.x보다 앞에 옴

      for (const dir of cudaDirs) {
        const binPath = path.join(baseDir, dir, 'bin');
        if (hasCudaRuntime(binPath)) return binPath;
      }
    } catch {
      // 디렉토리 읽기 실패
    }
  }
  return null;
}

// ── 번들 CUDA 감지 ────────────────────────────────────

function findBundledCuda() {
  // sherpa-onnx-win-x64 패키지 내 CUDA DLL 확인
  const candidates = [
    path.join(__dirname, '..', 'node_modules', 'sherpa-onnx-win-x64'),
  ];

  for (const dir of candidates) {
    // asar 경로를 unpacked 경로로 변환 (OS DLL 로더는 asar 가상 경로를 인식 못함)
    const realDir = dir.replace(/app\.asar([\/\\])/, 'app.asar.unpacked$1');
    if (hasCudaRuntime(realDir)) return realDir;
    // 원본 경로도 시도 (개발 환경에서는 asar 경로가 아님)
    if (realDir !== dir && hasCudaRuntime(dir)) return dir;
  }
  return null;
}

// ── DLL 검색 경로 확보 ───────────────────────────────

/**
 * cuDNN 9 서브 DLL을 electron.exe 디렉토리에 하드링크.
 *
 * cudnn64_9.dll은 264KB 스텁으로, 런타임에 cudnn_ops64_9.dll 등을
 * LoadLibrary()로 동적 로딩함. 이때 LOAD_WITH_ALTERED_SEARCH_PATH 없이
 * 호출되므로 application directory(electron.exe 위치)에 있어야 찾을 수 있음.
 * 하드링크는 디스크 추가 사용 0, NTFS에서 관리자 불필요.
 */
function ensureCudaDllsAccessible(cudaBinPath) {
  if (process.platform !== 'win32') return;

  const appDir = path.dirname(process.execPath);

  // cudnn64_9.dll이 런타임에 동적 로딩하는 서브 DLL 목록
  const dllsToLink = [
    'cudnn_graph64_9.dll',
    'cudnn_ops64_9.dll',
    'cudnn_cnn64_9.dll',
    'cudnn_adv64_9.dll',
    'cudnn_heuristic64_9.dll',
    'cudnn_engines_precompiled64_9.dll',
    'cudnn_engines_runtime_compiled64_9.dll',
  ];

  let linked = 0;
  for (const dll of dllsToLink) {
    const src = path.join(cudaBinPath, dll);
    const dst = path.join(appDir, dll);
    if (!fs.existsSync(src) || fs.existsSync(dst)) continue;
    try {
      fs.linkSync(src, dst);
      linked++;
    } catch (e) {
      console.warn('[CUDA] Hard link failed for %s: %s', dll, e.message);
    }
  }
  if (linked > 0) {
    console.log('[CUDA] Created %d hard links in %s', linked, appDir);
  }
}

// ── 유틸 ──────────────────────────────────────────────

function hasCudaRuntime(dirPath) {
  return fs.existsSync(path.join(dirPath, 'cudart64_12.dll'))
      || fs.existsSync(path.join(dirPath, 'cudart64_110.dll'));
}

function extractVersion(binPath) {
  const match = binPath.match(/v(1[12]\.\d+)/i);
  return match ? match[1] : null;
}

module.exports = { detectSystemCuda };
