/**
 * STT Worker Thread
 *
 * sherpa-onnx 음성 인식을 별도 스레드에서 실행하여
 * Electron 메인 프로세스의 UI 블로킹을 방지합니다.
 */

const { parentPort } = require('worker_threads');
const os = require('os');
const path = require('path');
const fs = require('fs');

let sherpaOnnx = null;
let offlineRecognizer = null;
let offlineRecognizerPromise = null;
let modelPaths = null;
let cachedProvider = null;
let providerSetting = { provider: 'auto', gpuDeviceId: 0 };

// 메인 프로세스에서 전달받은 GPU 목록
let detectedGPUs = [];

// 시스템 CUDA 런타임 존재 여부 (cudaDetect.js에서 감지)
let hasCudaRuntime = false;

// CUDA DLL 디렉토리 (진단용)
let cudaDllDir = null;

// ── 실시간 VAD 세션 상태 ──────────────────────────────
let vadSession = null;

// ── sherpa-onnx 로드 ──────────────────────────────────

function loadSherpaOnnx() {
  if (!sherpaOnnx) {
    console.log('[STT-Worker] Loading sherpa-onnx-node...');
    try {
      sherpaOnnx = require('sherpa-onnx-node');
      console.log('[STT-Worker] sherpa-onnx-node loaded, version:', sherpaOnnx.version);
    } catch (err) {
      console.error('[STT-Worker] Failed to load sherpa-onnx-node:', err.message);
      throw err;
    }
  }
  return sherpaOnnx;
}

// ── GPU 하드웨어 감지 ─────────────────────────────────

function hasNvidiaGPU() {
  return detectedGPUs.some(g => /nvidia|geforce|quadro|tesla/i.test(g.name));
}

function hasAmdOrIntelGPU() {
  return detectedGPUs.some(g => /amd|radeon|intel|arc/i.test(g.name));
}

// ── Provider 감지 ────────────────────────────────────

function getAvailableProviders() {
  const providers = ['cpu'];
  if (process.platform === 'win32') {
    if (hasNvidiaGPU() && hasCudaRuntime) providers.push('cuda');
  }
  return providers;
}

function detectProvider() {
  const setting = providerSetting.provider || 'auto';
  const available = getAvailableProviders();
  console.log('[STT-Worker] detectProvider: setting=%s, available=%s, gpus=%s',
    setting, JSON.stringify(available), JSON.stringify(detectedGPUs.map(g => g.name)));

  if (setting === 'cpu') {
    console.log('[STT-Worker] User selected CPU');
    return 'cpu';
  }

  // 특정 provider 선택
  if (setting === 'cuda') {
    if (available.includes('cuda')) {
      console.log('[STT-Worker] Using CUDA (user selected)');
      return 'cuda';
    }
    console.log('[STT-Worker] CUDA not available, falling back to CPU');
  }

  // auto: CUDA 사용 가능하면 CUDA, 아니면 CPU
  if (available.includes('cuda')) {
    console.log('[STT-Worker] Auto: using CUDA');
    return 'cuda';
  }

  console.log('[STT-Worker] CUDA not available, using CPU');
  return 'cpu';
}

// ── numThreads 자동 결정 ─────────────────────────────

function getNumThreads() {
  // GPU: 전처리/후처리만 CPU — 스레드 과다 시 동기화 오버헤드 발생
  if (cachedProvider && cachedProvider !== 'cpu') {
    return 2;
  }
  const cpuCount = os.cpus().length;
  return Math.max(2, Math.floor(cpuCount / 2));
}

// ── 오프라인 인식기 ──────────────────────────────────

async function getOfflineRecognizer() {
  if (offlineRecognizer) return offlineRecognizer;
  if (offlineRecognizerPromise) return offlineRecognizerPromise;

  offlineRecognizerPromise = _createOfflineRecognizer();
  try {
    offlineRecognizer = await offlineRecognizerPromise;
    return offlineRecognizer;
  } finally {
    offlineRecognizerPromise = null;
  }
}

