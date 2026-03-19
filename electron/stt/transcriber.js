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

// ── Float32 PCM → WAV 변환 ────────────────────────────

function createWavBuffer(float32Chunks, sampleRate) {
  const combined = Buffer.concat(float32Chunks);
  const float32 = new Float32Array(combined.buffer, combined.byteOffset, combined.byteLength / 4);
  const int16 = Buffer.alloc(float32.length * 2);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16.writeInt16LE(s < 0 ? s * 0x8000 : s * 0x7FFF, i * 2);
  }

  const header = Buffer.alloc(44);
  const dataSize = int16.length;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, int16]);
}

// ── 실시간 VAD 세션 (main.js 호환 래퍼) ──────────────

class VadRecognitionSession {
  constructor(mainWindow) {
    this._mainWindow = mainWindow;
    this._audioChunks = [];
    this._running = false;
    this._fullText = '';
    this._chunkInterval = null;
    this._transcribing = false;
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
    this._fullText = '';
    // 30초마다 축적된 오디오를 인식
    this._chunkInterval = setInterval(() => this._flushChunk(), 30000);
    console.log('[STT] VAD session started (30s chunk mode)');
  }

  feedAudio(buffer) {
    if (!this._running) return;
    this._audioChunks.push(Buffer.from(buffer));
  }

  async _flushChunk() {
    if (this._audioChunks.length === 0 || this._transcribing) return;
    this._transcribing = true;

    const chunks = this._audioChunks.splice(0);
    const wavBuffer = createWavBuffer(chunks, 16000);
    const tempPath = path.join(os.tmpdir(), `stt_chunk_${Date.now()}.wav`);

    try {
      fs.writeFileSync(tempPath, wavBuffer);
      console.log('[STT] Transcribing chunk (%d bytes, WAV)...', wavBuffer.length);
      const result = await fasterWhisper.transcribe(tempPath, { language: 'ko' });
      if (result.text) {
        this._fullText += (this._fullText ? ' ' : '') + result.text;
        if (this._mainWindow && !this._mainWindow.isDestroyed()) {
          this._mainWindow.webContents.send('stt:transcript-partial', this._fullText);
        }
        console.log('[STT] Chunk recognized:', result.text.substring(0, 50));
      }
    } catch (err) {
      console.error('[STT] chunk transcribe error:', err.message);
    } finally {
      this._transcribing = false;
      try { fs.unlinkSync(tempPath); } catch {}
    }
  }

  async stop() {
    this._running = false;
    if (this._chunkInterval) {
      clearInterval(this._chunkInterval);
      this._chunkInterval = null;
    }
    // 남은 오디오 처리
    await this._flushChunk();
    const finalText = this._fullText;
    this._audioChunks = [];
    if (this._mainWindow && !this._mainWindow.isDestroyed()) {
      this._mainWindow.webContents.send('stt:transcript-final', finalText);
    }
    console.log('[STT] VAD session stopped, total text length:', finalText.length);
    return { text: finalText };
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
