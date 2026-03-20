/**
 * 콘텐츠 가져오기 시스템
 *
 * 에디터 모드에서 다양한 소스(YouTube, PDF, 웹사이트 등)로부터
 * 콘텐츠를 추출하여 작업으로 생성하는 범용 시스템.
 * ContentProvider 인터페이스를 통해 새 소스를 쉽게 추가할 수 있습니다.
 */

import { parseYouTubeUrl } from './utils';
import { state } from './config';
import { canCreateTask } from './permissions';
import { isElectron } from './electronDetect';
import { showDownloadPrompt } from './downloadPrompt';

// ── 타입 정의 ──────────────────────────────────────────────

export interface ExtractionResult {
    title: string;
    description: string;
    metadata?: Record<string, string>;
}

export interface ContentProvider {
    id: string;
    label: string;
    icon: string;
    category: 'link' | 'document' | 'media' | 'live';
    enabled: boolean;
    detect?(input: string): boolean;
    acceptsFile?(file: File): boolean;
    extract(input: string | File): Promise<ExtractionResult>;
}

// ── SVG 아이콘 ─────────────────────────────────────────────

const YOUTUBE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#FF0000"><path d="M23.5 6.2c-.3-1-1-1.8-2-2.1C19.6 3.5 12 3.5 12 3.5s-7.6 0-9.5.6c-1 .3-1.7 1.1-2 2.1C0 8.1 0 12 0 12s0 3.9.5 5.8c.3 1 1 1.8 2 2.1 1.9.6 9.5.6 9.5.6s7.6 0 9.5-.6c1-.3 1.7-1.1 2-2.1.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.5 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>';
const WEBPAGE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
const PDF_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
const DOCX_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2B579A" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><text x="8" y="17" font-size="7" fill="#2B579A" stroke="none" font-weight="bold">W</text></svg>';
const EXCEL_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#217346" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><text x="8" y="17" font-size="7" fill="#217346" stroke="none" font-weight="bold">X</text></svg>';
const PPT_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D24726" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><text x="8" y="17" font-size="7" fill="#D24726" stroke="none" font-weight="bold">P</text></svg>';
const HWP_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3E8EDE" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><text x="7" y="17" font-size="6" fill="#3E8EDE" stroke="none" font-weight="bold">한</text></svg>';
const VIDEO_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>';
const MIC_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';

// ── 프로바이더 레지스트리 ───────────────────────────────────

interface TranscriptSegment {
    time: string;
    text: string;
}

interface TranscriptAPIResult {
    video_id: string;
    title: string;
    channel: string;
    duration_seconds: number;
    thumbnail: string;
    transcript: TranscriptSegment[] | null;
}

function formatDuration(seconds: number): string {
    if (!seconds) return '';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
}

function formatTranscriptDescription(result: TranscriptAPIResult, url: string): string {
    const duration = formatDuration(result.duration_seconds);
    const parts: string[] = [];
    parts.push(`## [${result.title}](${url})`);
    parts.push('');
    parts.push(`**채널**: ${result.channel}${duration ? ` | **길이**: ${duration}` : ''}`);
    parts.push('');
    if (result.transcript && result.transcript.length > 0) {
        parts.push('---');
        parts.push('');
        parts.push('### 스크립트');
        parts.push('');
        for (const seg of result.transcript) {
            parts.push(`**${seg.time}** · ${seg.text}`);
            parts.push('');
        }
    } else {
        parts.push('---');
        parts.push('');
        parts.push('*이 영상에서 자막을 찾을 수 없습니다.*');
    }
    return parts.join('\n');
}

async function fetchTranscript(videoId: string): Promise<TranscriptAPIResult | null> {
    try {
        const resp = await fetch('/api/ai/youtube-transcript', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ video_id: videoId }),
        });
        if (!resp.ok) return null;
        return await resp.json();
    } catch {
        return null;
    }
}

const youtubeProvider: ContentProvider = {
    id: 'youtube',
    label: 'YouTube 스크립트',
    icon: YOUTUBE_SVG,
    category: 'link',
    enabled: true,
    detect: (input) => !!parseYouTubeUrl(input),
    extract: async (input) => {
        const videoId = parseYouTubeUrl(input as string);
        if (!videoId) throw new Error('유효한 YouTube URL이 아닙니다');
        const result = await fetchTranscript(videoId);
        if (!result) throw new Error('스크립트 분석에 실패했습니다');
        return {
            title: result.title || `YouTube: ${videoId}`,
            description: formatTranscriptDescription(result, input as string),
            metadata: {
                videoId,
                thumbnail: result.thumbnail,
                channel: result.channel,
                lineCount: String(result.transcript?.length || 0),
            },
        };
    },
};

function makePlaceholder(id: string, label: string, icon: string, category: ContentProvider['category']): ContentProvider {
    return {
        id, label, icon, category,
        enabled: false,
        extract: async () => { throw new Error('준비 중'); },
    };
}