async function _createOfflineRecognizer() {
  const onnx = loadSherpaOnnx();
  if (!modelPaths) throw new Error('Model paths not initialized');

  const provider = cachedProvider || 'cpu';
  const numThreads = getNumThreads();

  console.log('[STT-Worker] Creating OfflineRecognizer: provider=%s, numThreads=%d', provider, numThreads);
  console.log('[STT-Worker]   encoder:', modelPaths.encoder);
  console.log('[STT-Worker]   decoder:', modelPaths.decoder);
  console.log('[STT-Worker]   tokens:', modelPaths.tokens);

  for (const [name, p] of Object.entries(modelPaths)) {
    if (fs.existsSync(p)) {
      console.log('[STT-Worker]   %s: %s MB', name, (fs.statSync(p).size / 1024 / 1024).toFixed(1));
    }
  }

  try {
    const recognizer = await onnx.OfflineRecognizer.createAsync({
      featConfig: {
        sampleRate: 16000,
        featureDim: 80,
      },
      modelConfig: {
        whisper: {
          encoder: modelPaths.encoder,
          decoder: modelPaths.decoder,
          language: 'ko',
          task: 'transcribe',
        },
        tokens: modelPaths.tokens,
        numThreads,
        provider,
        debug: 0,
      },
    });
    console.log('[STT-Worker] OfflineRecognizer created (provider=%s)', provider);
    return recognizer;
  } catch (err) {
    // GPU 실패 시 CPU fallback
    if (provider !== 'cpu') {
      console.warn('[STT-Worker] %s failed, falling back to CPU: %s', provider, err.message);
      // 누락 DLL 진단
      if (cudaDllDir) {
        const required = ['cudart64_12.dll', 'cublas64_12.dll', 'cublasLt64_12.dll',
                           'cufft64_11.dll', 'cudnn64_9.dll', 'onnxruntime_providers_cuda.dll',
                           'onnxruntime_providers_shared.dll'];
        const missing = required.filter(d => !fs.existsSync(path.join(cudaDllDir, d)));
        if (missing.length > 0) {
          console.error('[STT-Worker] Missing CUDA DLLs in %s:', cudaDllDir);
          missing.forEach(d => console.error('[STT-Worker]   - %s', d));
          console.error('[STT-Worker] Fix: cd electron && node scripts/setup-gpu.js');
        }
      }
      cachedProvider = 'cpu';
      return await onnx.OfflineRecognizer.createAsync({
        featConfig: { sampleRate: 16000, featureDim: 80 },
        modelConfig: {
          whisper: {
            encoder: modelPaths.encoder,
            decoder: modelPaths.decoder,
            language: 'ko',
            task: 'transcribe',
          },
          tokens: modelPaths.tokens,
          numThreads,
          provider: 'cpu',
          debug: 0,
        },
      });
    }
    throw err;
  }
}

// ── VAD 인스턴스 ─────────────────────────────────────

function createVad() {
  const onnx = loadSherpaOnnx();
  if (!modelPaths) throw new Error('Model paths not initialized');

  console.log('[STT-Worker] Creating VAD, model:', modelPaths.vadModel);
  const vad = new onnx.Vad({
    sileroVad: {
      model: modelPaths.vadModel,
      threshold: 0.5,
      minSpeechDuration: 0.25,
      minSilenceDuration: 0.5,
      maxSpeechDuration: 30,
      windowSize: 512,
    },
    sampleRate: 16000,
    debug: false,
    numThreads: 1,
  }, 60);
  console.log('[STT-Worker] VAD created');
  return vad;
}

// ── ffmpeg 비동기 변환 ────────────────────────────────

function getFFmpegPath() {
  try {
    let p = require('ffmpeg-static');
    if (p && p.includes('app.asar')) {
      p = p.replace('app.asar', 'app.asar.unpacked');
    }
    return p;
  } catch {
    return 'ffmpeg';
  }
}

