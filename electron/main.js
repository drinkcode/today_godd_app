process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT]', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

const { app, BrowserWindow, shell, Menu, Tray, session, screen, ipcMain } = require('electron');
const path = require('path');

const APP_URL = 'https://today.godd.app';

let mainWindow;
let tray = null;
let isQuitting = false;
let vadSession = null;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 360,
    minHeight: 400,
    title: '오행시',
    icon: path.join(__dirname, '..', 'priv', 'static', 'images', 'icons', 'icon-512x512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(APP_URL);

  // 닫기 버튼 → 트레이로 숨김 (종료 방지)
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // 외부 링크는 시스템 브라우저에서 열기
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(APP_URL)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // 키보드 단축키: 새로고침
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F5' || (input.control && input.key === 'r')) {
      mainWindow.reload();
    }
    if (input.control && input.shift && input.key === 'R') {
      mainWindow.webContents.reloadIgnoringCache();
    }
  });

  // renderer 콘솔 → 터미널 포워딩
  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    const prefix = ['LOG', 'WARN', 'ERROR'][level] || 'LOG';
    console.log(`[Renderer/${prefix}] ${message}`);
  });

  // 메뉴바 숨김
  Menu.setApplicationMenu(null);
}

// ── 시스템 트레이 ──────────────────────────────────────

