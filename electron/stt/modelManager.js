/**
 * STT 모델 다운로드 및 관리
 *
 * sherpa-onnx Whisper 모델을 다운로드하고
 * 로컬 캐시에서 관리합니다.
 */

const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');

// ── 모델 설정 ────────────────────────────────────────

const MODELS = {
  'whisper-large-v3': {
    name: 'sherpa-onnx-whisper-large-v3',
    files: [
      {
        name: 'large-v3-encoder.int8.onnx',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-large-v3/resolve/main/large-v3-encoder.int8.onnx',
        size: 766_671_985,
      },
      {
        name: 'large-v3-decoder.int8.onnx',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-large-v3/resolve/main/large-v3-decoder.int8.onnx',
        size: 1_008_265_203,
      },
      {
        name: 'large-v3-tokens.txt',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-large-v3/resolve/main/large-v3-tokens.txt',
        size: 816_730,
      },
    ],
  },
  'whisper-medium': {
    name: 'sherpa-onnx-whisper-medium',
    files: [
      {
        name: 'medium-encoder.int8.onnx',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-medium/resolve/main/medium-encoder.int8.onnx',
        size: 200_000_000,
      },
      {
        name: 'medium-decoder.int8.onnx',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-medium/resolve/main/medium-decoder.int8.onnx',
        size: 500_000_000,
      },
      {
        name: 'medium-tokens.txt',
        url: 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-medium/resolve/main/medium-tokens.txt',
        size: 800_000,
      },
    ],
  },
};

// Silero VAD 모델
const VAD_MODEL = {
  name: 'silero_vad.onnx',
  url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/silero_vad.onnx',
  size: 2_000_000,
};

function getModelsDir() {
  return path.join(app.getPath('userData'), 'models');
}

function getModelDir(modelName) {
  const model = MODELS[modelName];
  if (!model) throw new Error(`Unknown model: ${modelName}`);
  return path.join(getModelsDir(), model.name);
}

// ── 모델 상태 확인 ───────────────────────────────────

function checkModel(modelName) {
  console.log('[STT] checkModel:', modelName);
  const model = MODELS[modelName];
  if (!model) {
    console.log('[STT] Unknown model:', modelName);
    return { downloaded: false };
  }

  const modelDir = getModelDir(modelName);
  console.log('[STT] Model dir:', modelDir);

  for (const f of model.files) {
    const filePath = path.join(modelDir, f.name);
    const exists = fs.existsSync(filePath);
    if (exists) {
      const actualSize = fs.statSync(filePath).size;
      const sizeOk = !f.size || actualSize === f.size;
      console.log('[STT]   %s: EXISTS (%s MB)%s', f.name,
        (actualSize / 1024 / 1024).toFixed(1),
        sizeOk ? '' : ` *** SIZE MISMATCH (expected ${f.size}, got ${actualSize})`);
    } else {
      console.log('[STT]   %s: MISSING', f.name);
    }
  }

  const allValid = model.files.every(f => {
    const filePath = path.join(modelDir, f.name);
    if (!fs.existsSync(filePath)) return false;
    if (f.size && fs.statSync(filePath).size !== f.size) return false;
    return true;
  });

  // VAD 모델도 확인
  const vadPath = path.join(getModelsDir(), VAD_MODEL.name);
  const vadExists = fs.existsSync(vadPath);
  console.log('[STT]   VAD model: %s', vadExists ? 'EXISTS' : 'MISSING');

  const result = {
    downloaded: allValid && vadExists,
    path: allValid ? modelDir : undefined,
  };
  console.log('[STT] checkModel result:', JSON.stringify(result));
  return result;
}

// ── 다운로드 ─────────────────────────────────────────