function ffmpegConvert(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    const { execFile } = require('child_process');
    const ffmpegPath = getFFmpegPath();
    console.log('[STT-Worker] ffmpeg converting: %s → %s', inputPath, outputPath);
    execFile(ffmpegPath, ['-y', '-i', inputPath, '-ar', '16000', '-ac', '1', '-f', 'wav', outputPath],
      { timeout: 300000 }, (err, stdout, stderr) => {
        if (err) {
          console.error('[STT-Worker] ffmpeg error:', err.message);
          reject(err);
        } else {
          console.log('[STT-Worker] ffmpeg done: %s', outputPath);
          resolve();
        }
      });
  });
}

// ── VAD + 인식 공통 로직 ─────────────────────────────

function extractSegments(vad, samples) {
  const windowSize = 512;
  const segments = [];

  for (let i = 0; i + windowSize <= samples.length; i += windowSize) {
    const chunk = samples.subarray(i, i + windowSize);
    vad.acceptWaveform(chunk);
    while (!vad.isEmpty()) {
      segments.push(vad.front(false));
      vad.pop();
    }
  }

  vad.flush();
  while (!vad.isEmpty()) {
    segments.push(vad.front(false));
    vad.pop();
  }

  return segments;
}

/**
 * VAD 세그먼트들을 최대 maxDuration초 청크로 병합.
 * 세그먼트 사이 무음 구간을 0으로 채워 타이밍 보존.
 * → Whisper encoder 호출 횟수 대폭 감소 (29회 → 3~5회)
 */
function mergeSegments(segments, sampleRate = 16000, maxDuration = 28) {
  if (segments.length === 0) return [];
  const maxSamples = maxDuration * sampleRate;
  const merged = [];
  let current = null;

  for (const seg of segments) {
    if (!current) {
      current = { start: seg.start, samples: new Float32Array(seg.samples) };
      continue;
    }

    const currentEnd = current.start + current.samples.length;
    const gapSamples = Math.max(0, seg.start - currentEnd);
    const newLen = current.samples.length + gapSamples + seg.samples.length;

    if (newLen <= maxSamples) {
      const buf = new Float32Array(newLen);
      buf.set(current.samples);
      // gap 구간은 0(무음) — Float32Array 기본값
      buf.set(seg.samples, current.samples.length + gapSamples);
      current = { start: current.start, samples: buf };
    } else {
      merged.push(current);
      current = { start: seg.start, samples: new Float32Array(seg.samples) };
    }
  }
  if (current) merged.push(current);
  return merged;
}

async function recognizeSegments(recognizer, segments) {
  const chunks = mergeSegments(segments);
  console.log('[STT-Worker] Merged %d segments → %d chunks', segments.length, chunks.length);

  const results = [];
  for (let i = 0; i < chunks.length; i++) {
    const seg = chunks[i];
    try {
      const stream = recognizer.createStream();
      stream.acceptWaveform({ samples: seg.samples, sampleRate: 16000 });
      const result = await recognizer.decodeAsync(stream);

      if (result.text && result.text.trim()) {
        const text = result.text.trim();
        console.log('[STT-Worker] Chunk %d/%d (%.1fs-%.1fs): %s',
          i + 1, chunks.length, seg.start / 16000, (seg.start + seg.samples.length) / 16000, text);
        results.push({
          start: seg.start / 16000,
          end: (seg.start + seg.samples.length) / 16000,
          text,
        });
        parentPort.postMessage({
          type: 'segment',
          data: { index: i, total: chunks.length, text },
        });
      }
    } catch (err) {
      console.error('[STT-Worker] Chunk %d/%d error:', i + 1, chunks.length, err.message);
    }
  }
  return results;
}

// ── 파일 음성 인식 ───────────────────────────────────

