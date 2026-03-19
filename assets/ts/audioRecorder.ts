/**
 * 브라우저 오디오 캡처 모듈
 *
 * getUserMedia → AudioWorklet/ScriptProcessor → PCM Float32 청크 추출
 * + AnalyserNode으로 레벨 미터 데이터 제공
 */

export interface AudioRecorderCallbacks {
    onAudioChunk: (pcm: Float32Array) => void;
    onLevelUpdate: (level: number) => void;
    onError: (error: Error) => void;
}

export interface AudioRecorderHandle {
    stop: () => void;
    pause: () => void;
    resume: () => void;
    isRecording: () => boolean;
}

const TARGET_SAMPLE_RATE = 16000;
const CHUNK_SIZE = 4096;

export async function startAudioCapture(callbacks: AudioRecorderCallbacks): Promise<AudioRecorderHandle> {
    let stream: MediaStream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: {
                channelCount: 1,
                sampleRate: { ideal: TARGET_SAMPLE_RATE },
                echoCancellation: true,
                noiseSuppression: true,
            },
        });
    } catch (err) {
        throw new Error('마이크 접근 권한이 필요합니다');
    }

    const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    // AudioWorkletNode (ScriptProcessorNode 폴백 포함)
    let processorNode: AudioNode;
    let paused = false;
    let recording = true;

    try {
        const workletCode = `
class PcmProcessor extends AudioWorkletProcessor {
  process(inputs, outputs, parameters) {
    const input = inputs[0]?.[0];
    if (input) this.port.postMessage(input);
    return true;
  }
}
registerProcessor('pcm-processor', PcmProcessor);
`;
        const blob = new Blob([workletCode], { type: 'application/javascript' });
        const workletUrl = URL.createObjectURL(blob);
        await audioCtx.audioWorklet.addModule(workletUrl);
        URL.revokeObjectURL(workletUrl);

        const workletNode = new AudioWorkletNode(audioCtx, 'pcm-processor');
        workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => {
            if (!recording || paused) return;
            const pcm = resampleIfNeeded(e.data, audioCtx.sampleRate, TARGET_SAMPLE_RATE);
            callbacks.onAudioChunk(pcm);
        };
        processorNode = workletNode;
    } catch {
        // AudioWorklet 실패 시 ScriptProcessorNode 폴백
        console.warn('[AudioRecorder] AudioWorklet unavailable, falling back to ScriptProcessorNode');
        const scriptNode = audioCtx.createScriptProcessor(CHUNK_SIZE, 1, 1);
        scriptNode.onaudioprocess = (e: AudioProcessingEvent) => {
            if (!recording || paused) return;
            const input = e.inputBuffer.getChannelData(0);
            const pcm = resampleIfNeeded(input, audioCtx.sampleRate, TARGET_SAMPLE_RATE);
            callbacks.onAudioChunk(pcm);
        };
        processorNode = scriptNode;
    }

    source.connect(processorNode);
    processorNode.connect(audioCtx.destination);

    // 레벨 미터 업데이트
    const levelData = new Uint8Array(analyser.frequencyBinCount);
    let animFrame = 0;
    const updateLevel = () => {
        if (!recording) return;
        analyser.getByteFrequencyData(levelData);
        let sum = 0;
        for (let i = 0; i < levelData.length; i++) sum += levelData[i];
        const avg = sum / levelData.length / 255;
        callbacks.onLevelUpdate(avg);
        animFrame = requestAnimationFrame(updateLevel);
    };
    updateLevel();

    const stop = () => {
        recording = false;
        cancelAnimationFrame(animFrame);
        processorNode.disconnect();
        source.disconnect();
        analyser.disconnect();
        stream.getTracks().forEach(t => t.stop());
        audioCtx.close();
    };

    return {
        stop,
        pause: () => { paused = true; },
        resume: () => { paused = false; },
        isRecording: () => recording && !paused,
    };
}

function resampleIfNeeded(input: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate === toRate) return new Float32Array(input);
    const ratio = fromRate / toRate;
    const newLength = Math.round(input.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
        const srcIdx = i * ratio;
        const lo = Math.floor(srcIdx);
        const hi = Math.min(lo + 1, input.length - 1);
        const frac = srcIdx - lo;
        result[i] = input[lo] * (1 - frac) + input[hi] * frac;
    }
    return result;
}
