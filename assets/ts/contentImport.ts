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
        if (!result) throw new Error('스크립트 추출에 실패했습니다');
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
    youtube: '자막 추출',
    webpage: '본문 추출',
    pdf: '텍스트 추출',
    docx: '텍스트 추출',
    excel: '데이터 추출',
    ppt: '텍스트 추출',
    hwp: '텍스트 추출',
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
    makePlaceholder('video-audio', '영상/음성', VIDEO_SVG, 'media'),
    makePlaceholder('recording', '실시간 녹음', MIC_SVG, 'live'),
];

// ── 팝오버 UI ──────────────────────────────────────────────

let currentPopover: HTMLElement | null = null;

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
    const toolbar = anchorBtn.closest('.editor-toolbar') as HTMLElement;
    if (toolbar) {
        toolbar.style.position = 'relative';
        toolbar.appendChild(popover);
    } else {
        document.body.appendChild(popover);
    }

    // 외부 클릭 닫기
    setTimeout(() => {
        document.addEventListener('click', handleOutsideClick);
    }, 0);

    // ESC 닫기
    document.addEventListener('keydown', handleEscKey);
}

function closePopover(): void {
    if (currentPopover) {
        currentPopover.remove();
        currentPopover = null;
    }
    document.removeEventListener('click', handleOutsideClick);
    document.removeEventListener('keydown', handleEscKey);
}

function handleOutsideClick(e: MouseEvent): void {
    const importBtn = document.getElementById('editorImportBtn');
    if (currentPopover && !currentPopover.contains(e.target as Node) && e.target !== importBtn && !importBtn?.contains(e.target as Node)) {
        closePopover();
    }
}

function handleEscKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') closePopover();
}

/** 런치패드에서 특정 프로바이더의 상세 뷰를 팝오버로 바로 여는 헬퍼 */
export function openProviderById(providerId: string, anchorBtn: HTMLElement, prefilledUrl?: string): void {
    if (currentPopover) closePopover();

    const provider = providers.find(p => p.id === providerId);
    if (!provider || !provider.enabled) return;

    const popover = document.createElement('div');
    popover.className = 'import-popover';
    currentPopover = popover;

    const toolbar = anchorBtn.closest('.editor-toolbar') as HTMLElement;
    if (toolbar) {
        toolbar.style.position = 'relative';
        toolbar.appendChild(popover);
    } else {
        document.body.appendChild(popover);
    }

    renderProviderView(popover, provider, prefilledUrl);

    setTimeout(() => document.addEventListener('click', handleOutsideClick), 0);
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

function renderProviderView(popover: HTMLElement, provider: ContentProvider, prefilledUrl?: string): void {
    let inputHtml = '';
    if (provider.category === 'link') {
        inputHtml = `
            <div class="import-detail-input-row">
                <input type="text" class="import-detail-input" placeholder="${provider.label} URL 입력..." value="${prefilledUrl || ''}" autocomplete="off">
                <button class="import-detail-extract-btn">추출</button>
            </div>
        `;
    }

    popover.innerHTML = `
        <div class="import-detail-header">
            <button class="import-detail-back">&larr;</button>
            <span class="import-detail-title">${provider.icon} ${provider.label}</span>
        </div>
        ${inputHtml}
        <div class="import-detail-status"></div>
    `;

    // 뒤로가기
    popover.querySelector('.import-detail-back')?.addEventListener('click', (e) => {
        e.stopPropagation();
        renderMainView(popover);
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

// ── 추출 + 작업 생성 ──────────────────────────────────────

async function handleExtraction(provider: ContentProvider, input: string, statusArea: HTMLElement): Promise<void> {
    // 로딩 상태
    let loadingHtml = '<div class="import-detail-loading"><div class="import-loading-spinner"></div><span>추출 중...</span></div>';

    // YouTube일 때 썸네일 표시
    if (provider.id === 'youtube') {
        const videoId = parseYouTubeUrl(input);
        if (videoId) {
            loadingHtml = `
                <div class="import-detail-loading">
                    <img class="import-detail-thumb" src="https://img.youtube.com/vi/${videoId}/default.jpg" alt="">
                    <div class="import-detail-loading-info">
                        <div class="import-loading-spinner"></div>
                        <span>스크립트 추출 중...</span>
                    </div>
                </div>
            `;
        }
    }

    statusArea.innerHTML = loadingHtml;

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
        statusArea.innerHTML = `<div class="import-detail-error">${err.message || '추출에 실패했습니다'}</div>`;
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
        <button class="content-detect-bar-btn content-detect-bar-extract">추출하기</button>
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