async function handleTranscribeFile(filePath) {
  console.log('[STT-Worker] transcribeFile:', filePath);
  const onnx = loadSherpaOnnx();
  const recognizer = await getOfflineRecognizer();

  const ext = path.extname(filePath).toLowerCase();
  let wavPath = filePath;
  let tempWav = null;

  if (ext !== '.wav') {
    tempWav = path.join(os.tmpdir(), `stt_convert_${Date.now()}.wav`);
    await ffmpegConvert(filePath, tempWav);
    wavPath = tempWav;
  }

  try {
    console.log('[STT-Worker] Reading wave file: %s', wavPath);
    const wave = onnx.readWave(wavPath, false);
    console.log('[STT-Worker] Wave loaded: sampleRate=%d, samples=%d, duration=%.1fs',
      wave.sampleRate, wave.samples.length, wave.samples.length / wave.sampleRate);

    const vad = createVad();
    const segments = extractSegments(vad, wave.samples);

    console.log('[STT-Worker] Recognizing %d segments...', segments.length);
    const results = await recognizeSegments(recognizer, segments);

    const fullText = results.map(r => r.text).join(' ');
    console.log('[STT-Worker] transcribeFile complete: %d segments, text length: %d', results.length, fullText.length);
    return { text: fullText, segments: results };
  } finally {
    if (tempWav) {
      try { fs.unlinkSync(tempWav); } catch {}
    }
  }
}

// ── Blob 음성 인식 ───────────────────────────────────

async function handleTranscribeBlob(buffer) {
  console.log('[STT-Worker] transcribeBlob: buffer size=%d', buffer?.byteLength || buffer?.length || 0);
  const onnx = loadSherpaOnnx();

  const tempInput = path.join(os.tmpdir(), `stt_input_${Date.now()}`);
  const tempOutput = path.join(os.tmpdir(), `stt_output_${Date.now()}.wav`);

  let wave;
  try {
    fs.writeFileSync(tempInput, Buffer.from(buffer));
    await ffmpegConvert(tempInput, tempOutput);
    wave = onnx.readWave(tempOutput, false);
    console.log('[STT-Worker] Wave converted: sampleRate=%d, samples=%d', wave.sampleRate, wave.samples.length);
  } finally {
    try { fs.unlinkSync(tempInput); } catch {}
    try { fs.unlinkSync(tempOutput); } catch {}
  }

  const recognizer = await getOfflineRecognizer();
  const vad = createVad();
  const segments = extractSegments(vad, wave.samples);
  const results = await recognizeSegments(recognizer, segments);

  const fullText = results.map(r => r.text).join(' ');
  return { text: fullText, segments: results };
}

// ── 실시간 VAD 세션 ──────────────────────────────────

class VadSession {
  constructor() {
    this.vad = null;
    this.recognizer = null;
    this.running = false;
    this.allText = '';
    this.pendingSamples = new Float32Array(0);
  }

  async init() {
    this.vad = createVad();
    this.recognizer = await getOfflineRecognizer();
  }

  start() {
    this.running = true;
    this.allText = '';
  }

  async feedAudio(buffer) {
    if (!this.running) return;

    const newSamples = new Float32Array(buffer);
    const combined = new Float32Array(this.pendingSamples.length + newSamples.length);
    combined.set(this.pendingSamples);
    combined.set(newSamples, this.pendingSamples.length);
    this.pendingSamples = combined;

    const windowSize = 512;
    let offset = 0;
    while (offset + windowSize <= this.pendingSamples.length) {
      const chunk = this.pendingSamples.subarray(offset, offset + windowSize);
      this.vad.acceptWaveform(chunk);
      offset += windowSize;

      while (!this.vad.isEmpty()) {
        const seg = this.vad.front(false);
        this.vad.pop();
        await this._recognizeSegment(seg);
      }
    }

    if (offset < this.pendingSamples.length) {
      this.pendingSamples = this.pendingSamples.subarray(offset);
    } else {
      this.pendingSamples = new Float32Array(0);
    }

    if (this.vad.isDetected && this.vad.isDetected()) {
      parentPort.postMessage({ type: 'partial', text: '...' });
    }
  }