// ── 프로바이더 설명 (런치패드 UI용) ──────────────────────
export const PROVIDER_DESCRIPTIONS: Record<string, string> = {
    youtube: '자막 분석',
    webpage: '본문 분석',
    pdf: '텍스트 분석',
    docx: '텍스트 분석',
    excel: '데이터 분석',
    ppt: '텍스트 분석',
    hwp: '텍스트 분석',
    'video-audio': '음성 인식',
    recording: '녹음 및 인식',
};

export const CATEGORIES: { key: ContentProvider['category']; label: string }[] = [
    { key: 'link', label: '링크' },
    { key: 'document', label: '문서' },
    { key: 'media', label: '미디어' },
    { key: 'live', label: '실시간' },
];

export const providers: ContentProvider[] = [
    youtubeProvider,
    makePlaceholder('webpage', '웹페이지', WEBPAGE_SVG, 'link'),
    makePlaceholder('pdf', 'PDF', PDF_SVG, 'document'),
    makePlaceholder('docx', 'DOCX', DOCX_SVG, 'document'),
    makePlaceholder('excel', 'Excel', EXCEL_SVG, 'document'),
    makePlaceholder('ppt', 'PPT', PPT_SVG, 'document'),
    makePlaceholder('hwp', '한글', HWP_SVG, 'document'),
    {
        id: 'video-audio',
        label: '영상/음성',
        icon: VIDEO_SVG,
        category: 'media' as const,
        enabled: true,
        acceptsFile: (file: File) => file.type.startsWith('video/') || file.type.startsWith('audio/'),
        extract: async (input: string | File) => {
            if (!isElectron()) {
                showDownloadPrompt();
                throw new Error('데스크톱 앱에서 사용 가능합니다');
            }
            const { ensureSTTModel, transcribeAudioFile } = await import('./sttClient');
            const modelReady = await ensureSTTModel();
            if (!modelReady) throw new Error('음성 인식 모델 준비에 실패했습니다');
            const file = input as File;
            const result = await transcribeAudioFile(file);
            return {
                title: `음성 인식: ${file.name}`,
                description: formatSTTDescription(file.name, result.text, result.segments),
            };
        },
    },
    {
        id: 'recording',
        label: '실시간 녹음',
        icon: MIC_SVG,
        category: 'live' as const,
        enabled: true,
        extract: async () => {
            if (!isElectron()) {
                showDownloadPrompt();
                throw new Error('데스크톱 앱에서 사용 가능합니다');
            }
            throw new Error('녹음은 별도 UI에서 처리됩니다');
        },
    },
];

// ── STT 결과 포맷 ────────────────────────────────────────

function formatSTTTimestamp(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
}

function formatSTTDescription(fileName: string, fullText: string, segments?: { start: number; end: number; text: string }[]): string {
    const parts: string[] = [];
    parts.push(`## 음성 인식: ${fileName}`);
    parts.push('');
    if (segments && segments.length > 0) {
        parts.push('---');
        parts.push('');
        for (const seg of segments) {
            parts.push(`**${formatSTTTimestamp(seg.start)}** · ${seg.text}`);
            parts.push('');
        }
    } else if (fullText) {
        parts.push(fullText);
    } else {
        parts.push('*음성을 인식할 수 없습니다.*');
    }
    return parts.join('\n');
}

// ── 녹음 세션 상태 ──────────────────────────────────────

let activeRecordingHandle: any = null;

// ── 팝오버 UI ──────────────────────────────────────────────

let currentPopover: HTMLElement | null = null;
let currentOverlay: HTMLElement | null = null;
let isProcessingContent = false;

export function toggleImportPopover(anchorBtn: HTMLElement): void {
    if (currentPopover) {
        closePopover();
        return;
    }

    const popover = document.createElement('div');
    popover.className = 'import-popover';
    currentPopover = popover;

    renderMainView(popover);

    // 위치 계산: 버튼 아래
    // 반투명 오버레이 (클릭 흡수 + 딤 처리)
    const overlay = document.createElement('div');
    overlay.className = 'import-popover-overlay';
    document.body.appendChild(overlay);
    currentOverlay = overlay;

    const toolbar = anchorBtn.closest('.editor-toolbar') as HTMLElement;
    if (toolbar && toolbar.style.display !== 'none') {
        toolbar.style.position = 'relative';
        toolbar.appendChild(popover);
    } else {
        // 런치패드 상태: toolbar가 숨겨져 있으므로 화면 중앙에 모달로 표시
        popover.style.position = 'fixed';
        popover.style.top = '50%';
        popover.style.left = '50%';
        popover.style.transform = 'translate(-50%, -50%)';
        document.body.appendChild(popover);
    }

    // 오버레이 클릭 → 녹음/분석 중이 아니면 닫기
    overlay.addEventListener('click', handleOverlayClick);

    // ESC 닫기
    document.addEventListener('keydown', handleEscKey);
}

function closePopover(): void {
    if (currentOverlay) {
        currentOverlay.remove();
        currentOverlay = null;
    }
    if (currentPopover) {
        currentPopover.remove();
        currentPopover = null;
    }
    isProcessingContent = false;
    document.removeEventListener('keydown', handleEscKey);
}

