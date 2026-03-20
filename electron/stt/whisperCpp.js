/**
 * whisper.cpp subprocess 관리
 *
 * whisper-cli: 원샷 인식 (실시간 세그먼트 진행률)
 * whisper-server: 상주 서버 (모델 프리로드, HTTP API)
 */

const { spawn } = require('child_process');
const readline = require('readline');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');

const CLI_NAME = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
const SERVER_NAME = process.platform === 'win32' ? 'whisper-server.exe' : 'whisper-server';

let _cliPath = undefined;
let _serverPath = undefined;

// ── 상주 서버 상태 ──────────────────────────────────

let _server = null;
let _serverPort = null;
let _serverReady = false;
let _startingPromise = null;

// ── 바이너리 경로 탐색 ──────────────────────────────

function _findBinary(name) {
  const candidates = [];

  try {
    const { app } = require('electron');
    const userEngine = path.join(app.getPath('userData'), 'stt-engine');
    candidates.push(path.join(userEngine, name));
    candidates.push(path.join(userEngine, 'Release', name)); // ZIP 추출 구조
  } catch {}

  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'whisper-cpp', name));
    candidates.push(path.join(process.resourcesPath, 'whisper-cpp', 'Release', name));
  }

  const devEngine = path.join(__dirname, '..', 'stt-engine');
  candidates.push(path.join(devEngine, name));
  candidates.push(path.join(devEngine, 'Release', name)); // ZIP 추출 구조

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      console.log('[whisper.cpp] Found %s: %s', name, p);
      return p;
    }
  }

  console.log('[whisper.cpp] %s not found, checked: %s', name, candidates.join(', '));
  return null;
}

function getExePath() {
  if (_cliPath !== undefined) return _cliPath;
  _cliPath = _findBinary(CLI_NAME);
  return _cliPath;
}

function getServerPath() {
  if (_serverPath !== undefined) return _serverPath;
  _serverPath = _findBinary(SERVER_NAME);
  return _serverPath;
}

async function isAvailable() {
  return getExePath() !== null;
}

function isServerRunning() {
  return _server !== null && _serverReady;
}

// ── 유틸 ──────────────────────────────────────────

function parseTimestamp(ts) {
  const parts = ts.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const secMs = parts[2].split('.');
  const s = parseInt(secMs[0], 10);
  const ms = parseInt(secMs[1], 10);
  return h * 3600 + m * 60 + s + ms / 1000;
}

function _findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

function _getModelPath() {
  try {
    const { getModelPath } = require('./modelManager');
    return getModelPath();
  } catch (err) {
    console.error('[whisper.cpp] Failed to get model path:', err.message);
    return null;
  }
}

// ── 상주 서버 관리 ──────────────────────────────────