  async _recognizeSegment(seg) {
    try {
      const stream = this.recognizer.createStream();
      stream.acceptWaveform({ samples: seg.samples, sampleRate: 16000 });
      const result = await this.recognizer.decodeAsync(stream);

      if (result.text && result.text.trim()) {
        const text = result.text.trim();
        this.allText += text + ' ';
        parentPort.postMessage({ type: 'final', text });
      }
    } catch (err) {
      console.error('[STT-Worker] Recognition error:', err.message);
    }
  }

  async stop() {
    this.running = false;

    if (this.pendingSamples.length > 0) {
      const windowSize = 512;
      let offset = 0;
      while (offset + windowSize <= this.pendingSamples.length) {
        const chunk = this.pendingSamples.subarray(offset, offset + windowSize);
        this.vad.acceptWaveform(chunk);
        offset += windowSize;
      }
    }

    this.vad.flush();
    while (!this.vad.isEmpty()) {
      const seg = this.vad.front(false);
      this.vad.pop();
      await this._recognizeSegment(seg);
    }

    this.pendingSamples = new Float32Array(0);
    return { text: this.allText.trim() };
  }
}

// ── 메시지 핸들러 ────────────────────────────────────

parentPort.on('message', async (msg) => {
  try {
    switch (msg.type) {
      case 'init': {
        modelPaths = msg.paths;
        if (msg.providerSetting) providerSetting = msg.providerSetting;
        if (msg.gpus) detectedGPUs = msg.gpus;

        // CUDA 런타임 설정 (require('sherpa-onnx-node') 전에 수행)
        if (msg.cudaBinPath && (msg.cudaSource === 'system' || msg.cudaSource === 'bundled')) {
          cudaDllDir = msg.cudaBinPath;
          process.env.PATH = msg.cudaBinPath + ';' + process.env.PATH;
          hasCudaRuntime = true;
          console.log('[STT-Worker] CUDA path added (%s): %s', msg.cudaSource, msg.cudaBinPath);
        }

        cachedProvider = detectProvider();
        const availableProviders = getAvailableProviders();
        console.log('[STT-Worker] Initialized: provider=%s, available=%s, setting=%s',
          cachedProvider, JSON.stringify(availableProviders), JSON.stringify(providerSetting));
        parentPort.postMessage({ type: 'ready', provider: cachedProvider, availableProviders });
        break;
      }

      case 'preload': {
        await getOfflineRecognizer();
        parentPort.postMessage({ type: 'preloaded', provider: cachedProvider });
        break;
      }

      case 'get-provider': {
        parentPort.postMessage({ type: 'provider-info', provider: cachedProvider || 'cpu' });
        break;
      }

      case 'transcribe-file': {
        const result = await handleTranscribeFile(msg.filePath);
        parentPort.postMessage({ type: 'result', data: result });
        break;
      }

      case 'transcribe-blob': {
        const result = await handleTranscribeBlob(msg.buffer);
        parentPort.postMessage({ type: 'result', data: result });
        break;
      }

      case 'vad-start': {
        if (vadSession) vadSession.stop();
        vadSession = new VadSession();
        await vadSession.init();
        vadSession.start();
        console.log('[STT-Worker] VAD session started');
        parentPort.postMessage({ type: 'vad-started' });
        break;
      }

      case 'vad-feed': {
        if (vadSession) await vadSession.feedAudio(msg.buffer);
        break;
      }

      case 'vad-stop': {
        let result = { text: '' };
        if (vadSession) {
          result = await vadSession.stop();
          vadSession = null;
        }
        console.log('[STT-Worker] VAD session stopped, text length:', result.text?.length);
        parentPort.postMessage({ type: 'vad-stopped', data: result });
        break;
      }

      default:
        console.warn('[STT-Worker] Unknown message type:', msg.type);
    }
  } catch (err) {
    console.error('[STT-Worker] Error handling message %s:', msg.type, err.message);
    console.error('[STT-Worker] Stack:', err.stack);
    parentPort.postMessage({ type: 'error', message: err.message, forType: msg.type });
  }
});

console.log('[STT-Worker] Worker thread started');
