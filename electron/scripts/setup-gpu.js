/**
 * GPU 빌드 설치 스크립트
 *
 * sherpa-onnx GitHub releases에서 CUDA 12 + cuDNN 9 빌드를 다운로드하여
 * node_modules/sherpa-onnx-win-x64/ 에 GPU 지원 DLL을 설치합니다.
 *
 * 사용법: node scripts/setup-gpu.js
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const VERSION = '1.12.29';
const TEMP_DIR = path.join(__dirname, '..', 'stt', 'gpu', '_temp');

// sherpa-onnx GPU 빌드 (CUDA 12 + cuDNN 9 요구)
const SHERPA_CUDA_URL = `https://github.com/k2-fsa/sherpa-onnx/releases/download/v${VERSION}/sherpa-onnx-v${VERSION}-cuda-12.x-cudnn-9.x-win-x64-cuda.tar.bz2`;

// GPU 빌드에서 교체할 DLL 목록
const GPU_DLLS = [
  'sherpa-onnx-c-api.dll',
  'sherpa-onnx-cxx-api.dll',
  'onnxruntime.dll',
  'onnxruntime_providers_shared.dll',
  'onnxruntime_providers_cuda.dll',
];

// CUDA 12 + cuDNN 9 런타임 DLL (PyPI nvidia packages)
const CUDA_RUNTIME_PACKAGES = [
  {
    name: 'nvidia-cuda-runtime-cu12',
    url: 'https://files.pythonhosted.org/packages/59/df/e7c3a360be4f7b93cee39271b792669baeb3846c58a4df6dfcf187a7ffab/nvidia_cuda_runtime_cu12-12.9.79-py3-none-win_amd64.whl',
    dlls: ['cudart64_12.dll'],
  },
  {
    name: 'nvidia-cublas-cu12',
    url: 'https://files.pythonhosted.org/packages/45/a1/a17fade6567c57452cfc8f967a40d1035bb9301db52f27808167fbb2be2f/nvidia_cublas_cu12-12.9.1.4-py3-none-win_amd64.whl',
    dlls: ['cublas64_12.dll', 'cublasLt64_12.dll'],
  },
  {
    name: 'nvidia-cufft-cu12',
    url: 'https://files.pythonhosted.org/packages/20/ee/29955203338515b940bd4f60ffdbc073428f25ef9bfbce44c9a066aedc5c/nvidia_cufft_cu12-11.4.1.4-py3-none-win_amd64.whl',
    dlls: ['cufft64_11.dll'],
  },
  {
    name: 'nvidia-cudnn-cu12',
    url: 'https://files.pythonhosted.org/packages/fe/ee/45ecd276f6ef2947d713e8c1a5232e55a15d727a44860aff8fc9c7c82d12/nvidia_cudnn_cu12-9.20.0.48-py3-none-win_amd64.whl',
    dlls: [], // 모든 DLL 복사
    checkDll: 'cudnn64_9.dll',
  },
];

function getSherpaWinx64Dir() {
  try {
    return path.dirname(require.resolve('sherpa-onnx-win-x64/package.json'));
  } catch {
    return null;
  }
}

// ── 다운로드 유틸 ────────────────────────────────────

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    console.log('Downloading: %s', url);

    const doRequest = (requestUrl) => {
      const proto = requestUrl.startsWith('https') ? https : http;
      proto.get(requestUrl, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307) {
          const redirectUrl = new URL(res.headers.location, requestUrl).href;
          doRequest(redirectUrl);
          return;
        }

        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${requestUrl}`));
          return;
        }

        const totalSize = parseInt(res.headers['content-length'] || '0', 10);
        let downloaded = 0;
        let lastPercent = 0;

        const fileStream = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          downloaded += chunk.length;
          if (totalSize > 0) {
            const percent = Math.floor((downloaded / totalSize) * 100);
            if (percent >= lastPercent + 2) {
              process.stdout.write(`\r  Progress: ${percent}% (${(downloaded / 1024 / 1024).toFixed(1)} / ${(totalSize / 1024 / 1024).toFixed(1)} MB)`);
              lastPercent = percent;
            }
          }
        });

        res.pipe(fileStream);
        fileStream.on('finish', () => {
          console.log('\n  Download complete');
          resolve();
        });
        fileStream.on('error', reject);
      }).on('error', reject);
    };

    doRequest(url);
  });
}

function extractTarBz2(archivePath, outputDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    console.log('Extracting tar.bz2...');

    const archive = archivePath.replace(/\\/g, '/');
    const outDir = outputDir.replace(/\\/g, '/');

    execFile('tar', ['--force-local', '-xjf', archive, '-C', outDir], (err) => {
      if (err) {
        console.error('tar extraction failed:', err.message);
        reject(err);
      } else {
        console.log('  Extraction complete');
        resolve();
      }
    });
  });
}

function findDllsRecursive(dir) {
  const results = {};
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(results, findDllsRecursive(fullPath));
    } else if (entry.name.endsWith('.dll')) {
      results[entry.name] = fullPath;
    }
  }
  return results;
}

function extractWheel(wheelPath, outputDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    console.log('  Extracting wheel...');

    const cmd = `Expand-Archive -Path '${wheelPath.replace(/'/g, "''")}' -DestinationPath '${outputDir.replace(/'/g, "''")}' -Force`;
    execFile('powershell', ['-NoProfile', '-Command', cmd], { timeout: 120000 }, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function findNamedFiles(dir, names) {
  const results = {};
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(results, findNamedFiles(fullPath, names));
    } else if (names.includes(entry.name)) {
      results[entry.name] = fullPath;
    }
  }
  return results;
}

function cleanup() {
  if (fs.existsSync(TEMP_DIR)) {
    console.log('Cleaning up temp files...');
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  }
}

// ── 메인 ─────────────────────────────────────────────

async function main() {
  console.log('=== sherpa-onnx GPU Setup (CUDA 12 + cuDNN 9) ===');
  console.log('Version: %s\n', VERSION);

  // 1. sherpa-onnx-win-x64 디렉토리 확인
  const winx64Dir = getSherpaWinx64Dir();
  if (!winx64Dir) {
    console.error('ERROR: sherpa-onnx-win-x64 not found in node_modules.');
    console.error('Run "yarn install" first.');
    process.exit(1);
  }
  console.log('Target: %s\n', winx64Dir);

  // 2. sherpa-onnx GPU 빌드 설치 여부 확인
  let sherpaGpuInstalled = false;
  const providerDll = path.join(winx64Dir, 'onnxruntime_providers_cuda.dll');
  if (fs.existsSync(providerDll)) {
    const size = fs.statSync(providerDll).size;
    if (size > 100 * 1024 * 1024) { // 100MB 이상이면 실제 GPU 빌드
      console.log('sherpa-onnx GPU build already installed (%s MB)',
        (size / 1024 / 1024).toFixed(1));
      sherpaGpuInstalled = true;
    }
  }

  // 3. sherpa-onnx GPU 빌드 다운로드 및 설치
  if (!sherpaGpuInstalled) {
    console.log('\n=== sherpa-onnx GPU Build ===');
    const archivePath = path.join(TEMP_DIR, `sherpa-onnx-cuda12-${VERSION}.tar.bz2`);
    if (!fs.existsSync(archivePath)) {
      await downloadFile(SHERPA_CUDA_URL, archivePath);
    } else {
      console.log('Archive already downloaded, reusing');
    }

    const extractDir = path.join(TEMP_DIR, 'extracted');
    await extractTarBz2(archivePath, extractDir);

    const allDlls = findDllsRecursive(extractDir);
    console.log('\nFound %d DLLs in GPU build:', Object.keys(allDlls).length);

    console.log('\n--- Copying GPU DLLs ---');
    let copied = 0;
    for (const dll of GPU_DLLS) {
      const srcPath = allDlls[dll];
      if (srcPath) {
        const destPath = path.join(winx64Dir, dll);
        fs.copyFileSync(srcPath, destPath);
        const size = (fs.statSync(destPath).size / 1024 / 1024).toFixed(1);
        console.log('  Replaced: %s (%s MB)', dll, size);
        copied++;
      } else {
        console.warn('  WARNING: %s not found in GPU build', dll);
      }
    }
    console.log('\n%d sherpa-onnx GPU DLLs installed', copied);
  }

  // 7. CUDA 12 + cuDNN 9 런타임 DLL 다운로드
  console.log('\n=== CUDA 12 + cuDNN 9 Runtime DLLs ===');

  for (const pkg of CUDA_RUNTIME_PACKAGES) {
    const checkDll = pkg.checkDll || (pkg.dlls.length > 0 ? pkg.dlls[0] : null);
    if (checkDll && fs.existsSync(path.join(winx64Dir, checkDll))) {
      console.log('\n%s: already present (%s), skipping', pkg.name, checkDll);
      continue;
    }

    console.log('\n--- %s ---', pkg.name);
    const wheelFileName = pkg.url.split('/').pop();
    const wheelPath = path.join(TEMP_DIR, wheelFileName);
    const wheelExtractDir = path.join(TEMP_DIR, pkg.name);

    if (!fs.existsSync(wheelPath)) {
      await downloadFile(pkg.url, wheelPath);
    }
    await extractWheel(wheelPath, wheelExtractDir);

    if (pkg.dlls.length > 0) {
      const found = findNamedFiles(wheelExtractDir, pkg.dlls);
      for (const dll of pkg.dlls) {
        if (found[dll]) {
          fs.copyFileSync(found[dll], path.join(winx64Dir, dll));
          const size = (fs.statSync(path.join(winx64Dir, dll)).size / 1024 / 1024).toFixed(1);
          console.log('  Copied: %s (%s MB)', dll, size);
        } else {
          console.warn('  WARNING: %s not found', dll);
        }
      }
    } else {
      // 모든 DLL 복사
      const allFound = findDllsRecursive(wheelExtractDir);
      for (const [name, srcPath] of Object.entries(allFound)) {
        fs.copyFileSync(srcPath, path.join(winx64Dir, name));
        const size = (fs.statSync(path.join(winx64Dir, name)).size / 1024 / 1024).toFixed(1);
        console.log('  Copied: %s (%s MB)', name, size);
      }
    }
  }

  // 8. 정리
  cleanup();

  // 9. 최종 확인
  console.log('\n=== Verification ===');
  for (const dll of GPU_DLLS) {
    const p = path.join(winx64Dir, dll);
    if (fs.existsSync(p)) {
      const size = (fs.statSync(p).size / 1024 / 1024).toFixed(1);
      console.log('  OK: %s (%s MB)', dll, size);
    } else {
      console.log('  MISSING: %s', dll);
    }
  }

  console.log('\nGPU setup complete! Run "yarn start" to test.');
}

main().catch((err) => {
  console.error('\nFatal error:', err.message);
  console.log('Temp files preserved in %s for retry.', TEMP_DIR);
  process.exit(1);
});