/** 녹음/분석 중인지 확인 */
function isActiveSession(): boolean {
    return !!(activeRecordingHandle || isProcessingContent);
}

function handleOverlayClick(): void {
    if (isActiveSession()) return; // 녹음/분석 중에는 닫지 않음
    closePopover();
}

function handleEscKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
        if (isActiveSession()) return; // 녹음/분석 중에는 ESC 무시
        closePopover();
    }
}

/** 런치패드에서 특정 프로바이더의 상세 뷰를 팝오버로 바로 여는 헬퍼 */
export function openProviderById(providerId: string, anchorBtn: HTMLElement, prefilledUrl?: string): void {
    if (currentPopover) closePopover();

    const provider = providers.find(p => p.id === providerId);
    if (!provider || !provider.enabled) return;

    const popover = document.createElement('div');
    popover.className = 'import-popover';
    currentPopover = popover;

    // 반투명 오버레이
    const overlay = document.createElement('div');
    overlay.className = 'import-popover-overlay';
    document.body.appendChild(overlay);
    currentOverlay = overlay;

    const toolbar = anchorBtn.closest('.editor-toolbar') as HTMLElement;
    if (toolbar && toolbar.style.display !== 'none') {
        toolbar.style.position = 'relative';
        toolbar.appendChild(popover);
    } else {
        popover.style.position = 'fixed';
        popover.style.top = '50%';
        popover.style.left = '50%';
        popover.style.transform = 'translate(-50%, -50%)';
        document.body.appendChild(popover);
    }

    renderProviderView(popover, provider, prefilledUrl, true);

    overlay.addEventListener('click', handleOverlayClick);
    document.addEventListener('keydown', handleEscKey);
}

// ── 메인 뷰: 소스 그리드 ──────────────────────────────────

function renderMainView(popover: HTMLElement): void {
    let html = `
        <div class="import-popover-title">콘텐츠 가져오기</div>
        <div class="import-smart-input-wrap">
            <input type="text" class="import-smart-input" placeholder="URL 붙여넣기..." autocomplete="off">
        </div>
    `;

    for (const cat of CATEGORIES) {
        const items = providers.filter(p => p.category === cat.key);
        if (items.length === 0) continue;

        html += `<div class="import-category-label">${cat.label}</div>`;
        html += `<div class="import-provider-grid">`;
        for (const p of items) {
            const disabledClass = p.enabled ? '' : ' disabled';
            const badge = p.enabled ? '' : '<span class="import-provider-badge">준비 중</span>';
            html += `
                <button class="import-provider-item${disabledClass}" data-provider-id="${p.id}">
                    <span class="import-provider-icon">${p.icon}</span>
                    <span class="import-provider-label">${p.label}</span>
                    ${badge}
                </button>
            `;
        }
        html += `</div>`;
    }

    popover.innerHTML = html;

    // 스마트 입력 필드 이벤트
    const smartInput = popover.querySelector('.import-smart-input') as HTMLInputElement;
    if (smartInput) {
        smartInput.addEventListener('paste', (e) => {
            setTimeout(() => {
                const text = smartInput.value.trim();
                if (!text) return;
                for (const p of providers) {
                    if (p.enabled && p.detect?.(text)) {
                        renderProviderView(popover, p, text);
                        return;
                    }
                }
            }, 0);
        });

        smartInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const text = smartInput.value.trim();
                if (!text) return;
                for (const p of providers) {
                    if (p.enabled && p.detect?.(text)) {
                        renderProviderView(popover, p, text);
                        return;
                    }
                }
            }
        });

        // 클립보드 자동 감지
        navigator.clipboard?.readText?.().then(text => {
            if (text) {
                for (const p of providers) {
                    if (p.enabled && p.detect?.(text)) {
                        smartInput.value = text;
                        smartInput.select();
                        return;
                    }
                }
            }
        }).catch(() => {});
    }

    // 프로바이더 클릭
    popover.querySelectorAll('.import-provider-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = (btn as HTMLElement).dataset.providerId;
            const provider = providers.find(p => p.id === id);
            if (!provider) return;
            if (!provider.enabled) {
                showTemporaryTooltip(btn as HTMLElement, '준비 중인 기능입니다');
                return;
            }
            renderProviderView(popover, provider);
        });
    });
}

function showTemporaryTooltip(el: HTMLElement, msg: string): void {
    const existing = el.querySelector('.import-tooltip');
    if (existing) return;

    const tooltip = document.createElement('span');
    tooltip.className = 'import-tooltip';
    tooltip.textContent = msg;
    el.appendChild(tooltip);
    setTimeout(() => tooltip.remove(), 2000);
}

// ── 프로바이더 상세 뷰 ────────────────────────────────────

