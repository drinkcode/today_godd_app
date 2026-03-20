/**
 * faster-whisper exe subprocess 관리
 *
 * PyInstaller로 빌드된 faster-whisper-stt exe를 subprocess로 실행하여
 * CTranslate2 + FP16 기반 고속 음성 인식을 수행합니다.
 *
 * 상주 서버 모드: 모델을 한 번 로드하고 stdin 명령으로 재사용.
 */

const { spawn } = require('child_process');
const readline = require('readline');
const path = require('path');
const fs = require('fs');
const { detectSystemCuda } = require('./cudaDetect');

const EXE_NAME = process.platform === 'win32' ? 'faster-whisper-stt.exe' : 'faster-whisper-stt';

let _exePath = undefined; // undefined = not checked, null = not found, string = path

// ── 상주 서버 상태 ──────────────────────────────────

let _server = null;          // child process
let _serverReady = false;
let _startingPromise = null;
let _serverRl = null;        // readline interface on stdout
let _currentRequest = null;  // { resolve, reject, onSegment }
let _diagnostics = null;     // GPU 진단 정보 (ready 메시지에서 수신)

/**
 * faster-whisper exe 경로를 찾습니다.
 * @returns {string|null}
 */
function getExePath() {
  if (_exePath !== undefined) return _exePath;

  const candidates = [];

  // 1. 앱 데이터 디렉토리 (온디맨드 다운로드 위치)
  try {
    const { app } = require('electron');
    candidates.push(path.join(app.getPath('userData'), 'stt-engine', EXE_NAME));
  } catch {
    // Worker thread에서는 electron app 사용 불가
  }

  // 2. 프로덕션: extraResources 경로
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'faster-whisper-stt', EXE_NAME));
  }

  // 3. 개발 환경: electron/stt-engine/
  candidates.push(path.join(__dirname, '..', 'stt-engine', EXE_NAME));

  // 4. 개발 환경: electron/dist/faster-whisper-stt/ (PyInstaller 빌드 출력)
  candidates.push(path.join(__dirname, '..', 'dist', 'faster-whisper-stt', EXE_NAME));

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      console.log('[faster-whisper] Found exe:', p);
      _exePath = p;
      return _exePath;
    }
  }

  console.log('[faster-whisper] exe not found, checked:', candidates);
  _exePath = null;
  return null;
}

/**
 * faster-whisper exe가 사용 가능한지 확인합니다.
 * @returns {Promise<boolean>}
 */
async function isAvailable() {
  return getExePath() !== null;
}

/**
 * 상주 서버가 실행 중인지 확인합니다.
 * @returns {boolean}
 */
function isServerRunning() {
  return _server !== null && _serverReady;
}

// ── 상주 서버 관리 ──────────────────────────────────

/**
 * 상주 서버 프로세스를 시작합니다.
 * 모델이 로드되면 resolve됩니다.
 * @returns {Promise<void>}
 */
