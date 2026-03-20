/**
 * CUDA 자동 감지
 *
 * 시스템에 설치된 CUDA Toolkit 12.x/11.x를 감지합니다.
 * faster-whisper exe에 번들된 CUDA DLL과 별개로, 시스템 CUDA를 추가로 활용합니다.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

let _cached = null;

// CUDA 12.6 번들 기준 최소 드라이버 버전
const MIN_DRIVER_VERSION = 560;

/**
 * CUDA 런타임 DLL을 찾습니다.
 *
 * @returns {{ found: boolean, cudaBinPath: string|null, source: 'system'|null, version: string|null }}
 */
function detectSystemCuda() {
  if (_cached) return _cached;

  if (process.platform !== 'win32') {
    _cached = { found: false, cudaBinPath: null, source: null, version: null };
    return _cached;
  }

  console.log('[CUDA] Detecting system CUDA runtime...');

  let cudaBinPath = findCudaFromEnv() || findCudaFromRegistry() || findCudaFromDefaultPaths();

  if (cudaBinPath) {
    const version = extractVersion(cudaBinPath);
    console.log('[CUDA] Found system CUDA %s at: %s', version || 'unknown', cudaBinPath);
    _cached = { found: true, cudaBinPath, source: 'system', version };
    return _cached;
  }

  console.log('[CUDA] No system CUDA runtime found');
  _cached = { found: false, cudaBinPath: null, source: null, version: null };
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

// ── 드라이버 호환성 검증 ──────────────────────────────

/**
 * NVIDIA 드라이버가 번들 CUDA 12.6과 호환되는지 검증합니다.
 *
 * @param {{ driverVersion: string|null, gpus: Array, driverSufficient: boolean, error: string|null }} driverInfo
 * @returns {{ compatible: boolean, reason: string|null, recommendation: string|null }}
 */
function validateCudaCompatibility(driverInfo) {
  if (!driverInfo || driverInfo.error) {
    return {
      compatible: false,
      reason: driverInfo?.error || 'NVIDIA 드라이버 정보를 가져올 수 없습니다',
      recommendation: 'NVIDIA 드라이버를 설치하거나 업데이트하세요: https://www.nvidia.com/drivers',
    };
  }

  if (!driverInfo.driverVersion) {
    return {
      compatible: false,
      reason: 'NVIDIA 드라이버가 설치되지 않았습니다',
      recommendation: 'NVIDIA 드라이버를 설치하세요: https://www.nvidia.com/drivers',
    };
  }

  if (!driverInfo.driverSufficient) {
    return {
      compatible: false,
      reason: `드라이버 ${driverInfo.driverVersion}이(가) 너무 낡습니다 (최소 ${MIN_DRIVER_VERSION} 필요)`,
      recommendation: `NVIDIA 드라이버를 ${MIN_DRIVER_VERSION} 이상으로 업데이트하세요: https://www.nvidia.com/drivers`,
    };
  }

  return { compatible: true, reason: null, recommendation: null };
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

module.exports = { detectSystemCuda, validateCudaCompatibility };
