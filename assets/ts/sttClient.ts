/**
 * STT 클라이언트 (Electron IPC 브릿지)
 *
 * Electron 메인 프로세스의 whisper.cpp 기반 음성 인식과
 * 렌더러 프로세스를 연결합니다.
 */

import { getElectronSTT } from './electronDetect';
import { startAudioCapture, AudioRecorderHandle } from './audioRecorder';

// ── 모델 관리 ────────────────────────────────────────

export async function checkSTTModel(): Promise<boolean> {
    const stt = getElectronSTT();
    if (!stt) {
        console.error('[STT-Client] electronSTT not available');
        return false;
    }
    try {
        const result = await stt.checkModel();
        console.log('[STT-Client] checkModel result:', JSON.stringify(result));
        return result.downloaded;
    } catch (err) {
        console.error('[STT-Client] checkModel error:', err);
        return false;
    }
}

export async function downloadSTTModel(
    onProgress?: (data: { percent: number; transferred: number; total: number; speed: number }) => void
): Promise<boolean> {
    const stt = getElectronSTT();
    if (!stt) {
        console.error('[STT-Client] electronSTT not available for download');
        return false;
    }

    console.log('[STT-Client] Starting model + engine download...');

    if (onProgress) {
        stt.onDownloadProgress(onProgress);
    }

    try {
        const result = await stt.downloadModel();
        console.log('[STT-Client] Download result:', JSON.stringify(result));
        return result.success;
    } catch (err) {
        console.error('[STT-Client] downloadModel error:', err);
        throw err;
    } finally {
        stt.removeDownloadProgressListener();
    }
}

let _preloaded = false;

export async function ensureSTTModel(
    onProgress?: (data: { percent: number; transferred: number; total: number; speed: number }) => void
): Promise<boolean> {
    // 이미 preload 완료된 경우 재확인 불필요
    if (_preloaded) {
        console.log('[STT-Client] Model already preloaded, skipping check');
        return true;
    }
    console.log('[STT-Client] ensureSTTModel called');
    try {
        const ready = await checkSTTModel();
        if (!ready) {
            console.log('[STT-Client] Model not found, starting download...');
            const downloaded = await downloadSTTModel(onProgress);
            if (!downloaded) return false;
        } else {
            console.log('[STT-Client] Model already downloaded');
        }
        if (!_preloaded) {
            const stt = getElectronSTT();
            if (stt) {
                console.log('[STT-Client] Preloading model into memory...');
                await stt.preloadModel();
                console.log('[STT-Client] Model preloaded');
                _preloaded = true;
            }
        }
        return true;
    } catch (err) {
        console.error('[STT-Client] ensureSTTModel error:', err);
        return false;
    }
}

// ── 파일 음성 인식 ───────────────────────────────────

export async function transcribeAudioFile(
    file: File,
    onSegment?: (data: { index: number; total: number; text: string }) => void,
): Promise<{ text: string; segments: { start: number; end: number; text: string }[] }> {
    const stt = getElectronSTT();
    if (!stt) throw new Error('Electron STT를 사용할 수 없습니다');

    console.log('[STT-Client] transcribeAudioFile:', file.name, file.size, 'bytes');
    if (onSegment) {
        stt.onTranscribeProgress(onSegment);
    }
    try {
        // Electron File 객체에는 .path 속성이 있음 → 경로만 전달하여 메모리 절약
        const filePath = (file as any).path as string | undefined;
        let result;
        if (filePath) {
            console.log('[STT-Client] Using file path:', filePath);
            result = await stt.transcribeFile(filePath);
        } else {
            console.log('[STT-Client] No file path, falling back to ArrayBuffer');
            const buffer = await file.arrayBuffer();
            result = await stt.transcribeBlob(buffer);
        }
        console.log('[STT-Client] Transcription done, segments:', result.segments?.length);
        return result;
    } catch (err) {
        console.error('[STT-Client] transcribeAudioFile error:', err);
        throw err;
    } finally {
        stt.removeTranscribeProgressListener();
    }
}

// ── Provider 정보 ───────────────────────────────────

interface ProviderInfo {
    provider: string;
    availableProviders: string[];
    setting: { provider: string; gpuDeviceId: number };
    gpus: { id: number; name: string }[];
}

