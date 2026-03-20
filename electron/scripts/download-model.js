#!/usr/bin/env node
/**
 * GGML 모델 다운로드 (개발 환경용)
 *
 * 사용법:
 *   node scripts/download-model.js [model-name]
 *
 * 기본: whisper-large-v3-turbo (q5_0, 574MB)
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MODELS = {
  'whisper-large-v3-turbo': {
    file: 'ggml-large-v3-turbo-q5_0.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin',
  },
  'whisper-large-v3': {
    file: 'ggml-large-v3-q5_0.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-q5_0.bin',
  },
};

const modelName = process.argv[2] || 'whisper-large-v3-turbo';
const model = MODELS[modelName];
if (!model) {
  console.error('Unknown model:', modelName);
  console.error('Available:', Object.keys(MODELS).join(', '));
  process.exit(1);
}

const modelsDir = path.join(__dirname, '..', 'stt-engine');
const dest = path.join(modelsDir, model.file);

if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });

if (fs.existsSync(dest)) {
  console.log('Model already exists:', dest);
  process.exit(0);
}

console.log('Downloading %s...', modelName);
console.log('URL: %s', model.url);

function download(url) {
  const proto = url.startsWith('https') ? https : http;
  proto.get(url, { headers: { 'User-Agent': 'whisper-dl/1.0' } }, (res) => {
    if ([301, 302, 307].includes(res.statusCode)) {
      download(new URL(res.headers.location, url).href);
      return;
    }
    if (res.statusCode !== 200) {
      console.error('HTTP %d', res.statusCode);
      process.exit(1);
    }

    const total = parseInt(res.headers['content-length'] || '0', 10);
    let downloaded = 0;
    let lastPct = 0;

    const file = fs.createWriteStream(dest + '.partial');
    res.on('data', (chunk) => {
      downloaded += chunk.length;
      const pct = Math.floor((downloaded / total) * 100);
      if (pct !== lastPct && pct % 5 === 0) {
        process.stdout.write('\r  ' + pct + '% (' + (downloaded / 1024 / 1024).toFixed(1) + ' MB)');
        lastPct = pct;
      }
    });
    res.pipe(file);
    file.on('finish', () => {
      fs.renameSync(dest + '.partial', dest);
      console.log('\nDone! Model saved to: %s', dest);
    });
    file.on('error', (err) => {
      console.error('Write error:', err.message);
      process.exit(1);
    });
  }).on('error', (err) => {
    console.error('Download error:', err.message);
    process.exit(1);
  });
}

download(model.url);