function renderProviderView(popover: HTMLElement, provider: ContentProvider, prefilledUrl?: string, directOpen?: boolean): void {
    // Electron 전용 기능: 웹에서는 다운로드 유도
    if ((provider.id === 'video-audio' || provider.id === 'recording') && !isElectron()) {
        showDownloadPrompt();
        return;
    }

    if (provider.category === 'media') {
        renderMediaProviderView(popover, provider, directOpen);
        return;
    }
    if (provider.category === 'live') {
        renderLiveProviderView(popover, provider, directOpen);
        return;
    }

    const backBtnHtml = directOpen
        ? '<button class="import-detail-back">&times;</button>'
        : '<button class="import-detail-back">&larr;</button>';

    let inputHtml = '';
    if (provider.category === 'link') {
        inputHtml = `
            <div class="import-detail-input-row">
                <input type="text" class="import-detail-input" placeholder="${provider.label} URL 입력..." value="${prefilledUrl || ''}" autocomplete="off">
                <button class="import-detail-extract-btn">분석</button>
            </div>
        `;
    }

    popover.innerHTML = `
        <div class="import-detail-header">
            ${backBtnHtml}
            <span class="import-detail-title">${provider.icon} ${provider.label}</span>
        </div>
        ${inputHtml}
        <div class="import-detail-status"></div>
    `;

    // 뒤로가기 / 닫기
    popover.querySelector('.import-detail-back')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (directOpen) closePopover();
        else renderMainView(popover);
    });

    const input = popover.querySelector('.import-detail-input') as HTMLInputElement;
    const extractBtn = popover.querySelector('.import-detail-extract-btn') as HTMLButtonElement;
    const statusArea = popover.querySelector('.import-detail-status') as HTMLElement;

    if (input) {
        input.focus();
        if (prefilledUrl) input.select();
    }

    const doExtract = () => {
        if (!input?.value.trim()) return;
        handleExtraction(provider, input.value.trim(), statusArea);
    };

    extractBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        doExtract();
    });
    input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') doExtract();
    });

    // prefilled URL이 있으면 자동 추출
    if (prefilledUrl) {
        handleExtraction(provider, prefilledUrl, statusArea);
    }
}

// ── 미디어 프로바이더 뷰 (파일 업로드) ─────────────────

function renderMediaProviderView(popover: HTMLElement, provider: ContentProvider, directOpen?: boolean): void {
    const backBtnHtml = directOpen
        ? '<button class="import-detail-back">&times;</button>'
        : '<button class="import-detail-back">&larr;</button>';

    popover.innerHTML = `
        <div class="import-detail-header">
            ${backBtnHtml}
            <span class="import-detail-title">${provider.icon} ${provider.label}</span>
        </div>
        <div class="import-file-dropzone" id="importDropzone">
            <div class="import-file-dropzone-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted, #999)" stroke-width="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
            </div>
            <p class="import-file-dropzone-text">영상/음성 파일을 드래그하거나 클릭하여 선택</p>
            <p class="import-file-dropzone-hint">MP4, MP3, WAV, M4A, WebM 등</p>
            <input type="file" class="import-file-input" accept="video/*,audio/*" style="display:none">
        </div>
        <div class="import-detail-status"></div>
    `;

    const backBtn = popover.querySelector('.import-detail-back') as HTMLElement;
    const dropzone = popover.querySelector('#importDropzone') as HTMLElement;
    const fileInput = popover.querySelector('.import-file-input') as HTMLInputElement;
    const statusArea = popover.querySelector('.import-detail-status') as HTMLElement;

    backBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (directOpen) closePopover();
        else renderMainView(popover);
    });

    // 클릭으로 파일 선택
    dropzone.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    // 드래그 & 드롭
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
        const file = e.dataTransfer?.files[0];
        if (file && (file.type.startsWith('video/') || file.type.startsWith('audio/'))) {
            handleMediaFile(provider, file, statusArea, dropzone);
        }
    });

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file) handleMediaFile(provider, file, statusArea, dropzone);
    });
}

function getProviderLabel(provider: string): string {
    switch (provider) {
        case 'cuda': return 'CUDA';
        case 'directml': return 'DirectML';
        case 'cpu': return 'CPU';
        default: return provider.toUpperCase();
    }
}