async function startServer() {
  if (_serverReady && _server) return;
  if (_startingPromise) return _startingPromise;

  const exePath = getExePath();
  if (!exePath) throw new Error('faster-whisper-stt exe not found');

  _startingPromise = new Promise((resolve, reject) => {
    const cudaInfo = detectSystemCuda();
    const spawnEnv = {
      ...process.env,
      HF_HUB_DISABLE_SYMLINKS_WARNING: '1',
      ...(cudaInfo.cudaBinPath ? { CUDA_DLL_DIR: cudaInfo.cudaBinPath } : {}),
    };

    const args = ['--server'];

    console.log('[faster-whisper] Starting server: %s %s (CUDA_DLL_DIR=%s)',
      exePath, args.join(' '), cudaInfo.cudaBinPath || 'none');

    const child = spawn(exePath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      env: spawnEnv,
    });

    _server = child;

    // 타임아웃: 모델 로드 최대 2분
    const startTimeout = setTimeout(() => {
      _cleanup();
      reject(new Error('faster-whisper server startup timeout (2 min)'));
    }, 120000);

    // stdout UTF-8 디코딩
    child.stdout.setEncoding('utf8');
    const rl = readline.createInterface({ input: child.stdout });
    _serverRl = rl;

    rl.on('line', (line) => {
      if (!line.trim()) return;
      try {
        const msg = JSON.parse(line);
        _handleServerMessage(msg);
      } catch (e) {
        // JSON 파싱 실패는 무시 (로그 라인일 수 있음)
      }
    });

    // stderr 로깅
    child.stderr.on('data', (data) => {
      const text = data.toString();
      text.split('\n').filter(Boolean).forEach((line) => {
        console.log('[faster-whisper]', line.trim());
      });
    });

    // 첫 ready 메시지 대기
    function onReady(msg) {
      if (msg.type === 'ready') {
        clearTimeout(startTimeout);
        _serverReady = true;
        _startingPromise = null;
        _diagnostics = msg.diagnostics || null;
        console.log('[faster-whisper] Server ready (cuda=%s, driver=%s, compute_cap=%s)',
          msg.cuda,
          msg.diagnostics?.driver_version || 'unknown',
          msg.diagnostics?.compute_capability || 'unknown');
        if (msg.diagnostics?.fallback_reason) {
          console.log('[faster-whisper] GPU fallback reason: %s', msg.diagnostics.fallback_reason);
        }
        resolve();
      }
    }
    // ready 감지를 위한 임시 핸들러
    _currentRequest = { resolve: () => {}, reject: () => {}, onSegment: null, _onReady: onReady };

    child.on('close', (code) => {
      console.log('[faster-whisper] Server process exited with code:', code);
      clearTimeout(startTimeout);
      const wasStarting = !_serverReady;
      _cleanup();
      if (wasStarting) {
        reject(new Error(`faster-whisper server exited during startup (code ${code})`));
      }
    });

    child.on('error', (err) => {
      clearTimeout(startTimeout);
      _cleanup();
      reject(new Error(`faster-whisper server spawn error: ${err.message}`));
    });
  });

  return _startingPromise;
}

/**
 * stdout 메시지 라우팅
 */
function _handleServerMessage(msg) {
  // startup ready 감지
  if (msg.type === 'ready' && _currentRequest?._onReady) {
    _currentRequest._onReady(msg);
    _currentRequest = null;
    return;
  }

  if (!_currentRequest) return;

  if (msg.type === 'segment') {
    if (_currentRequest.onSegment) {
      _currentRequest.onSegment({
        index: msg.index,
        total: -1,
        text: msg.data.text,
        end: msg.data.end,
        duration: msg.duration,
      });
    }
  } else if (msg.type === 'result') {
    const req = _currentRequest;
    _currentRequest = null;
    req.resolve({
      text: msg.text,
      segments: msg.segments,
      duration: msg.duration,
      elapsed: msg.elapsed,
    });
  } else if (msg.type === 'error') {
    const req = _currentRequest;
    _currentRequest = null;
    req.reject(new Error(msg.message));
  }
}

/**
 * 서버 상태 초기화
 */
function _cleanup() {
  _serverReady = false;
  _startingPromise = null;
  if (_serverRl) {
    _serverRl.close();
    _serverRl = null;
  }
  if (_currentRequest) {
    _currentRequest.reject(new Error('faster-whisper server terminated'));
    _currentRequest = null;
  }
  _server = null;
}

/**
 * 서버를 정상 종료합니다.
 * @returns {Promise<void>}
 */
async function stopServer() {
  if (!_server) return;

  const child = _server;

  return new Promise((resolve) => {
    const killTimeout = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve();
    }, 2000);

    child.once('close', () => {
      clearTimeout(killTimeout);
      resolve();
    });

    try {
      child.stdin.write(JSON.stringify({ cmd: 'shutdown' }) + '\n');
    } catch {
      // stdin 이미 닫힌 경우
      try { child.kill(); } catch {}
    }

    _cleanup();
  });
}

// ── 음성 인식 ──────────────────────────────────────

/**
 * 음성 파일을 faster-whisper로 인식합니다.
 * 상주 서버가 실행 중이면 재사용, 아니면 원샷 모드로 fallback.
 *
 * @param {string} audioPath - 오디오 파일 경로
 * @param {Object} options
 * @param {string} [options.language='ko']
 * @param {string} [options.model='large-v3']
 * @param {string} [options.device='auto']
 * @param {string} [options.computeType='float16']
 * @param {Function} [onSegment] - 세그먼트 콜백 (진행률 표시용)
 * @returns {Promise<{text: string, segments: Array}>}
 */
