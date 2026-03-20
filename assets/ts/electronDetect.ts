/**
 * Electron 환경 감지 유틸리티
 *
 * preload.js에서 노출한 electronAPI를 통해
 * 현재 Electron 데스크톱 앱인지 판별합니다.
 */

interface ElectronSTT {
    checkModel(name: string): Promise<{ downloaded: boolean; path?: string }>;
    downloadModel(name: string): Promise<{ success: boolean; path: string }>;
    preloadModel(): Promise<{ success: boolean }>;
    onDownloadProgress(cb: (data: { percent: number; transferred: number; total: number; speed: number }) => void): void;
    removeDownloadProgressListener(): void;
    transcribeFile(filePath: string): Promise<{ text: string; segments: { start: number; end: number; text: string }[] }>;
    transcribeBlob(buffer: ArrayBuffer): Promise<{ text: string; segments: { start: number; end: number; text: string }[] }>;
    startVadRecognition(): Promise<{ success: boolean }>;
    stopVadRecognition(): Promise<{ text: string }>;
    feedAudioChunk(buffer: ArrayBuffer): void;
    onTranscriptPartial(cb: (text: string) => void): void;
    onTranscriptFinal(cb: (text: string) => void): void;
    removeTranscriptListeners(): void;
    onTranscribeProgress(cb: (data: { index: number; total: number; text: string }) => void): void;
    removeTranscribeProgressListener(): void;
    getSystemCheck(): Promise<{
        hasNvidiaGpu: boolean;
        vramMB: number;
        driverVersion: string | null;
        driverSufficient: boolean;
        gpuName: string | null;
        totalRamMB: number;
        cpuCores: number;
        gpuSupported: boolean;
        cpuFallback: boolean;
    }>;
    getProviderInfo(): Promise<{
        provider: string;
        availableProviders: string[];
        setting: { provider: string; gpuDeviceId: number };
        gpus: { id: number; name: string }[];
    }>;
    setProvider(setting: { provider: string; gpuDeviceId?: number }): Promise<{
        provider: string;
        availableProviders: string[];
        setting: { provider: string; gpuDeviceId: number };
        gpus: { id: number; name: string }[];
    }>;
}

interface ElectronAPI {
    isElectron: true;
    platform: string;
    stt: ElectronSTT;
}

declare global {
    interface Window {
        electronAPI?: ElectronAPI;
    }
}

export function isElectron(): boolean {
    return !!window.electronAPI?.isElectron;
}

export function getElectronPlatform(): string | null {
    return window.electronAPI?.platform ?? null;
}

export function getElectronSTT(): ElectronSTT | null {
    return window.electronAPI?.stt ?? null;
}