function buildGpuSettingHTML(info: { provider: string; availableProviders?: string[]; setting: { provider: string; gpuDeviceId: number }; gpus: { id: number; name: string }[] }): string {
    const setting = info.setting || { provider: 'auto', gpuDeviceId: 0 };
    const gpus = info.gpus || [];
    const available = info.availableProviders || ['cpu'];
    const hasGpu = available.some(p => p !== 'cpu');

    // 현재 표시 레이블
    let currentLabel: string;
    if (setting.provider === 'auto') {
        currentLabel = '자동' + (info.provider !== 'cpu' ? ` (${getProviderLabel(info.provider)})` : '');
    } else if (setting.provider === 'cpu') {
        currentLabel = 'CPU';
    } else {
        const gpu = gpus[setting.gpuDeviceId];
        currentLabel = gpu ? `${gpu.name}` : getProviderLabel(setting.provider);
    }

    let optionsHTML = `
        <div class="import-gpu-option${setting.provider === 'auto' ? ' active' : ''}" data-provider="auto" data-device-id="0">자동 (권장)</div>
        <div class="import-gpu-option${setting.provider === 'cpu' ? ' active' : ''}" data-provider="cpu" data-device-id="0">CPU</div>
    `;

    // GPU provider별 GPU 목록 표시
    if (hasGpu && gpus.length > 0) {
        for (const gpuProvider of available.filter(p => p !== 'cpu')) {
            optionsHTML += '<div class="import-gpu-separator"></div>';
            for (const gpu of gpus) {
                const isActive = setting.provider === gpuProvider && setting.gpuDeviceId === gpu.id;
                optionsHTML += `<div class="import-gpu-option${isActive ? ' active' : ''}" data-provider="${gpuProvider}" data-device-id="${gpu.id}">${gpu.name} (${getProviderLabel(gpuProvider)})</div>`;
            }
        }
    } else if (hasGpu) {
        for (const gpuProvider of available.filter(p => p !== 'cpu')) {
            optionsHTML += '<div class="import-gpu-separator"></div>';
            const isActive = setting.provider === gpuProvider;
            optionsHTML += `<div class="import-gpu-option${isActive ? ' active' : ''}" data-provider="${gpuProvider}" data-device-id="0">${getProviderLabel(gpuProvider)}</div>`;
        }
    }

    return `
        <button class="import-gpu-toggle" type="button">&#9881; ${currentLabel}</button>
        <div class="import-gpu-dropdown" style="display:none">${optionsHTML}</div>
    `;
}

async function handleMediaFile(provider: ContentProvider, file: File, statusArea: HTMLElement, dropzone: HTMLElement): Promise<void> {
    dropzone.style.display = 'none';
    isProcessingContent = true;

    // 모델 확인 + 다운로드
    statusArea.innerHTML = `
        <div class="import-stt-progress">
            <div class="import-file-info">
                <span class="import-file-name">${file.name}</span>
                <span class="import-file-size">${(file.size / (1024 * 1024)).toFixed(1)} MB</span>
            </div>
            <div class="import-stt-status-text">음성 인식 모델 확인 중...</div>
            <div class="import-progress-bar-wrap"><div class="import-progress-bar" style="width:0%"></div></div>
        </div>
    `;

    const progressBar = statusArea.querySelector('.import-progress-bar') as HTMLElement;
    const statusText = statusArea.querySelector('.import-stt-status-text') as HTMLElement;

    try {
        const { ensureSTTModel, transcribeAudioFile, getSTTProviderInfo, setSTTProvider, checkSystemRequirements } = await import('./sttClient');

        // 시스템 사양 경고 표시
        const sysCheck = await checkSystemRequirements();
        if (sysCheck.warning) {
            const warningEl = document.createElement('div');
            warningEl.className = 'import-stt-warning';
            warningEl.textContent = sysCheck.warning;
            statusArea.querySelector('.import-stt-progress')?.prepend(warningEl);
        }

        const ready = await ensureSTTModel((data) => {
            statusText.textContent = `모델 다운로드 중... ${data.percent.toFixed(0)}%`;
            progressBar.style.width = `${data.percent}%`;
        });
        if (!ready) throw new Error('모델 준비 실패');

        let providerInfo = await getSTTProviderInfo();
        const updateStatusText = () => {
            const isCPU = providerInfo.provider === 'cpu';
            const gpuName = !isCPU && providerInfo.gpus?.length
                ? ` - ${providerInfo.gpus[providerInfo.setting?.gpuDeviceId || 0]?.name || 'GPU'}`
                : '';
            statusText.textContent = isCPU
                ? '음성 인식 중... (시간이 걸릴 수 있습니다)'
                : `음성 인식 중...${gpuName}`;
        };
        updateStatusText();
        progressBar.style.width = '0%';

        // GPU 설정 드롭다운
        const sttProgress = statusArea.querySelector('.import-stt-progress');
        if (sttProgress) {
            const gpuSettingEl = document.createElement('div');
            gpuSettingEl.className = 'import-gpu-setting';
            gpuSettingEl.innerHTML = buildGpuSettingHTML(providerInfo);
            sttProgress.insertBefore(gpuSettingEl, statusText.nextSibling);

            gpuSettingEl.querySelector('.import-gpu-toggle')?.addEventListener('click', () => {
                const dropdown = gpuSettingEl.querySelector('.import-gpu-dropdown') as HTMLElement;
                if (dropdown) dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
            });

            gpuSettingEl.addEventListener('click', async (e) => {
                const option = (e.target as HTMLElement).closest('[data-provider]') as HTMLElement;
                if (!option) return;
                const newProvider = option.dataset.provider!;
                const newDeviceId = parseInt(option.dataset.deviceId || '0', 10);

                const dropdown = gpuSettingEl.querySelector('.import-gpu-dropdown') as HTMLElement;
                if (dropdown) dropdown.style.display = 'none';

                statusText.textContent = '설정 변경 중...';
                providerInfo = await setSTTProvider(newProvider, newDeviceId);
                gpuSettingEl.innerHTML = buildGpuSettingHTML(providerInfo);
                updateStatusText();
            });
        }

        // 실시간 텍스트 표시 영역 추가
        let liveTranscript = statusArea.querySelector('.import-recording-transcript') as HTMLElement;
        if (!liveTranscript) {
            liveTranscript = document.createElement('div');
            liveTranscript.className = 'import-recording-transcript';
            liveTranscript.innerHTML = '<p class="import-recording-live-text"></p>';
            sttProgress?.appendChild(liveTranscript);
        }
        const liveText = liveTranscript.querySelector('.import-recording-live-text') as HTMLElement;

        const result = await transcribeAudioFile(file, (seg) => {
            if (liveText) {
                liveText.textContent += seg.text + ' ';
                liveTranscript.scrollTop = liveTranscript.scrollHeight;
            }
            let progress = '';
            if (seg.duration && seg.duration > 0 && seg.end) {
                const percent = Math.min(Math.round(seg.end / seg.duration * 100), 99);
                progress = `${percent}%`;
                progressBar.style.width = `${percent}%`;
            } else if (seg.total > 0) {
                progress = `(${seg.index + 1}/${seg.total})`;
            }
            statusText.textContent = `음성 인식 중... ${progress}`;
        });

        if (!canCreateTask()) {
            statusArea.innerHTML = '<div class="import-detail-error">편집 권한이 없습니다</div>';
            return;
        }

        const description = formatSTTDescription(file.name, result.text, result.segments);
        const { addTaskFromAPI } = await import('./data');
        const taskResult = await addTaskFromAPI({
            name: `음성 인식: ${file.name}`,
            description,
        });

        if (taskResult.success) {
            if (taskResult.taskId && state.viewMode === 'editor') {
                const { loadTaskInEditor } = await import('./editorMode');
                state.selectedTaskIds.clear();
                state.selectedTaskIds.add(taskResult.taskId);
                loadTaskInEditor(taskResult.taskId);
            }
            closePopover();
        } else {
            statusArea.innerHTML = `<div class="import-detail-error">작업 생성 실패: ${taskResult.message}</div>`;
        }
    } catch (err: any) {
        console.error('[STT-Import] handleMediaFile error:', err);
        statusArea.innerHTML = `<div class="import-detail-error">${err.message || '음성 인식에 실패했습니다'}</div>`;
        dropzone.style.display = '';
    } finally {
        isProcessingContent = false;
    }
}

