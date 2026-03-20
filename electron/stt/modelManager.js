/**
 * STT 모델 및 엔진 다운로드 관리
 *
 * whisper.cpp GGML 모델과 엔진 바이너리를 다운로드하고
 * 로컬 캐시에서 관리합니다.
 */

const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const { execSync } = require('child_process');

// ── 모델 설정 ────────────────────────────────────────

const MODELS = {
  'whisper-large-v3-turbo': {
    name: 'ggml-large-v3-turbo.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin',
    size: 1_624_592_538,
  },
  'whisper-large-v3': {
    name: 'ggml-large-v3-q5_0.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-q5_0.bin',
    size: 1_133_609_280,
  },
  'whisper-medium': {
    name: 'ggml-medium-q5_0.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium-q5_0.bin',
    size: 539_212_608,
  },
};

const DEFAULT_MODEL = 'whisper-large-v3-turbo';

// ── 엔진 바이너리 설정 ──────────────────────────────

const ENGINE_VERSION = 'v1.8.4';
const ENGINE_VARIANTS = {
  cuda: {
    url: `https://github.com/ggml-org/whisper.cpp/releases/download/${ENGINE_VERSION}/whisper-cublas-12.4.0-bin-x64.zip`,
    name: 'whisper-cublas-12.4.0-bin-x64.zip',
  },
  cpu: {
    url: `https://github.com/ggml-org/whisper.cpp/releases/download/${ENGINE_VERSION}/whisper-blas-bin-x64.zip`,
    name: 'whisper-blas-bin-x64.zip',
  },
};

// ── 경로 ──────────────────────────────────────────

function getModelsDir() {
  return path.join(app.getPath('userData'), 'models');
}

function getEngineDir() {
  return path.join(app.getPath('userData'), 'stt-engine');
}

function getModelPath(modelName) {
  const model = MODELS[modelName || DEFAULT_MODEL];
  if (!model) throw new Error(`Unknown model: ${modelName}`);

  // 1. 개발 환경: stt-engine/ 디렉토리
  const devPath = path.join(__dirname, '..', 'stt-engine', model.name);
  if (fs.existsSync(devPath)) return devPath;

  // 2. extraResources (패키지 빌드)
  if (process.resourcesPath) {
    const resPath = path.join(process.resourcesPath, 'whisper-cpp', model.name);
    if (fs.existsSync(resPath)) return resPath;
  }

  // 3. userData/models/ (프로덕션 다운로드 위치)
  try {
    const userPath = path.join(getModelsDir(), model.name);
    if (fs.existsSync(userPath)) return userPath;
    return userPath; // 기본값 (아직 다운로드 안 됨)
  } catch {
    return devPath; // Electron 없는 환경 fallback
  }
}

// ── 모델 상태 확인 ───────────────────────────────────

function checkModel(modelName) {
  const name = modelName || DEFAULT_MODEL;
  console.log('[STT] checkModel:', name);

  const model = MODELS[name];
  if (!model) {
    console.log('[STT] Unknown model:', name);
    return { downloaded: false };
  }

  // getModelPath()와 동일한 경로에서 모델 탐색
  const modelPath = getModelPath(name);
  const exists = fs.existsSync(modelPath);

  if (exists) {
    const actualSize = fs.statSync(modelPath).size;
    // 100MB 이상이면 유효한 모델로 간주 (양자화/비양자화 모두 허용)
    const sizeOk = actualSize > 100_000_000;
    console.log('[STT]   %s: EXISTS (%s MB)%s', model.name,
      (actualSize / 1024 / 1024).toFixed(1),
      sizeOk ? '' : ' *** TOO SMALL');

    if (!sizeOk) {
      return { downloaded: false };
    }
  } else {
    console.log('[STT]   %s: MISSING (checked: %s)', model.name, modelPath);
    return { downloaded: false };
  }

  // 엔진 바이너리 확인 (whisperCpp.js와 동일한 경로 탐색)
  const cliName = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  const engineCandidates = [];
  try {
    const engineDir = getEngineDir();
    engineCandidates.push(path.join(engineDir, cliName));
    engineCandidates.push(path.join(engineDir, 'Release', cliName));
  } catch {}
  if (process.resourcesPath) {
    engineCandidates.push(path.join(process.resourcesPath, 'whisper-cpp', cliName));
    engineCandidates.push(path.join(process.resourcesPath, 'whisper-cpp', 'Release', cliName));
  }
  const devEngine = path.join(__dirname, '..', 'stt-engine');
  engineCandidates.push(path.join(devEngine, cliName));
  engineCandidates.push(path.join(devEngine, 'Release', cliName));

  const engineExists = engineCandidates.some(p => fs.existsSync(p));
  console.log('[STT]   Engine (%s): %s', cliName, engineExists ? 'EXISTS' : 'MISSING');

  const result = {
    downloaded: exists && engineExists,
    modelDownloaded: exists,
    engineDownloaded: engineExists,
    path: modelPath,
  };
  console.log('[STT] checkModel result:', JSON.stringify(result));
  return result;
}

// ── 다운로드 유틸 ───────────────────────────────────