async function startServer() {
  if (_serverReady && _server) return;
  if (_startingPromise) return _startingPromise;

  const serverPath = getServerPath();
  if (!serverPath) throw new Error('whisper-server not found');

  const modelPath = _getModelPath();
  if (!modelPath) throw new Error('Model file not found');

  _startingPromise = (async () => {
    const port = await _findFreePort();

    const args = [
      '-m', modelPath,
      '--host', '127.0.0.1',
      '--port', String(port),
      '-l', 'ko',
      '-fa',  // flash attention
    ];

    console.log('[whisper.cpp] Starting server: %s %s', serverPath, args.join(' '));

    const child = spawn(serverPath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    _server = child;
    _serverPort = port;

    // 서버 ready 대기 (최대 2분)
    await new Promise((resolve, reject) => {
      const startTimeout = setTimeout(() => {
        _cleanupServer();
        reject(new Error('whisper-server startup timeout (2 min)'));
      }, 120000);

      let stderrBuf = '';
      let resolved = false;

      function onReadyDetected(source) {
        if (resolved) return;
        resolved = true;
        clearTimeout(startTimeout);
        if (pollInterval) clearInterval(pollInterval);
        _serverReady = true;
        _startingPromise = null;
        console.log('[whisper.cpp] Server ready on port %d (detected via %s)', port, source);
        resolve();
      }

      // ready 패턴 매칭
      function checkReadyLine(trimmed, source) {
        if (trimmed.includes('all slots are idle') ||
            trimmed.includes('listening on') ||
            trimmed.includes('http://127.0.0.1:' + port) ||
            trimmed.includes(`port ${port}`)) {
          onReadyDetected(source);
        }
      }

      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (data) => {
        stderrBuf += data;
        const lines = data.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed) console.log('[whisper-server]', trimmed);
          checkReadyLine(trimmed, 'stderr');
        }
      });

      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (data) => {
        const lines = data.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed) console.log('[whisper-server:stdout]', trimmed);
          checkReadyLine(trimmed, 'stdout');
        }
      });

      // HTTP 폴링 fallback: 3초 후부터 500ms 간격으로 서버 응답 확인
      let pollInterval = null;
      setTimeout(() => {
        if (resolved) return;
        console.log('[whisper.cpp] Starting HTTP poll fallback for ready detection...');
        pollInterval = setInterval(async () => {
          if (resolved) { clearInterval(pollInterval); return; }
          try {
            await _httpGet(port, '/');
            onReadyDetected('http-poll');
          } catch {
            // 아직 준비 안 됨
          }
        }, 500);
      }, 3000);

      child.on('close', (code) => {
        clearTimeout(startTimeout);
        if (pollInterval) clearInterval(pollInterval);
        const wasStarting = !_serverReady;
        _cleanupServer();
        if (wasStarting && !resolved) {
          reject(new Error(`whisper-server exited during startup (code ${code})\n${stderrBuf.slice(-500)}`));
        }
      });

      child.on('error', (err) => {
        clearTimeout(startTimeout);
        if (pollInterval) clearInterval(pollInterval);
        _cleanupServer();
        if (!resolved) {
          reject(new Error(`whisper-server spawn error: ${err.message}`));
        }
      });
    });

    // ready 후 HTTP 확인 (이미 poll로 확인된 경우 스킵)
    if (_serverReady) {
      for (let i = 0; i < 10; i++) {
        try {
          await _httpGet(port, '/');
          console.log('[whisper.cpp] Server HTTP confirmed ready');
          return;
        } catch {
          await new Promise(r => setTimeout(r, 500));
        }
      }
    }
  })();

  return _startingPromise;
}

function _cleanupServer() {
  _serverReady = false;
  _startingPromise = null;
  _serverPort = null;
  _server = null;
}

async function stopServer() {
  if (!_server) return;

  const child = _server;
  _cleanupServer();

  return new Promise((resolve) => {
    const killTimeout = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve();
    }, 3000);

    child.once('close', () => {
      clearTimeout(killTimeout);
      resolve();
    });

    try { child.kill(); } catch {}
  });
}

// ── HTTP 유틸 ──────────────────────────────────────