// ── 실시간 녹음 프로바이더 뷰 ──────────────────────────

function renderLiveProviderView(popover: HTMLElement, provider: ContentProvider, directOpen?: boolean): void {
    const backBtnHtml = directOpen
        ? '<button class="import-detail-back">&times;</button>'
        : '<button class="import-detail-back">&larr;</button>';

    popover.innerHTML = `
        <div class="import-detail-header">
            ${backBtnHtml}
            <span class="import-detail-title">${provider.icon} ${provider.label}</span>
        </div>
        <div class="import-recording-ui">
            <div class="import-recording-model-status" id="recordingModelStatus">
                <div class="import-stt-status-text">음성 인식 모델 확인 중...</div>
                <div class="import-progress-bar-wrap"><div class="import-progress-bar" style="width:0%"></div></div>
            </div>
            <div class="import-recording-controls" id="recordingControls" style="display:none">
                <div class="import-recording-level-wrap">
                    <div class="import-recording-level-bar" id="recordingLevel"></div>
                </div>
                <div class="import-recording-time" id="recordingTime">00:00</div>
                <div class="import-recording-btns">
                    <button class="import-recording-btn record" id="recordStartBtn" title="녹음 시작">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8"/></svg>
                    </button>
                    <button class="import-recording-btn stop" id="recordStopBtn" style="display:none" title="녹음 중지">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
                    </button>
                </div>
                <div class="import-recording-transcript" id="recordingTranscript">
                    <p class="import-recording-placeholder">녹음 버튼을 눌러 시작하세요</p>
                </div>
                <div class="import-recording-actions" id="recordingActions" style="display:none">
                    ${!directOpen ? '<button class="import-detail-extract-btn" id="recordInsertBtn">에디터에 삽입</button>' : ''}
                    <button class="import-detail-extract-btn${directOpen ? '' : ' secondary'}" id="recordNewTaskBtn">${directOpen ? '새 노트로 저장' : '새 작업 생성'}</button>
                </div>
            </div>
        </div>
    `;

    const backBtn = popover.querySelector('.import-detail-back') as HTMLElement;
    const modelStatus = popover.querySelector('#recordingModelStatus') as HTMLElement;
    const controls = popover.querySelector('#recordingControls') as HTMLElement;
    const startBtn = popover.querySelector('#recordStartBtn') as HTMLElement;
    const stopBtn = popover.querySelector('#recordStopBtn') as HTMLElement;
    const levelBar = popover.querySelector('#recordingLevel') as HTMLElement;
    const timeDisplay = popover.querySelector('#recordingTime') as HTMLElement;
    const transcriptArea = popover.querySelector('#recordingTranscript') as HTMLElement;
    const actionsArea = popover.querySelector('#recordingActions') as HTMLElement;
    const insertBtn = popover.querySelector('#recordInsertBtn') as HTMLElement;
    const newTaskBtn = popover.querySelector('#recordNewTaskBtn') as HTMLElement;

    let fullTranscript = '';
    let recordingStartTime = 0;
    let timerInterval = 0;

    backBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeRecordingHandle) {
            if (!confirm('녹음을 중단하시겠습니까?')) return;
            activeRecordingHandle.stop();
            activeRecordingHandle = null;
        }
        if (timerInterval) clearInterval(timerInterval);
        if (directOpen) closePopover();
        else renderMainView(popover);
    });

    // 모델 확인
    initRecordingModel(modelStatus, controls);

    startBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        startBtn.style.display = 'none';
        stopBtn.style.display = '';
        transcriptArea.innerHTML = `
            <div class="import-recording-waiting">
                <div class="import-loading-spinner"></div>
                <span>음성을 듣고 있습니다... 30초 후 첫 인식 결과가 표시됩니다</span>
            </div>
            <p class="import-recording-live-text"></p>
        `;
        fullTranscript = '';
        actionsArea.style.display = 'none';

        recordingStartTime = Date.now();
        timerInterval = window.setInterval(() => {
            const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
            const m = Math.floor(elapsed / 60);
            const s = elapsed % 60;
            timeDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }, 1000);

        try {
            const { startLiveTranscription } = await import('./sttClient');
            activeRecordingHandle = await startLiveTranscription(
                (partial) => {
                    const waiting = transcriptArea.querySelector('.import-recording-waiting');
                    if (waiting) waiting.remove();
                    const liveText = transcriptArea.querySelector('.import-recording-live-text');
                    if (liveText) liveText.textContent = partial;
                },
                (final) => {
                    fullTranscript += final + ' ';
                    const liveText = transcriptArea.querySelector('.import-recording-live-text');
                    if (liveText) liveText.textContent = fullTranscript;
                },
                (level) => {
                    levelBar.style.width = `${Math.min(level * 100, 100)}%`;
                },
            );
        } catch (err: any) {
            console.error('[STT-Import] startRecording error:', err);
            clearInterval(timerInterval);
            startBtn.style.display = '';
            stopBtn.style.display = 'none';
            transcriptArea.innerHTML = `<div class="import-detail-error">${err.message}</div>`;
        }
    });

    stopBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        clearInterval(timerInterval);
        stopBtn.style.display = 'none';
        startBtn.style.display = '';
        levelBar.style.width = '0%';

        // 대기 메시지를 "분석 중..."으로 변경
        const waiting = transcriptArea.querySelector('.import-recording-waiting');
        if (waiting) {
            const span = waiting.querySelector('span');
            if (span) span.textContent = '마지막 음성 분석 중...';
        }

        if (activeRecordingHandle) {
            const finalText = await activeRecordingHandle.stop();
            activeRecordingHandle = null;
            if (finalText) fullTranscript = finalText;
        }

        // 대기 메시지 제거
        const waitingAfter = transcriptArea.querySelector('.import-recording-waiting');
        if (waitingAfter) waitingAfter.remove();
        const liveText = transcriptArea.querySelector('.import-recording-live-text');
        if (liveText) liveText.textContent = fullTranscript;

        if (fullTranscript.trim()) {
            actionsArea.style.display = '';
        }
    });

    insertBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!fullTranscript.trim()) return;
        const { getCurrentEditorTaskId, insertTextAtCursor } = await import('./editorMode');
        if (getCurrentEditorTaskId()) {
            insertTextAtCursor('\n\n' + fullTranscript.trim() + '\n');
        }
        closePopover();
    });

    newTaskBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!fullTranscript.trim() || !canCreateTask()) return;
        const { addTaskFromAPI } = await import('./data');
        const now = new Date().toLocaleString('ko-KR');
        const taskResult = await addTaskFromAPI({
            name: `녹음 ${now}`,
            description: fullTranscript.trim(),
        });
        if (taskResult.success) {
            if (taskResult.taskId && state.viewMode === 'editor') {
                const { loadTaskInEditor } = await import('./editorMode');
                state.selectedTaskIds.clear();
                state.selectedTaskIds.add(taskResult.taskId);
                loadTaskInEditor(taskResult.taskId);
            }
            closePopover();
        }
    });
}