function downloadFile(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    let startByte = 0;
    const partialPath = destPath + '.partial';
    if (fs.existsSync(partialPath)) {
      startByte = fs.statSync(partialPath).size;
    }

    console.log('[STT] Downloading: %s → %s (resume from %d)', url, destPath, startByte);

    const doRequest = (requestUrl) => {
      const proto = requestUrl.startsWith('https') ? https : http;
      const headers = { 'User-Agent': 'whisper-cpp-electron/1.0' };
      if (startByte > 0) headers['Range'] = `bytes=${startByte}-`;

      const req = proto.get(requestUrl, { headers }, (res) => {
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

// ── 엔진 다운로드 + ZIP 추출 ────────────────────────

async function downloadEngine(variant, sendProgress) {
  const engineVariant = ENGINE_VARIANTS[variant || 'cpu'];
  if (!engineVariant) throw new Error(`Unknown engine variant: ${variant}`);

  const engineDir = getEngineDir();
  if (!fs.existsSync(engineDir)) fs.mkdirSync(engineDir, { recursive: true });

  const zipPath = path.join(engineDir, engineVariant.name);

  // 이미 추출된 경우 스킵
  const cliName = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  if (fs.existsSync(path.join(engineDir, cliName)) ||
      fs.existsSync(path.join(engineDir, 'Release', cliName))) {
    console.log('[STT] Engine already exists, skipping download');
    return { success: true, path: engineDir };
  }

  // ZIP 다운로드
  await downloadFile(engineVariant.url, zipPath, (progress) => {
    if (sendProgress) {
      sendProgress({
        percent: progress.percent * 0.9, // 90%까지는 다운로드, 나머지 10%는 추출
        transferred: progress.transferred,
        total: progress.total,
        speed: progress.speed,
        stage: 'downloading_engine',
      });
    }
  });

  // ZIP 추출
  console.log('[STT] Extracting engine ZIP: %s', zipPath);
  if (sendProgress) {
    sendProgress({ percent: 90, stage: 'extracting_engine' });
  }

  try {
    if (process.platform === 'win32') {
      execSync(
        `powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${engineDir}' -Force"`,
        { timeout: 60000, stdio: 'pipe' }
      );
    } else {
      execSync(`unzip -o "${zipPath}" -d "${engineDir}"`, { timeout: 60000, stdio: 'pipe' });
    }
  } catch (err) {
    throw new Error(`Failed to extract engine ZIP: ${err.message}`);
  }

  // ZIP 파일 삭제
  try { fs.unlinkSync(zipPath); } catch {}

  if (sendProgress) {
    sendProgress({ percent: 100, stage: 'done' });
  }

  console.log('[STT] Engine extracted to: %s', engineDir);
  return { success: true, path: engineDir };
}

// ── 모델 + 엔진 다운로드 ────────────────────────────

async function downloadModel(modelName, sendProgress) {
  const name = modelName || DEFAULT_MODEL;
  console.log('[STT] downloadModel:', name);

  const model = MODELS[name];
  if (!model) throw new Error(`Unknown model: ${name}`);

  const modelsDir = getModelsDir();
  if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });

  const modelPath = path.join(modelsDir, model.name);
  const cliName = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  const engineDir2 = getEngineDir();
  const engineExists = fs.existsSync(path.join(engineDir2, cliName)) ||
                       fs.existsSync(path.join(engineDir2, 'Release', cliName));
  const modelExists = fs.existsSync(modelPath) && (!model.size || fs.statSync(modelPath).size === model.size);

  // 총 단계: 모델 + 엔진
  const steps = [];
  if (!modelExists) steps.push('model');
  if (!engineExists) steps.push('engine');

  if (steps.length === 0) {
    console.log('[STT] Everything already downloaded');
    return { success: true, path: modelPath };
  }

  const totalSteps = steps.length;
  let completedSteps = 0;

  // 1. 모델 다운로드
  if (!modelExists) {
    if (fs.existsSync(modelPath)) {
      console.log('[STT] Deleting corrupted model file');
      fs.unlinkSync(modelPath);
    }
    await downloadFile(model.url, modelPath, (progress) => {
      const stepProgress = progress.percent / 100;
      const overallPercent = ((completedSteps + stepProgress) / totalSteps) * 100;
      if (sendProgress) {
        sendProgress({
          percent: overallPercent,
          transferred: progress.transferred,
          total: progress.total,
          speed: progress.speed,
          stage: 'downloading_model',
        });
      }
    });
    completedSteps++;
  }

  // 2. 엔진 다운로드
  if (!engineExists) {
    // GPU 감지하여 CUDA/CPU 선택
    let variant = 'cpu';
    try {
      const { detectNvidiaDriver } = require('./gpuDetect');
      const driverInfo = await detectNvidiaDriver();
      if (driverInfo.driverVersion && driverInfo.driverSufficient) {
        variant = 'cuda';
        console.log('[STT] NVIDIA GPU detected (driver %s), downloading CUDA variant', driverInfo.driverVersion);
      }
    } catch {
      console.log('[STT] GPU detection failed, using CPU variant');
    }

    await downloadEngine(variant, (progress) => {
      const stepFraction = (progress.percent || 0) / 100;
      const overallPercent = ((completedSteps + stepFraction) / totalSteps) * 100;
      if (sendProgress) {
        sendProgress({
          percent: overallPercent,
          transferred: progress.transferred,
          total: progress.total,
          speed: progress.speed,
          stage: progress.stage || 'downloading_engine',
        });
      }
    });
    completedSteps++;
  }

  return { success: true, path: modelPath };
}

module.exports = { checkModel, downloadModel, getModelPath, MODELS, DEFAULT_MODEL, downloadEngine };
