#!/usr/bin/env node
/**
 * whisper.cpp 엔진 바이너리 다운로드 (개발 환경용)
 *
 * 사용법:
 *   node scripts/download-engine.js [cpu|cuda]
 *
 * stt-engine/ 디렉토리에 whisper-cli, whisper-server 등을 다운로드합니다.
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ENGINE_VERSION = 'v1.8.4';

const VARIANTS = {
  cuda: {
    url: `https://github.com/ggml-org/whisper.cpp/releases/download/${ENGINE_VERSION}/whisper-cublas-12.4.0-bin-x64.zip`,
    name: 'whisper-cublas-12.4.0-bin-x64.zip',
  },
  cpu: {
    url: `https://github.com/ggml-org/whisper.cpp/releases/download/${ENGINE_VERSION}/whisper-blas-bin-x64.zip`,
    name: 'whisper-blas-bin-x64.zip',
  },
};

const variant = process.argv[2] || 'cpu';
const config = VARIANTS[variant];

if (!config) {
  console.error(`Unknown variant: ${variant}. Use "cpu" or "cuda".`);
  process.exit(1);
}

const engineDir = path.join(__dirname, '..', 'stt-engine');
const zipPath = path.join(engineDir, config.name);

if (!fs.existsSync(engineDir)) fs.mkdirSync(engineDir, { recursive: true });

// 이미 다운로드됨?
const cliName = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
if (fs.existsSync(path.join(engineDir, cliName))) {
  console.log('Engine already downloaded at %s', engineDir);
  process.exit(0);
}

console.log('Downloading whisper.cpp %s (%s variant)...', ENGINE_VERSION, variant);
console.log('URL: %s', config.url);

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const doRequest = (requestUrl) => {
      const proto = requestUrl.startsWith('https') ? https : http;
      proto.get(requestUrl, { headers: { 'User-Agent': 'whisper-cpp-download/1.0' } }, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307) {
          doRequest(new URL(res.headers.location, requestUrl).href);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }

        const total = parseInt(res.headers['content-length'] || '0', 10);
        let downloaded = 0;
        let lastPercent = 0;

        const file = fs.createWriteStream(dest);
        res.on('data', (chunk) => {
          downloaded += chunk.length;
          const percent = total > 0 ? Math.floor((downloaded / total) * 100) : 0;
          if (percent !== lastPercent && percent % 5 === 0) {
            process.stdout.write(`\r  ${percent}% (${(downloaded / 1024 / 1024).toFixed(1)} MB)`);
            lastPercent = percent;
          }
        });
        res.pipe(file);
        file.on('finish', () => {
          process.stdout.write('\n');
          resolve();
        });
        file.on('error', reject);
      }).on('error', reject);
    };
    doRequest(url);
  });
}

(async () => {
  try {
    await download(config.url, zipPath);
    console.log('Extracting...');

    if (process.platform === 'win32') {
      execSync(
        `powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${engineDir}' -Force"`,
        { timeout: 60000, stdio: 'inherit' }
      );
    } else {
      execSync(`unzip -o "${zipPath}" -d "${engineDir}"`, { timeout: 60000, stdio: 'inherit' });
    }

    fs.unlinkSync(zipPath);
    console.log('Done! Engine installed at: %s', engineDir);

    // 확인
    const files = fs.readdirSync(engineDir);
    console.log('Files:', files.join(', '));
  } catch (err) {
    console.error('Failed:', err.message);
    process.exit(1);
  }
})();