async function initRecordingModel(modelStatus: HTMLElement, controls: HTMLElement): Promise<void> {
    const progressBar = modelStatus.querySelector('.import-progress-bar') as HTMLElement;
    const statusText = modelStatus.querySelector('.import-stt-status-text') as HTMLElement;

    try {
        const { ensureSTTModel, checkSystemRequirements } = await import('./sttClient');

        // 시스템 사양 경고 표시
        const sysCheck = await checkSystemRequirements();
        if (sysCheck.warning) {
            const warningEl = document.createElement('div');
            warningEl.className = 'import-stt-warning';
            warningEl.textContent = sysCheck.warning;
            modelStatus.prepend(warningEl);
        }

        const ready = await ensureSTTModel((data) => {
            statusText.textContent = `모델 다운로드 중... ${data.percent.toFixed(0)}%`;
            progressBar.style.width = `${data.percent}%`;
        });
        if (!ready) throw new Error('모델 준비 실패');
        modelStatus.style.display = 'none';
        controls.style.display = '';
    } catch (err: any) {
        console.error('[STT-Import] initRecordingModel error:', err);
        statusText.textContent = err.message || '모델 준비에 실패했습니다';
        statusText.style.color = 'var(--theme-danger, #e53935)';
    }
}

// ── 추출 + 작업 생성 ──────────────────────────────────────