async function transcribe(audioPath, options = {}, onSegment) {
  // 서버 실행 중이면 서버로 요청
  if (isServerRunning()) {
    return _transcribeViaServer(audioPath, options, onSegment);
  }

  // 서버 미실행 → 원샷 모드
  return _transcribeOneShot(audioPath, options, onSegment);
}

/**
 * 상주 서버를 통해 인식
 */
function _transcribeViaServer(audioPath, options, onSegment) {
  const { language = 'ko' } = options;

  return new Promise((resolve, reject) => {
    if (_currentRequest) {
      reject(new Error('faster-whisper server is busy'));
      return;
    }

    // 타임아웃: 10분
    const timeout = setTimeout(() => {
      if (_currentRequest) {
        const req = _currentRequest;
        _currentRequest = null;
        req.reject(new Error('faster-whisper timeout (10 min)'));
      }
    }, 600000);

    _currentRequest = {
      resolve: (result) => { clearTimeout(timeout); resolve(result); },
      reject: (err) => { clearTimeout(timeout); reject(err); },
      onSegment,
    };

    const cmd = JSON.stringify({
      cmd: 'transcribe',
      input: audioPath,
      language,
    });

    console.log('[faster-whisper] Sending command to server: transcribe %s', audioPath);

    try {
      _server.stdin.write(cmd + '\n');
    } catch (err) {
      _currentRequest = null;
      clearTimeout(timeout);
      reject(new Error(`Failed to send command to server: ${err.message}`));
    }
  });
}

/**
 * 원샷 모드: 새 프로세스를 생성하여 인식 (서버 미사용 시 fallback)
 */
function _transcribeOneShot(audioPath, options = {}, onSegment) {
  const exePath = getExePath();
  if (!exePath) throw new Error('faster-whisper-stt exe not found');

  const {
    language = 'ko',
    model = 'large-v3',
    device = 'auto',
    computeType = 'float16',
  } = options;

  const args = [
    '--input', audioPath,
    '--language', language,
    '--model', model,
    '--device', device,
    '--compute-type', computeType,
  ];

  const cudaInfo = detectSystemCuda();
  const spawnEnv = {
    ...process.env,
    HF_HUB_DISABLE_SYMLINKS_WARNING: '1',
    ...(cudaInfo.cudaBinPath ? { CUDA_DLL_DIR: cudaInfo.cudaBinPath } : {}),
  };

  console.log('[faster-whisper] One-shot spawning: %s %s', exePath, args.join(' '));

  return new Promise((resolve, reject) => {
    const child = spawn(exePath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      env: spawnEnv,
    });

    let finalResult = null;
    let stderrBuf = '';

    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error('faster-whisper timeout (10 min)'));
    }, 600000);

    child.stdout.setEncoding('utf8');
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      if (!line.trim()) return;
      try {
        const msg = JSON.parse(line);
        if (msg.type === 'segment') {
          if (onSegment) {
            onSegment({
              index: msg.index,
              total: -1,
              text: msg.data.text,
              end: msg.data.end,
              duration: msg.duration,
            });
          }
        } else if (msg.type === 'result') {
          finalResult = {
            text: msg.text,
            segments: msg.segments,
            duration: msg.duration,
            elapsed: msg.elapsed,
          };
        } else if (msg.type === 'error') {
          reject(new Error(msg.message));
        }
      } catch (e) {
        // JSON 파싱 실패는 무시
      }
    });

    child.stderr.on('data', (data) => {
      const text = data.toString();
      stderrBuf += text;
      text.split('\n').filter(Boolean).forEach((line) => {
        console.log('[faster-whisper]', line.trim());
      });
    });

    child.on('close', (code) => {
      clearTimeout(timeout);
      if (code === 0 && finalResult) {
        resolve(finalResult);
      } else if (finalResult) {
        resolve(finalResult);
      } else {
        const errMsg = stderrBuf.trim().split('\n').pop() || `exit code ${code}`;
        reject(new Error(`faster-whisper failed: ${errMsg}`));
      }
    });

    child.on('error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`faster-whisper spawn error: ${err.message}`));
    });
  });
}

/**
 * 캐시 초기화 (테스트용)
 */
function resetCache() {
  _exePath = undefined;
}

/**
 * 마지막 서버 시작 시 수신한 GPU 진단 정보
 * @returns {Object|null}
 */
function getDiagnostics() {
  return _diagnostics;
}

module.exports = { isAvailable, transcribe, getExePath, resetCache, startServer, stopServer, isServerRunning, getDiagnostics };