const defaultProviderInfo: ProviderInfo = {
    provider: 'cpu',
    availableProviders: ['cpu'],
    setting: { provider: 'auto', gpuDeviceId: 0 },
    gpus: [],
};

export async function getSTTProviderInfo(): Promise<ProviderInfo> {
    const stt = getElectronSTT();
    if (!stt) return defaultProviderInfo;
    try {
        return await stt.getProviderInfo();
    } catch {
        return defaultProviderInfo;
    }
}

export async function setSTTProvider(provider: string, gpuDeviceId?: number): Promise<ProviderInfo> {
    const stt = getElectronSTT();
    if (!stt) return defaultProviderInfo;
    try {
        return await stt.setProvider({ provider, gpuDeviceId });
    } catch {
        return defaultProviderInfo;
    }
}

// ── 시스템 사양 확인 ────────────────────────────────

export interface SystemCheckResult {
    gpuSupported: boolean;
    gpuName: string | null;
    vramMB: number;
    totalRamMB: number;
    cpuCores: number;
    driverVersion: string | null;
    driverSufficient: boolean;
    warning: string | null;
}

export async function checkSystemRequirements(): Promise<SystemCheckResult> {
    const stt = getElectronSTT();
    if (!stt) {
        return {
            gpuSupported: false, gpuName: null, vramMB: 0,
            totalRamMB: 0, cpuCores: 0, driverVersion: null, driverSufficient: false,
            warning: null,
        };
    }
    try {
        const info = await stt.getSystemCheck();
        let warning: string | null = null;

        if (info.gpuSupported) {
            // GPU 지원됨 — 경고 없음
        } else if (info.hasNvidiaGpu && !info.driverSufficient) {
            warning = `NVIDIA 드라이버를 업데이트하면 GPU 가속이 가능합니다. (현재: ${info.driverVersion || '알 수 없음'})`;
        } else if (info.hasNvidiaGpu && info.vramMB < 4000) {
            warning = `GPU VRAM이 부족하여 CPU 모드로 작동합니다. (${info.gpuName}, ${(info.vramMB / 1024).toFixed(1)}GB VRAM)`;
        } else {
            warning = 'GPU가 감지되지 않아 CPU 모드로 작동합니다. 인식 속도가 느릴 수 있습니다.';
        }

        return {
            gpuSupported: info.gpuSupported,
            gpuName: info.gpuName,
            vramMB: info.vramMB,
            totalRamMB: info.totalRamMB,
            cpuCores: info.cpuCores,
            driverVersion: info.driverVersion,
            driverSufficient: info.driverSufficient,
            warning,
        };
    } catch (err) {
        console.error('[STT-Client] checkSystemRequirements error:', err);
        return {
            gpuSupported: false, gpuName: null, vramMB: 0,
            totalRamMB: 0, cpuCores: 0, driverVersion: null, driverSufficient: false,
            warning: null,
        };
    }
}

// ── 실시간 녹음 + 인식 ──────────────────────────────

export interface LiveTranscriptionHandle {
    stop: () => Promise<string>;
    pause: () => void;
    resume: () => void;
    isRecording: () => boolean;
}

export async function startLiveTranscription(
    onPartial: (text: string) => void,
    onFinal: (text: string) => void,
    onLevel: (level: number) => void,
): Promise<LiveTranscriptionHandle> {
    const stt = getElectronSTT();
    if (!stt) throw new Error('Electron STT를 사용할 수 없습니다');

    // STT 세션 시작
    await stt.startVadRecognition();
    stt.onTranscriptPartial(onPartial);
    stt.onTranscriptFinal(onFinal);

    // 오디오 캡처 시작 → PCM 청크를 Electron으로 전송
    let recorder: AudioRecorderHandle;
    try {
        recorder = await startAudioCapture({
            onAudioChunk: (pcm) => {
                stt.feedAudioChunk(pcm.buffer as ArrayBuffer);
            },
            onLevelUpdate: onLevel,
            onError: (err) => console.error('Audio capture error:', err),
        });
    } catch (err) {
        await stt.stopVadRecognition();
        stt.removeTranscriptListeners();
        throw err;
    }

    return {
        stop: async () => {
            recorder.stop();
            const result = await stt.stopVadRecognition();
            stt.removeTranscriptListeners();
            return result.text;
        },
        pause: () => recorder.pause(),
        resume: () => recorder.resume(),
        isRecording: () => recorder.isRecording(),
    };
}
