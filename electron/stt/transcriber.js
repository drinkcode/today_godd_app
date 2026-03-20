/**
 * 음성 인식 엔진 — whisper.cpp 기반
 *
 * whisper-cli / whisper-server를 통해 고품질 음성 인식을 수행합니다.
 * API는 기존과 동일하게 유지합니다.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const whisperCpp = require('./whisperCpp');

// ── mainWindow 참조 (실시간 세션용) ──────────────────
let _mainWindow = null;

function setMainWindow(win) {
  _mainWindow = win;
}

// ── ffmpeg 경로 ──────────────────────────────────────

function _getFfmpegPath() {
  try {
    const ffmpegStatic = require('ffmpeg-static');
    if (ffmpegStatic && fs.existsSync(ffmpegStatic)) return ffmpegStatic;
  } catch {}
  return null;
}

/**
 * 오디오 파일을 whisper.cpp가 요구하는 16kHz mono WAV로 변환
 */
function _convertToWav(inputPath) {
  const ffmpeg = _getFfmpegPath();
  if (!ffmpeg) {
    // ffmpeg 없으면 원본 파일 그대로 사용 (WAV이면 동작)
    console.log('[STT] ffmpeg not found, using input file directly');
    return inputPath;
  }

  const wavPath = inputPath + '.wav';
  const { execFileSync } = require('child_process');

  try {
    execFileSync(ffmpeg, [
      '-y', '-i', inputPath,
      '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le',
      wavPath,
    ], { timeout: 30000, stdio: 'pipe' });
    console.log('[STT] Converted to WAV: %s', wavPath);
    return wavPath;
  } catch (err) {
    console.warn('[STT] ffmpeg conversion failed:', err.message, '— using original file');
    return inputPath;
  }
}

// ── 파일 음성 인식 ───────────────────────────────────

async function transcribeFile(filePath, onSegment) {
  if (!(await whisperCpp.isAvailable())) {
    throw new Error('whisper.cpp engine not found');
  }

  // WAV 변환 (필요시)
  let audioPath = filePath;
  let converted = false;
  if (!filePath.toLowerCase().endsWith('.wav')) {
    audioPath = _convertToWav(filePath);
    converted = audioPath !== filePath;
  }

  try {
    console.log('[STT] Using whisper.cpp for file:', audioPath);
    return await whisperCpp.transcribe(audioPath, { language: 'ko' }, onSegment);
  } finally {
    if (converted) {
      try { fs.unlinkSync(audioPath); } catch {}
    }
  }
}

// ── Blob 음성 인식 ───────────────────────────────────

async function transcribeBlob(buffer, onSegment) {
  if (!(await whisperCpp.isAvailable())) {
    throw new Error('whisper.cpp engine not found');
  }

  const tempPath = path.join(os.tmpdir(), `stt_blob_${Date.now()}`);
  let audioPath = tempPath;
  let converted = false;

  try {
    fs.writeFileSync(tempPath, Buffer.from(buffer));

    // WAV 변환 (브라우저에서 오는 데이터는 보통 WebM/Opus)
    audioPath = _convertToWav(tempPath);
    converted = audioPath !== tempPath;

    console.log('[STT] Using whisper.cpp for blob (%d bytes)', buffer.byteLength || buffer.length);
    return await whisperCpp.transcribe(audioPath, { language: 'ko' }, onSegment);
  } finally {
    try { fs.unlinkSync(tempPath); } catch {}
    if (converted) {
      try { fs.unlinkSync(audioPath); } catch {}
    }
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
    if (!(await whisperCpp.isAvailable())) {
      throw new Error('whisper.cpp engine not found');
    }
    // 서버 모드 시작 (모델 프리로드)
    try {
      await whisperCpp.startServer();
    } catch (err) {
      console.warn('[STT] Server start failed, will use CLI mode:', err.message);
    }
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
      const result = await whisperCpp.transcribe(tempPath, { language: 'ko' });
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
  if (await whisperCpp.isAvailable()) {
    if (whisperCpp.getServerPath()) {
      console.log('[STT] Preloading whisper-server...');
      await whisperCpp.startServer();
      console.log('[STT] whisper-server ready');
    } else {
      console.log('[STT] whisper-server not found, will use CLI mode');
    }
  } else {
    console.warn('[STT] whisper.cpp engine not found, skipping preload');
  }
}

async function shutdown() {
  await whisperCpp.stopServer();
}

// ── Provider 정보 (호환 API) ────────────────────────

function getProviderInfo() {
  return {
    provider: 'auto',
    setting: { provider: 'auto', gpuDeviceId: 0 },
    availableProviders: ['cpu', 'cuda'],
    engine: 'whisper.cpp',
  };
}

async function setProvider() {
  return getProviderInfo();
}

// ── 엔진 정보 ────────────────────────────────────────

async function getEngineInfo() {
  const available = await whisperCpp.isAvailable();
  return {
    engine: 'whisper.cpp',
    whisperCppAvailable: available,
    exePath: whisperCpp.getExePath(),
    serverPath: whisperCpp.getServerPath(),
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
