/**
 * 유튜브 스크립트 추출 모듈
 *
 * 에디터 모드에서 유튜브 URL을 감지하면 작업을 생성하고
 * 영상의 자막/스크립트를 추출하여 작업 설명에 표시합니다.
 */

import { parseYouTubeUrl } from './utils';
import { state } from './config';
import { canCreateTask } from './permissions';

interface TranscriptSegment {
    time: string;
    text: string;
}

interface TranscriptResult {
    video_id: string;
    title: string;
    channel: string;
    duration_seconds: number;
    thumbnail: string;
    transcript: TranscriptSegment[] | null;
}

let activeToast: HTMLElement | null = null;

/**
 * 텍스트에서 유튜브 URL을 감지하고 처리 플로우를 시작합니다.
 * 에디터 또는 AI 채팅의 paste 이벤트에서 호출됩니다.
 */
export function detectAndProcessYouTubeUrl(text: string): boolean {
    const videoId = parseYouTubeUrl(text.trim());
    if (!videoId) return false;

    // 편집 권한 확인
    if (!canCreateTask()) return false;

    // 이미 토스트가 표시 중이면 무시
    if (activeToast) return true;

    showDetectionToast(videoId, text.trim());
    return true;
}

/**
 * 유튜브 URL 감지 확인 토스트를 표시합니다.
 */
function showDetectionToast(videoId: string, url: string): void {
    const toast = document.createElement('div');
    toast.className = 'yt-detect-toast';
    toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <img class="yt-detect-toast-thumb" src="https://img.youtube.com/vi/${videoId}/default.jpg" alt="">
            <div class="yt-detect-toast-text">
                <strong>YouTube 영상 감지</strong>
                <span>작업을 생성하고 스크립트를 추출할까요?</span>
            </div>
        </div>
        <div class="yt-detect-toast-actions">
            <button class="yt-detect-toast-btn yt-detect-toast-btn-create">생성</button>
            <button class="yt-detect-toast-btn yt-detect-toast-btn-cancel">취소</button>
        </div>
    `;

    const createBtn = toast.querySelector('.yt-detect-toast-btn-create') as HTMLButtonElement;
    const cancelBtn = toast.querySelector('.yt-detect-toast-btn-cancel') as HTMLButtonElement;

    createBtn.addEventListener('click', () => {
        dismissToast(toast);
        createTaskWithTranscript(videoId, url);
    });

    cancelBtn.addEventListener('click', () => {
        dismissToast(toast);
    });

    document.body.appendChild(toast);
    activeToast = toast;

    // 8초 후 자동 소멸
    setTimeout(() => dismissToast(toast), 8000);
}

function dismissToast(toast: HTMLElement): void {
    if (toast.parentNode) {
        toast.classList.add('yt-detect-toast-exit');
        setTimeout(() => {
            toast.remove();
            if (activeToast === toast) activeToast = null;
        }, 300);
    }
}

/**
 * 작업을 생성하고 백그라운드에서 스크립트를 추출합니다.
 */
async function createTaskWithTranscript(videoId: string, url: string): Promise<void> {
    try {
        // 1. 스크립트 추출 (먼저 메타데이터+스크립트를 가져옴)
        const loadingToast = showLoadingToast();
        const result = await fetchTranscript(videoId);
        dismissToast(loadingToast);

        if (!result) {
            showErrorToast('스크립트 추출에 실패했습니다.');
            return;
        }

        // 2. 작업 생성
        const description = formatTranscriptDescription(result, url);
        const { addTaskFromAPI } = await import('./data');

        const taskResult = await addTaskFromAPI({
            name: result.title || `YouTube: ${videoId}`,
            description: description,
        });

        if (taskResult.success) {
            showSuccessToast('작업이 생성되고 스크립트가 추출되었습니다.');

            // 생성된 작업을 에디터에 로드
            if (taskResult.taskId && state.viewMode === 'editor') {
                const { loadTaskInEditor } = await import('./editorMode');
                state.selectedTaskIds.clear();
                state.selectedTaskIds.add(taskResult.taskId);
                loadTaskInEditor(taskResult.taskId);
            }
        } else {
            showErrorToast(`작업 생성 실패: ${taskResult.message}`);
        }
    } catch (err) {
        console.error('[YT] 스크립트 추출 오류:', err);
        showErrorToast('스크립트 추출 중 오류가 발생했습니다.');
    }
}

/**
 * 백엔드 API를 통해 유튜브 스크립트를 추출합니다.
 */
async function fetchTranscript(videoId: string): Promise<TranscriptResult | null> {
    try {
        const resp = await fetch('/api/ai/youtube-transcript', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ video_id: videoId }),
        });

        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            console.error('[YT] API 오류:', err);
            return null;
        }

        return await resp.json();
    } catch (err) {
        console.error('[YT] fetch 오류:', err);
        return null;
    }
}

/**
 * 스크립트 결과를 마크다운 포맷으로 변환합니다.
 */
function formatTranscriptDescription(result: TranscriptResult, url: string): string {
    const duration = formatDuration(result.duration_seconds);
    const parts: string[] = [];

    parts.push(`## [${result.title}](${url})`);
    parts.push('');
    parts.push(`**채널**: ${result.channel} | **길이**: ${duration}`);
    parts.push('');

    if (result.transcript && result.transcript.length > 0) {
        parts.push('---');
        parts.push('');
        parts.push('### 스크립트');
        parts.push('');
        for (const seg of result.transcript) {
            parts.push(`[${seg.time}] ${seg.text}`);
        }
    } else {
        parts.push('---');
        parts.push('');
        parts.push('*이 영상에서 자막을 찾을 수 없습니다.*');
    }

    return parts.join('\n');
}

function formatDuration(seconds: number): string {
    if (!seconds) return '알 수 없음';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
}

// ── 토스트 UI ──────────────────────────────────────────────

function showLoadingToast(): HTMLElement {
    const toast = document.createElement('div');
    toast.className = 'yt-detect-toast yt-loading-toast';
    toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <div class="yt-loading-spinner"></div>
            <div class="yt-detect-toast-text">
                <strong>스크립트 추출 중...</strong>
                <span>잠시만 기다려주세요</span>
            </div>
        </div>
    `;
    document.body.appendChild(toast);
    return toast;
}

function showSuccessToast(message: string): void {
    showSimpleToast(message, 'success');
}

function showErrorToast(message: string): void {
    showSimpleToast(message, 'error');
}

function showSimpleToast(message: string, type: 'success' | 'error'): void {
    const toast = document.createElement('div');
    toast.className = `yt-detect-toast yt-simple-toast yt-toast-${type}`;
    toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <span>${type === 'success' ? '&#10003;' : '&#10007;'}</span>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(toast);
    setTimeout(() => dismissToast(toast), 4000);
}
