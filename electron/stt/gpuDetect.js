/**
 * GPU 감지 유틸리티
 *
 * Windows에서 사용 가능한 GPU 목록을 조회합니다.
 * DirectML은 모든 DirectX 12 호환 GPU에서 작동합니다.
 */

const { execFile } = require('child_process');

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

module.exports = { listGPUs };