async function handleExtraction(provider: ContentProvider, input: string, statusArea: HTMLElement): Promise<void> {
    // 로딩 상태
    let loadingHtml = '<div class="import-detail-loading"><div class="import-loading-spinner"></div><span>분석 중...</span></div>';

    // YouTube일 때 썸네일 표시
    if (provider.id === 'youtube') {
        const videoId = parseYouTubeUrl(input);
        if (videoId) {
            loadingHtml = `
                <div class="import-detail-loading">
                    <img class="import-detail-thumb" src="https://img.youtube.com/vi/${videoId}/default.jpg" alt="">
                    <div class="import-detail-loading-info">
                        <div class="import-loading-spinner"></div>
                        <span>스크립트 분석 중...</span>
                    </div>
                </div>
            `;
        }
    }

    statusArea.innerHTML = loadingHtml;
    isProcessingContent = true;

    try {
        const result = await provider.extract(input);

        // 작업 생성
        if (!canCreateTask()) {
            statusArea.innerHTML = '<div class="import-detail-error">편집 권한이 없습니다</div>';
            return;
        }

        const { addTaskFromAPI } = await import('./data');
        const taskResult = await addTaskFromAPI({
            name: result.title,
            description: result.description,
        });

        if (taskResult.success) {
            // 자동으로 해당 작업으로 전환
            if (taskResult.taskId && state.viewMode === 'editor') {
                const { loadTaskInEditor } = await import('./editorMode');
                state.selectedTaskIds.clear();
                state.selectedTaskIds.add(taskResult.taskId);
                loadTaskInEditor(taskResult.taskId);
            }
            closePopover();
        } else {
            statusArea.innerHTML = `<div class="import-detail-error">작업 생성 실패: ${taskResult.message}</div>`;
        }
    } catch (err: any) {
        statusArea.innerHTML = `<div class="import-detail-error">${err.message || '분석에 실패했습니다'}</div>`;
    } finally {
        isProcessingContent = false;
    }
}

// ── 에디터 붙여넣기 감지 (인라인 알림 바) ──────────────────

export function detectContentFromPaste(text: string): boolean {
    const trimmed = text.trim();
    if (!trimmed || !canCreateTask()) return false;

    for (const p of providers) {
        if (p.enabled && p.detect?.(trimmed)) {
            showInlineDetectionBar(p, trimmed);
            return true;
        }
    }
    return false;
}

let activeBar: HTMLElement | null = null;

function showInlineDetectionBar(provider: ContentProvider, input: string): void {
    // 기존 바 제거
    if (activeBar) {
        activeBar.remove();
        activeBar = null;
    }

    const editorPanel = document.getElementById('editorPanel');
    if (!editorPanel) return;

    const bar = document.createElement('div');
    bar.className = 'content-detect-bar';
    bar.innerHTML = `
        <span class="content-detect-bar-icon">${provider.icon}</span>
        <span class="content-detect-bar-text">${provider.label} 감지</span>
        <button class="content-detect-bar-btn content-detect-bar-extract">분석하기</button>
        <button class="content-detect-bar-btn content-detect-bar-dismiss">무시</button>
    `;

    const toolbar = editorPanel.querySelector('.editor-toolbar');
    if (toolbar) toolbar.after(bar);
    else editorPanel.prepend(bar);

    activeBar = bar;

    bar.querySelector('.content-detect-bar-extract')?.addEventListener('click', async () => {
        bar.remove();
        activeBar = null;

        const { getCurrentEditorTaskId, insertTextAtCursor } = await import('./editorMode');

        if (getCurrentEditorTaskId()) {
            // 현재 작업 편집 중 → 추출 결과를 에디터에 삽입
            try {
                const result = await provider.extract(input);
                insertTextAtCursor('\n\n' + result.description + '\n');
            } catch {
                // 추출 실패 시 무시
            }
        } else {
            // 작업 미선택 → 기존처럼 팝오버로 새 작업 생성
            const importBtn = document.getElementById('editorImportBtn');
            if (importBtn && !currentPopover) {
                toggleImportPopover(importBtn);
                setTimeout(() => {
                    if (currentPopover) {
                        renderProviderView(currentPopover, provider, input);
                    }
                }, 50);
            }
        }
    });

    bar.querySelector('.content-detect-bar-dismiss')?.addEventListener('click', () => {
        bar.remove();
        activeBar = null;
    });

    // 10초 후 자동 소멸
    setTimeout(() => {
        if (activeBar === bar) {
            bar.remove();
            activeBar = null;
        }
    }, 10000);
}