function _httpGet(port, path) {
  return new Promise((resolve, reject) => {
    const req = http.get({
      hostname: '127.0.0.1',
      port,
      path,
      timeout: 3000,
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function _httpPostMultipart(port, audioPath, language) {
  return new Promise((resolve, reject) => {
    const fileBuffer = fs.readFileSync(audioPath);
    const boundary = '----WhisperBoundary' + Date.now();
    const fileName = path.basename(audioPath);

    const parts = [];

    // file part
    parts.push(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
      `Content-Type: audio/wav\r\n\r\n`
    );
    parts.push(fileBuffer);

    // response_format
    parts.push(
      `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="response_format"\r\n\r\n` +
      `verbose_json`
    );

    // temperature
    parts.push(
      `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="temperature"\r\n\r\n` +
      `0.0`
    );

    // language
    parts.push(
      `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="language"\r\n\r\n` +
      (language || 'ko')
    );

    parts.push(`\r\n--${boundary}--\r\n`);

    const body = Buffer.concat(parts.map(p => typeof p === 'string' ? Buffer.from(p) : p));

    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/inference',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
      timeout: 600000,
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`Server returned ${res.statusCode}: ${data.slice(0, 200)}`));
          return;
        }
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error('Invalid server response: ' + data.slice(0, 200)));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Server request timeout')); });
    req.write(body);
    req.end();
  });
}

// ── 음성 인식 ──────────────────────────────────────

async function transcribe(audioPath, options = {}, onSegment) {
  if (isServerRunning()) {
    return _transcribeViaServer(audioPath, options, onSegment);
  }
  return _transcribeViaCli(audioPath, options, onSegment);
}

/**
 * 상주 서버를 통해 인식 (모델 이미 로드됨, 빠름)
 * 단점: 실시간 세그먼트 스트리밍 없음
 */
async function _transcribeViaServer(audioPath, options, onSegment) {
  const { language = 'ko' } = options;

  console.log('[whisper.cpp] Transcribing via server: %s', audioPath);
  const startTime = Date.now();

  const result = await _httpPostMultipart(_serverPort, audioPath, language);
  const elapsed = (Date.now() - startTime) / 1000;

  // verbose_json 응답 파싱
  const segments = (result.segments || []).map((seg, i) => ({
    start: seg.start || seg.t0 / 100 || 0,
    end: seg.end || seg.t1 / 100 || 0,
    text: (seg.text || '').trim(),
  })).filter(s => s.text);

  // 세그먼트 콜백 (서버 모드에서는 일괄 전달)
  if (onSegment) {
    segments.forEach((seg, i) => {
      onSegment({
        index: i,
        total: segments.length,
        text: seg.text,
        end: seg.end,
        duration: seg.end,
      });
    });
  }

  const fullText = segments.map(s => s.text).join(' ');
  const duration = segments.length > 0 ? segments[segments.length - 1].end : 0;

  console.log('[whisper.cpp] Server transcription done in %ss, segments: %d', elapsed.toFixed(1), segments.length);

  return { text: fullText, segments, duration, elapsed };
}

/**
 * whisper-cli로 인식 (실시간 세그먼트 진행률)
 */
function _transcribeViaCli(audioPath, options = {}, onSegment) {
  const exePath = getExePath();
  if (!exePath) throw new Error('whisper-cli not found');

  const { language = 'ko' } = options;
  const modelPath = _getModelPath();
  if (!modelPath) throw new Error('Model file not found');

  const args = [
    '-m', modelPath,
    '-f', audioPath,
    '-l', language,
    '-pp',  // print progress
    '-fa',  // flash attention
  ];

  console.log('[whisper.cpp] CLI spawning: %s %s', exePath, args.join(' '));

  return new Promise((resolve, reject) => {
    const child = spawn(exePath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    const segments = [];
    let segmentIndex = 0;
    let stderrBuf = '';
    const startTime = Date.now();

    // stdout: 세그먼트 라인 파싱
    child.stdout.setEncoding('utf8');
    const rl = readline.createInterface({ input: child.stdout });

    rl.on('line', (line) => {
      // [00:00:00.000 --> 00:00:05.000]   transcribed text
      const match = line.match(/\[(\d{2}:\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3})\]\s*(.*)/);
      if (match) {
        const start = parseTimestamp(match[1]);
        const end = parseTimestamp(match[2]);
        const text = match[3].trim();

        if (text) {
          segments.push({ start, end, text });

          if (onSegment) {
            onSegment({
              index: segmentIndex++,
              total: -1,
              text,
              end,
              duration: end,
            });
          }
        }
      }
    });

    // stderr: 로그 + 진행률
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (data) => {
      stderrBuf += data;
      data.split('\n').filter(Boolean).forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('whisper_print_timings')) {
          console.log('[whisper-cli]', trimmed);
        }
      });
    });

    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error('whisper.cpp timeout (10 min)'));
    }, 600000);

    child.on('close', (code) => {
      clearTimeout(timeout);
      const elapsed = (Date.now() - startTime) / 1000;

      if (segments.length > 0) {
        const fullText = segments.map(s => s.text).join(' ');
        const duration = segments[segments.length - 1].end;
        console.log('[whisper.cpp] CLI done in %ss, segments: %d', elapsed.toFixed(1), segments.length);
        resolve({ text: fullText, segments, duration, elapsed });
      } else if (code === 0) {
        resolve({ text: '', segments: [], duration: 0, elapsed });
      } else {
        const errMsg = stderrBuf.trim().split('\n').pop() || `exit code ${code}`;
        reject(new Error(`whisper.cpp failed: ${errMsg}`));
      }
    });

    child.on('error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`whisper.cpp spawn error: ${err.message}`));
    });
  });
}

function resetCache() {
  _cliPath = undefined;
  _serverPath = undefined;
}

module.exports = {
  isAvailable,
  transcribe,
  getExePath,
  getServerPath,
  resetCache,
  startServer,
  stopServer,
  isServerRunning,
};
