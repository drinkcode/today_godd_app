const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  stt: {
    checkModel: (name) => ipcRenderer.invoke('stt:check-model', name),
    downloadModel: (name) => ipcRenderer.invoke('stt:download-model', name),
    onDownloadProgress: (cb) => {
      ipcRenderer.on('stt:download-progress', (_event, data) => cb(data));
    },
    removeDownloadProgressListener: () => {
      ipcRenderer.removeAllListeners('stt:download-progress');
    },
    preloadModel: () => ipcRenderer.invoke('stt:preload-model'),
    transcribeFile: (filePath) => ipcRenderer.invoke('stt:transcribe-file', filePath),
    transcribeBlob: (buffer) => ipcRenderer.invoke('stt:transcribe-blob', buffer),
    startVadRecognition: () => ipcRenderer.invoke('stt:start-vad'),
    stopVadRecognition: () => ipcRenderer.invoke('stt:stop-vad'),
    feedAudioChunk: (buffer) => ipcRenderer.send('stt:feed-audio', buffer),
    onTranscriptPartial: (cb) => {
      ipcRenderer.on('stt:transcript-partial', (_event, text) => cb(text));
    },
    onTranscriptFinal: (cb) => {
      ipcRenderer.on('stt:transcript-final', (_event, text) => cb(text));
    },
    removeTranscriptListeners: () => {
      ipcRenderer.removeAllListeners('stt:transcript-partial');
      ipcRenderer.removeAllListeners('stt:transcript-final');
    },
    onTranscribeProgress: (cb) => {
      ipcRenderer.on('stt:transcribe-progress', (_event, data) => cb(data));
    },
    removeTranscribeProgressListener: () => {
      ipcRenderer.removeAllListeners('stt:transcribe-progress');
    },
    getProviderInfo: () => ipcRenderer.invoke('stt:get-provider-info'),
    getSystemCheck: () => ipcRenderer.invoke('stt:get-system-check'),
    setProvider: (setting) => ipcRenderer.invoke('stt:set-provider', setting),
    getEngineInfo: () => ipcRenderer.invoke('stt:get-engine-info'),
  },
});