function createTray() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'tray-icon.ico')
    : path.join(__dirname, 'tray-icon.ico');
  tray = new Tray(iconPath);
  tray.setToolTip('오행시');

  const contextMenu = Menu.buildFromTemplate([
    { label: '열기', click: () => { mainWindow.show(); mainWindow.focus(); } },
    { type: 'separator' },
    { label: '종료', click: () => { isQuitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => { mainWindow.show(); mainWindow.focus(); });
}

// ── STT IPC 핸들러 ───────────────────────────────────

function setupSTTHandlers() {
  console.log('[STT] Setting up IPC handlers...');

  let checkModel, downloadModel, transcribeFile, transcribeBlob, VadRecognitionSession, preloadModel, getProviderInfo, setProvider;
  let listGPUs, detectNvidiaDriver, detectSystemCuda, validateCudaCompatibility;
  let fwGetDiagnostics;
  try {
    ({ checkModel, downloadModel } = require('./stt/modelManager'));
    ({ transcribeFile, transcribeBlob, VadRecognitionSession, preloadModel, getProviderInfo, setProvider, getEngineInfo } = require('./stt/transcriber'));
    ({ listGPUs, detectNvidiaDriver } = require('./stt/gpuDetect'));
    ({ detectSystemCuda, validateCudaCompatibility } = require('./stt/cudaDetect'));
    fwGetDiagnostics = require('./stt/fasterWhisper').getDiagnostics;
    console.log('[STT] Modules loaded successfully');
  } catch (err) {
    console.error('[STT] Failed to load STT modules:', err.message);
    console.error('[STT] Stack:', err.stack);
    return;
  }

  // 모델 상태 확인
  ipcMain.handle('stt:check-model', async (_event, modelName) => {
    try {
      const result = checkModel(modelName || 'whisper-large-v3');
      console.log('[STT] check-model:', JSON.stringify(result));
      return result;
    } catch (err) {
      console.error('[STT] check-model error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // 모델 다운로드
  ipcMain.handle('stt:download-model', async (_event, modelName) => {
    const name = modelName || 'whisper-large-v3';
    console.log('[STT] download-model:', name);
    try {
      return await downloadModel(name, (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('stt:download-progress', progress);
        }
      });
    } catch (err) {
      console.error('[STT] download-model error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // 파일 음성 인식 (파일 경로)
  ipcMain.handle('stt:transcribe-file', async (_event, filePath) => {
    console.log('[STT] transcribe-file:', filePath);
    try {
      const result = await transcribeFile(filePath, (seg) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('stt:transcribe-progress', seg);
        }
      });
      console.log('[STT] transcribe-file done, segments:', result.segments?.length);
      return result;
    } catch (err) {
      console.error('[STT] transcribe-file error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // Blob 음성 인식 (ArrayBuffer)
  ipcMain.handle('stt:transcribe-blob', async (_event, buffer) => {
    console.log('[STT] transcribe-blob, buffer size:', buffer?.byteLength || 0);
    try {
      const result = await transcribeBlob(buffer, (seg) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('stt:transcribe-progress', seg);
        }
      });
      console.log('[STT] transcribe-blob done, segments:', result.segments?.length);
      return result;
    } catch (err) {
      console.error('[STT] transcribe-blob error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // 모델 프리로딩 (메모리에 미리 로드)
  ipcMain.handle('stt:preload-model', async () => {
    console.log('[STT] preload-model');
    try {
      await preloadModel();
      return { success: true };
    } catch (err) {
      console.error('[STT] preload-model error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // VAD + 실시간 인식 시작
  ipcMain.handle('stt:start-vad', async () => {
    console.log('[STT] start-vad');
    try {
      if (vadSession) {
        await vadSession.stop();
      }
      vadSession = new VadRecognitionSession(mainWindow);
      await vadSession.init();
      vadSession.start();
      console.log('[STT] VAD session started');
      return { success: true };
    } catch (err) {
      console.error('[STT] start-vad error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // VAD + 실시간 인식 중지
  ipcMain.handle('stt:stop-vad', async () => {
    console.log('[STT] stop-vad');
    try {
      if (!vadSession) return { text: '' };
      const result = await vadSession.stop();
      vadSession = null;
      console.log('[STT] VAD session stopped, text length:', result.text?.length);
      return result;
    } catch (err) {
      console.error('[STT] stop-vad error:', err.message);
      console.error('[STT] Stack:', err.stack);
      throw err;
    }
  });

  // 오디오 청크 수신 (실시간 녹음)
  ipcMain.on('stt:feed-audio', (_event, buffer) => {
    try {
      if (vadSession) {
        vadSession.feedAudio(buffer);
      }
    } catch (err) {
      console.error('[STT] feed-audio error:', err.message);
    }
  });

  // Provider 정보 (GPU/CPU) + GPU 목록 + 드라이버 진단
  ipcMain.handle('stt:get-provider-info', async () => {
    try {
      const info = getProviderInfo();
      const gpus = await listGPUs();
      const cuda = detectSystemCuda();
      const driverInfo = await detectNvidiaDriver();
      const compatibility = validateCudaCompatibility(driverInfo);
      const fwDiag = fwGetDiagnostics ? fwGetDiagnostics() : null;
      return { ...info, gpus, cuda, driverInfo, compatibility, fasterWhisperDiagnostics: fwDiag };
    } catch (err) {
      console.error('[STT] get-provider-info error:', err.message);
      return { provider: 'cpu', setting: { provider: 'auto', gpuDeviceId: 0 }, gpus: [] };
    }
  });

  // Provider 설정 변경
  ipcMain.handle('stt:set-provider', async (_event, { provider, gpuDeviceId }) => {
    console.log('[STT] set-provider:', provider, 'gpuDeviceId:', gpuDeviceId);
    try {
      const result = await setProvider(provider, gpuDeviceId);
      const gpus = await listGPUs();
      return { ...result, gpus };
    } catch (err) {
      console.error('[STT] set-provider error:', err.message);
      throw err;
    }
  });

  // 엔진 정보
  ipcMain.handle('stt:get-engine-info', async () => {
    try {
      return await getEngineInfo();
    } catch (err) {
      console.error('[STT] get-engine-info error:', err.message);
      return { engine: 'auto', fasterWhisperAvailable: false, exePath: null };
    }
  });
}

app.whenReady().then(async () => {
  const ses = session.defaultSession;

  await ses.clearCache();
  await ses.clearStorageData();

  setupSTTHandlers();
  createWindow();
  createTray();

  // 모델이 이미 다운로드된 상태면 백그라운드에서 사전 로드
  try {
    const { checkModel } = require('./stt/modelManager');
    const status = checkModel('whisper-large-v3');
    if (status.downloaded) {
      console.log('[STT] Model found, auto-preloading...');
      const { preloadModel: autoPreload } = require('./stt/transcriber');
      autoPreload().catch(err => console.warn('[STT] auto-preload failed:', err.message));
    }
  } catch (err) {
    console.warn('[STT] Auto-preload setup failed:', err.message);
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  try {
    const { shutdown } = require('./stt/transcriber');
    shutdown().catch(() => {});
  } catch {}
});

app.on('window-all-closed', () => {
  // 트레이에서만 종료 — 여기서는 아무것도 하지 않음
});

app.on('activate', () => {
  if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
  else createWindow();
});
