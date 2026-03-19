/**
 * 음성 인식 엔진 — faster-whisper (CTranslate2 + GPU) 전용
 *
 * faster-whisper exe를 subprocess로 실행하여 고품질 음성 인식을 수행합니다.
 * API는 기존과 동일하게 유지합니다.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const fasterWhisper = require('./fasterWhisper');

// ── mainWindow 참조 (실시간 세션용) ──────────────────
let _mainWindow = null;

function setMainWindow(win) {
  _mainWindow = win;
}

// ── 파일 음성 인식 ───────────────────────────────────

async function transcribeFile(filePath, onSegment) {
  if (!(await fasterWhisper.isAvailable())) {
    throw new Error('faster-whisper exe not found');
  }
  console.log('[STT] Using faster-whisper for file:', filePath);
  return await fasterWhisper.transcribe(filePath, { language: 'ko' }, onSegment);
}

// ── Blob 음성 인식 ───────────────────────────────────

async function transcribeBlob(buffer, onSegment) {
  if (!(await fasterWhisper.isAvailable())) {
    throw new Error('faster-whisper exe not found');
  }
  const tempPath = path.join(os.tmpdir(), `stt_blob_${Date.now()}`);
  try {
    fs.writeFileSync(tempPath, Buffer.from(buffer));
    console.log('[STT] Using faster-whisper for blob (%d bytes)', buffer.byteLength || buffer.length);
    return await fasterWhisper.transcribe(tempPath, { language: 'ko' }, onSegment);
  } finally {
    try { fs.unlinkSync(tempPath); } catch {}
  }
}

// ── 실시간 VAD 세션 (main.js 호환 래퍼) ──────────────

class VadRecognitionSession {
  constructor(mainWindow) {
    _mainWindow = mainWindow;
    this._audioChunks = [];
    this._running = false;
  }

  async init() {
    if (!(await fasterWhisper.isAvailable())) {
      throw new Error('faster-whisper exe not found');
    }
    await fasterWhisper.startServer();
  }

  start() {
    this._running = true;
    this._audioChunks = [];
  }

  feedAudio(buffer) {
    if (!this._running) return;
    this._audioChunks.push(Buffer.from(buffer));
  }

  async stop() {
    this._running = false;
    if (this._audioChunks.length === 0) return { text: '' };

    // 축적된 오디오를 임시 파일로 저장 후 인식
    const tempPath = path.join(os.tmpdir(), `stt_vad_${Date.now()}`);
    try {
      const combined = Buffer.concat(this._audioChunks);
      fs.writeFileSync(tempPath, combined);
      const result = await fasterWhisper.transcribe(tempPath, { language: 'ko' });
      return { text: result.text || '' };
    } catch (err) {
      console.error('[STT] VAD stop transcribe error:', err.message);
      return { text: '' };
    } finally {
      this._audioChunks = [];
      try { fs.unlinkSync(tempPath); } catch {}
    }
  }
}

// ── 모델 프리로드 ────────────────────────────────────

async function preloadModel() {
  if (await fasterWhisper.isAvailable()) {
    console.log('[STT] Preloading faster-whisper server...');
    await fasterWhisper.startServer();
    console.log('[STT] faster-whisper server ready');
  } else {
    console.warn('[STT] faster-whisper exe not found, skipping preload');
  }
}

async function shutdown() {
  await fasterWhisper.stopServer();
}

// ── Provider 정보 (호환 API) ────────────────────────

function getProviderInfo() {
  return {
    provider: 'auto',
    setting: { provider: 'auto', gpuDeviceId: 0 },
    availableProviders: ['cpu', 'cuda'],
  };
}

async function setProvider() {
  // faster-whisper는 자동으로 GPU/CPU를 감지
  return getProviderInfo();
}

// ── 엔진 정보 ────────────────────────────────────────

async function getEngineInfo() {
  const available = await fasterWhisper.isAvailable();
  return {
    engine: 'auto',
    fasterWhisperAvailable: available,
    exePath: fasterWhisper.getExePath(),
  };
}

module.exports = {
  transcribeFile,
  transcribeBlob,
  VadRecognitionSession,
  preloadModel,
  shutdown,
  getProviderInfo,
  setProvider,
  setMainWindow,
  getEngineInfo,
};
