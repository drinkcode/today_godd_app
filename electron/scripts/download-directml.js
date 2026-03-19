/**
 * GPU DLL 다운로드 스크립트
 *
 * sherpa-onnx GitHub releases에서 CUDA 빌드를 다운로드하고
 * PyPI에서 CUDA 런타임 DLL을 다운로드하여
 * electron/stt/gpu/cuda/에 배치합니다.
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const VERSION = '1.12.29';
const GPU_BASE = path.join(__dirname, '..', 'stt', 'gpu');
const TEMP_DIR = path.join(GPU_BASE, '_temp');
const CUDA_DIR = path.join(GPU_BASE, 'cuda');

// ── 참고: CUDA 런타임 DLL은 더 이상 번들하지 않음 ──────
// 시스템에 설치된 CUDA Toolkit 11.x를 자동 감지합니다.
// (electron/stt/cudaDetect.js 참조)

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

function extractWheel(wheelPath, outputDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    console.log('Extracting wheel (ZIP)...');

    // PowerShell Expand-Archive로 wheel(ZIP) 추출
    const cmd = `Expand-Archive -Path '${wheelPath.replace(/'/g, "''")}' -DestinationPath '${outputDir.replace(/'/g, "''")}' -Force`;
    execFile('powershell', ['-NoProfile', '-Command', cmd], { timeout: 120000 }, (err) => {
      if (err) {
        console.error('Wheel extraction failed:', err.message);
        reject(err);
      } else {
        console.log('  Wheel extraction complete');
        resolve();
      }
    });
  });
}

function findFiles(dir, names) {
  const results = {};
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(results, findFiles(fullPath, names));
    } else if (names.includes(entry.name)) {
      results[entry.name] = fullPath;
    }
  }
  return results;
}

function findAllDlls(dir) {
  const results = {};
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(results, findAllDlls(fullPath));
    } else if (entry.name.endsWith('.dll')) {
      results[entry.name] = fullPath;
    }
  }
  return results;
}

function copyDlls(foundDlls, neededDlls, destDir) {
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  for (const dllName of neededDlls) {
    const srcPath = foundDlls[dllName];
    if (srcPath) {
      const destPath = path.join(destDir, dllName);
      fs.copyFileSync(srcPath, destPath);
      const size = (fs.statSync(destPath).size / 1024 / 1024).toFixed(1);
      console.log('  Copied: %s (%s MB)', dllName, size);
      count++;
    } else {
      console.warn('  WARNING: %s not found', dllName);
    }
  }
  return count;
}

function cleanup() {
  if (fs.existsSync(TEMP_DIR)) {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  }
}


// ── 메인 ─────────────────────────────────────────────

async function main() {
  console.log('=== sherpa-onnx GPU DLL Downloader ===');
  console.log('Version: %s', VERSION);

  console.log('CUDA runtime DLLs are no longer bundled.');
  console.log('System CUDA Toolkit 11.x will be detected automatically at runtime.');
  console.log('See electron/stt/cudaDetect.js for details.');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