function downloadFile(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    // 이어받기 지원
    let startByte = 0;
    const partialPath = destPath + '.partial';
    if (fs.existsSync(partialPath)) {
      startByte = fs.statSync(partialPath).size;
    }

    console.log('[STT] Downloading: %s → %s (resume from %d)', url, destPath, startByte);

    const doRequest = (requestUrl) => {
      const proto = requestUrl.startsWith('https') ? https : http;
      const headers = {};
      if (startByte > 0) headers['Range'] = `bytes=${startByte}-`;

      const req = proto.get(requestUrl, { headers }, (res) => {
        // 리다이렉트 처리
        if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307) {
          const redirectUrl = new URL(res.headers.location, requestUrl).href;
          console.log('[STT] Redirect %d → %s', res.statusCode, redirectUrl);
          doRequest(redirectUrl);
          return;
        }

        if (res.statusCode !== 200 && res.statusCode !== 206) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }

        const totalSize = startByte + parseInt(res.headers['content-length'] || '0', 10);
        let transferred = startByte;
        let lastTime = Date.now();
        let lastTransferred = startByte;

        const flags = res.statusCode === 206 ? 'a' : 'w';
        if (flags === 'w') startByte === 0; // reset
        const fileStream = fs.createWriteStream(partialPath, { flags });

        res.on('data', (chunk) => {
          transferred += chunk.length;
          const now = Date.now();
          const elapsed = (now - lastTime) / 1000;
          let speed = 0;
          if (elapsed > 0.5) {
            speed = (transferred - lastTransferred) / elapsed;
            lastTime = now;
            lastTransferred = transferred;
          }
          if (onProgress) {
            onProgress({
              percent: totalSize > 0 ? (transferred / totalSize) * 100 : 0,
              transferred,
              total: totalSize,
              speed,
            });
          }
        });

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fs.renameSync(partialPath, destPath);
          console.log('[STT] Download complete: %s', destPath);
          resolve();
        });

        fileStream.on('error', (err) => {
          console.error('[STT] Download stream error:', err.message);
          reject(err);
        });
      });

      req.on('error', (err) => {
        console.error('[STT] Download request error:', err.message);
        reject(err);
      });
    };

    doRequest(url);
  });
}

async function downloadModel(modelName, sendProgress) {
  console.log('[STT] downloadModel:', modelName);
  const model = MODELS[modelName];
  if (!model) throw new Error(`Unknown model: ${modelName}`);

  const modelDir = getModelDir(modelName);
  const totalFiles = model.files.length + 1; // +1 for VAD
  let completedFiles = 0;

  // 각 파일 다운로드
  for (const file of model.files) {
    const destPath = path.join(modelDir, file.name);
    if (fs.existsSync(destPath)) {
      const actualSize = fs.statSync(destPath).size;
      if (!file.size || actualSize === file.size) {
        completedFiles++;
        continue;
      }
      // 크기 불일치 — 손상된 파일 삭제 후 재다운로드
      console.log('[STT] Deleting corrupted file: %s (expected %d, got %d)', file.name, file.size, actualSize);
      fs.unlinkSync(destPath);
    }

    await downloadFile(file.url, destPath, (progress) => {
      const fileProgress = progress.percent / 100;
      const overallPercent = ((completedFiles + fileProgress) / totalFiles) * 100;
      if (sendProgress) {
        sendProgress({
          percent: overallPercent,
          transferred: progress.transferred,
          total: progress.total,
          speed: progress.speed,
        });
      }
    });
    completedFiles++;
  }

  // VAD 모델 다운로드
  const vadPath = path.join(getModelsDir(), VAD_MODEL.name);
  if (!fs.existsSync(vadPath)) {
    await downloadFile(VAD_MODEL.url, vadPath, (progress) => {
      const overallPercent = ((completedFiles + progress.percent / 100) / totalFiles) * 100;
      if (sendProgress) {
        sendProgress({
          percent: overallPercent,
          transferred: progress.transferred,
          total: progress.total,
          speed: progress.speed,
        });
      }
    });
  }

  return { success: true, path: modelDir };
}

function getModelPaths(modelName) {
  const model = MODELS[modelName];
  if (!model) throw new Error(`Unknown model: ${modelName}`);
  const modelDir = getModelDir(modelName);

  // 모델 파일명 패턴에서 prefix 추출
  const prefix = model.files[0].name.replace('-encoder.int8.onnx', '');

  return {
    encoder: path.join(modelDir, `${prefix}-encoder.int8.onnx`),
    decoder: path.join(modelDir, `${prefix}-decoder.int8.onnx`),
    tokens: path.join(modelDir, `${prefix}-tokens.txt`),
    vadModel: path.join(getModelsDir(), VAD_MODEL.name),
  };
}

module.exports = { checkModel, downloadModel, getModelPaths, MODELS };
