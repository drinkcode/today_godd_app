/**
 * GPU 감지 유틸리티
 *
 * Windows에서 사용 가능한 GPU 목록을 조회합니다.
 * nvidia-smi를 통해 드라이버 버전, VRAM, Compute Capability를 확인합니다.
 */

const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const VIRTUAL_GPU_PATTERNS = [
  /virtual display/i,
  /parsec/i,
  /microsoft basic/i,
  /remote desktop/i,
  /microsoft remote/i,
];

function isRealGPU(name) {
  return !VIRTUAL_GPU_PATTERNS.some(p => p.test(name));
}

function listGPUs() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve([]);
      return;
    }

    execFile('wmic', ['path', 'win32_VideoController', 'get', 'Name,DeviceID', '/format:csv'],
      { timeout: 5000 }, (err, stdout) => {
        if (err) {
          console.error('[GPU] wmic error:', err.message);
          resolve([]);
          return;
        }

        const gpus = [];
        const lines = stdout.trim().split('\n').filter(l => l.trim());

        // CSV 형식: Node,DeviceID,Name
        // 첫 줄은 헤더
        for (let i = 1; i < lines.length; i++) {
          const parts = lines[i].trim().split(',');
          if (parts.length >= 3) {
            const name = parts.slice(2).join(',').trim();
            if (name && name !== 'Name' && isRealGPU(name)) {
              gpus.push({ id: gpus.length, name });
            }
          }
        }

        console.log('[GPU] Detected GPUs (filtered):', JSON.stringify(gpus));
        resolve(gpus);
      });
  });
}

// ── nvidia-smi 기반 드라이버/GPU 감지 ──────────────────

const MIN_DRIVER_FOR_CUDA_12_6 = 560;

let _driverCache = null;

/**
 * nvidia-smi 실행 경로를 찾습니다.
 * @returns {string|null}
 */
function findNvidiaSmi() {
  // 1. PATH에서 찾기 (대부분의 경우)
  const inPath = process.platform === 'win32' ? 'nvidia-smi.exe' : 'nvidia-smi';

  // 2. Windows 기본 경로들
  const candidates = [
    inPath,
    'C:\\Windows\\System32\\nvidia-smi.exe',
    'C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe',
  ];

  for (const candidate of candidates) {
    try {
      if (candidate === inPath || fs.existsSync(candidate)) return candidate;
    } catch {}
  }
  return inPath; // PATH에서 찾기 시도
}

/**
 * nvidia-smi를 통해 NVIDIA 드라이버 및 GPU 정보를 감지합니다.
 *
 * @returns {Promise<{
 *   driverVersion: string|null,
 *   gpus: Array<{name: string, vramMB: number|null, computeCap: string|null}>,
 *   driverSufficient: boolean,
 *   error: string|null
 * }>}
 */
function detectNvidiaDriver() {
  if (_driverCache) return Promise.resolve(_driverCache);

  const noDriver = { driverVersion: null, gpus: [], driverSufficient: false, error: null };

  if (process.platform !== 'win32') {
    _driverCache = { ...noDriver, error: 'Not Windows' };
    return Promise.resolve(_driverCache);
  }

  return new Promise((resolve) => {
    const smiPath = findNvidiaSmi();

    execFile(smiPath,
      ['--query-gpu=driver_version,name,memory.total,compute_cap', '--format=csv,noheader,nounits'],
      { timeout: 10000 },
      (err, stdout) => {
        if (err) {
          // --query-gpu 실패 시 기본 출력에서 드라이버 버전만 파싱
          return detectDriverFallback(smiPath, resolve, noDriver, err);
        }

        try {
          const gpus = [];
          let driverVersion = null;

          const lines = stdout.trim().split('\n').filter(l => l.trim());
          for (const line of lines) {
            const parts = line.split(',').map(s => s.trim());
            if (parts.length >= 4) {
              driverVersion = driverVersion || parts[0];
              gpus.push({
                name: parts[1],
                vramMB: parseInt(parts[2], 10) || null,
                computeCap: parts[3] || null,
              });
            }
          }

          const driverMajor = driverVersion ? parseFloat(driverVersion) : 0;
          _driverCache = {
            driverVersion,
            gpus,
            driverSufficient: driverMajor >= MIN_DRIVER_FOR_CUDA_12_6,
            error: null,
          };

          console.log('[GPU] nvidia-smi: driver=%s, GPUs=%s, sufficient=%s',
            driverVersion, JSON.stringify(gpus.map(g => `${g.name} (${g.computeCap})`)),
            _driverCache.driverSufficient);

          resolve(_driverCache);
        } catch (parseErr) {
          _driverCache = { ...noDriver, error: `Parse error: ${parseErr.message}` };
          resolve(_driverCache);
        }
      }
    );
  });
}

/**
 * --query-gpu 미지원 시 기본 nvidia-smi 출력에서 드라이버 버전만 추출
 */
function detectDriverFallback(smiPath, resolve, noDriver, originalErr) {
  execFile(smiPath, [], { timeout: 10000 }, (err2, stdout2) => {
    if (err2) {
      console.log('[GPU] nvidia-smi not available:', originalErr.message);
      _driverCache = { ...noDriver, error: 'nvidia-smi not found (NVIDIA driver not installed?)' };
      resolve(_driverCache);
      return;
    }

    // "Driver Version: 560.94" 패턴 파싱
    const match = stdout2.match(/Driver Version:\s*([\d.]+)/i);
    const driverVersion = match ? match[1] : null;
    const driverMajor = driverVersion ? parseFloat(driverVersion) : 0;

    _driverCache = {
      driverVersion,
      gpus: [], // 상세 GPU 정보 없음
      driverSufficient: driverMajor >= MIN_DRIVER_FOR_CUDA_12_6,
      error: driverVersion ? null : 'Could not parse driver version',
    };

    console.log('[GPU] nvidia-smi fallback: driver=%s, sufficient=%s',
      driverVersion, _driverCache.driverSufficient);

    resolve(_driverCache);
  });
}

module.exports = { listGPUs, detectNvidiaDriver };
