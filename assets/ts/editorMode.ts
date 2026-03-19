/**
 * 에디터 모드 — 선택한 태스크를 인라인 Monaco 에디터로 편집
 * 모달 에디터의 모든 기능을 지원: 마크다운 미리보기, 분할 보기, 이미지 업로드,
 * 인라인 태그, 전체화면, 메타데이터 편집 (날짜, 색상, 태그, 담당자, 체크박스)
 */

import { state } from './config';
import { loadMonaco } from './monacoAdapter';
import type { EditorLike } from './monacoAdapter';
import type { TagEditorLike } from './inlineTagSyntax';
import { initAIChat } from './aiChat';
import { initImageUpload } from './imageUpload';
import { toggleImportPopover, detectContentFromPaste, providers, CATEGORIES, PROVIDER_DESCRIPTIONS, openProviderById } from './contentImport';
import { toggleTagSyntax } from './inlineTagSyntax';
import { initTagInput, renderTagChips } from './tagInput';
import { renderMarkdownPreview, initMarkedOptions } from './editorShared';
import { toggleMarkdownHelp } from './modal';
import { renderGantt } from './render';
import type { Task } from './types';
import { canCreateTask } from './permissions';

type MonacoLib = typeof import('monaco-editor');
type MonacoEditor = import('monaco-editor').editor.IStandaloneCodeEditor;

let editorInstance: MonacoEditor | null = null;
let monacoLib: MonacoLib | null = null;
let currentTaskId: string | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let initialized = false;

// 뷰 상태
let isPreviewMode = false;
let isSplitMode = false;
let isScrollSynced = false;
let isSyncingScroll = false;
let editorTags: string[] = [];
let isDateRangeExpanded = false;
let isMetaExpanded = false;

const AUTOSAVE_DELAY = 1500;

// ── Monaco → EditorLike 어댑터 ─────────────────────────────

function getMonacoOffset(editor: MonacoEditor, position: { lineNumber: number; column: number }): number {
    const model = editor.getModel();
    if (!model) return 0;
    return model.getOffsetAt(position);
}

function getMonacoPositionFromOffset(editor: MonacoEditor, offset: number): { lineNumber: number; column: number } {
    const model = editor.getModel();
    if (!model) return { lineNumber: 1, column: 1 };
    return model.getPositionAt(offset);
}

function createEditorLikeAdapter(): EditorLike {
    const editor = editorInstance!;
    return {
        get value() { return editor.getValue(); },
        set value(v: string) { editor.setValue(v); },
        get selectionStart() {
            const sel = editor.getSelection();
            if (!sel) return 0;
            return getMonacoOffset(editor, sel.getStartPosition());
        },
        get selectionEnd() {
            const sel = editor.getSelection();
            if (!sel) return 0;
            return getMonacoOffset(editor, sel.getEndPosition());
        },
        setRangeText(text: string, start: number, end: number) {
            const model = editor.getModel();
            if (!model) return;
            const startPos = model.getPositionAt(start);
            const endPos = model.getPositionAt(end);
            editor.executeEdits('adapter', [{
                range: {
                    startLineNumber: startPos.lineNumber,
                    startColumn: startPos.column,
                    endLineNumber: endPos.lineNumber,
                    endColumn: endPos.column,
                },
                text,
                forceMoveMarkers: true,
            }]);
        },
        setSelectionRange(start: number, end: number) {
            const startPos = getMonacoPositionFromOffset(editor, start);
            const endPos = getMonacoPositionFromOffset(editor, end);
            editor.setSelection({
                startLineNumber: startPos.lineNumber,
                startColumn: startPos.column,
                endLineNumber: endPos.lineNumber,
                endColumn: endPos.column,
            });
        },
        focus() { editor.focus(); },
    };
}

function createTagEditorLikeAdapter(): TagEditorLike {
    const adapter = createEditorLikeAdapter();
    return {
        get value() { return adapter.value; },
        set value(v: string) { adapter.value = v; },
        get selectionStart() { return adapter.selectionStart; },
        get selectionEnd() { return adapter.selectionEnd; },
        setRangeText: adapter.setRangeText,
        setSelectionRange: adapter.setSelectionRange,
        focus: adapter.focus,
    };
}

// ── 초기화 ──────────────────────────────────────────────────

/** 에디터 헤더/메타/툴바 표시 토글 (태스크 선택 여부에 따라) */
function setEditorChromeVisible(visible: boolean): void {
    const header = document.querySelector('#editorPanel .editor-panel-header') as HTMLElement;
    const meta = document.getElementById('editorMetaSection');
    const toolbar = document.getElementById('editorToolbar');
    const display = visible ? '' : 'none';
    if (header) header.style.display = display;
    if (meta) meta.style.display = display;
    if (toolbar) toolbar.style.display = display;
}

export async function onEditorModeEnter(): Promise<void> {
    if (!initialized) {
        await initEditorMode();
        initAIChat();
        setupPanelCollapse();
        initialized = true;
    }

    if (state.selectedTaskIds.size > 0) {
        const taskId = Array.from(state.selectedTaskIds)[0];
        loadTaskInEditor(taskId);
    } else {
        // 태스크 미선택 → 런치패드 표시, 에디터 크롬 숨김
        const placeholder = document.getElementById('editorPlaceholder');
        const editorWrap = document.querySelector('#editorContainer .editor-wrap') as HTMLElement;
        if (placeholder) placeholder.style.display = '';
        if (editorWrap) editorWrap.style.display = 'none';
        setEditorChromeVisible(false);
    }
}

async function initEditorMode(): Promise<void> {
    const container = document.getElementById('editorContainer');
    if (!container || editorInstance) return;

    try {
        monacoLib = await loadMonaco();
    } catch (err) {
        console.error('[EditorMode] Monaco load failed:', err);
        return;
    }

    initMarkedOptions();

    const placeholder = document.getElementById('editorPlaceholder');

    // Monaco를 래퍼 div 안에 생성 (split 모드에서 flex 자식으로 제어하기 위함)
    const editorWrap = document.createElement('div');
    editorWrap.className = 'editor-wrap';
    container.insertBefore(editorWrap, container.firstChild);

    editorInstance = monacoLib.editor.create(editorWrap, {
        value: '',
        language: 'markdown',
        theme: 'vs',
        minimap: { enabled: false },
        wordWrap: 'on',
        lineNumbers: 'off',
        folding: false,
        scrollBeyondLastLine: false,
        renderLineHighlight: 'none',
        overviewRulerLanes: 0,
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        fontSize: 14,
        lineHeight: 22,
        fontFamily: "'Noto Sans KR', sans-serif",
        padding: { top: 12, bottom: 12 },
        automaticLayout: true,
        quickSuggestions: false,
        suggestOnTriggerCharacters: false,
        wordBasedSuggestions: 'off',
        parameterHints: { enabled: false },
        scrollbar: {
            vertical: 'auto',
            horizontal: 'hidden',
            verticalScrollbarSize: 8,
        },
        readOnly: state.isEditLocked,
    });

    // placeholder 표시/숨김은 onEditorModeEnter()와 loadTaskInEditor()에서 관리

    // 에디터 내용 변경 시 자동 저장 + 분할 모드 미리보기 업데이트
    editorInstance.onDidChangeModelContent(() => {
        if (!currentTaskId) return;
        scheduleSave();
        if (isSplitMode) {
            updateSplitPreview();
        }
    });

    // Monaco 붙여넣기 감지 → 콘텐츠 추출 인라인 바
    editorInstance.onDidPaste((e) => {
        const model = editorInstance!.getModel();
        if (!model) return;
        const pastedText = model.getValueInRange(e.range);
        if (pastedText) detectContentFromPaste(pastedText);
    });

    // Monaco → Preview 스크롤 동기화
    editorInstance.onDidScrollChange(() => {
        if (!isScrollSynced || !isSplitMode || isSyncingScroll) return;
        isSyncingScroll = true;
        const preview = document.getElementById('editorPreview');
        if (preview && editorInstance) {
            const scrollTop = editorInstance.getScrollTop();
            const scrollHeight = editorInstance.getScrollHeight();
            const clientHeight = editorInstance.getLayoutInfo().height;
            const maxScroll = scrollHeight - clientHeight;
            const ratio = maxScroll > 0 ? scrollTop / maxScroll : 0;
            const targetMax = preview.scrollHeight - preview.clientHeight;
            preview.scrollTop = ratio * targetMax;
        }
        isSyncingScroll = false;
    });

    // Preview → Monaco 스크롤 동기화
    const previewEl = document.getElementById('editorPreview');
    if (previewEl) {
        previewEl.addEventListener('scroll', () => {
            if (!isScrollSynced || !isSplitMode || isSyncingScroll) return;
            isSyncingScroll = true;
            if (editorInstance) {
                const maxScroll = previewEl.scrollHeight - previewEl.clientHeight;
                const ratio = maxScroll > 0 ? previewEl.scrollTop / maxScroll : 0;
                const scrollHeight = editorInstance.getScrollHeight();
                const clientHeight = editorInstance.getLayoutInfo().height;
                const targetMax = scrollHeight - clientHeight;
                editorInstance.setScrollTop(ratio * targetMax);
            }
            isSyncingScroll = false;
        });
    }

    // 스크롤 동기화 버튼
    const syncBtn = document.getElementById('editorScrollSyncBtn');
    if (syncBtn) {
        syncBtn.addEventListener('click', () => toggleEditorScrollSync());
    }

    // 태스크 이름 입력
    const nameInput = document.getElementById('editorTaskName') as HTMLInputElement;
    if (nameInput) {
        nameInput.addEventListener('input', () => {
            if (!currentTaskId) return;
            scheduleSave();
        });
    }

    setupToolbar();
    setupMetaSection();
    setupImageUpload();
    setupContentPasteDetection();
    setupKeyboardShortcuts();
    setupEmptyStateLaunchpad();
}

// ── 빈 상태 런치패드 ────────────────────────────────────────

function setupEmptyStateLaunchpad(): void {
    // 1. 소스 그리드 렌더링
    const sourcesContainer = document.getElementById('epSources');
    if (sourcesContainer) {
        let html = '';
        for (const cat of CATEGORIES) {
            const items = providers.filter(p => p.category === cat.key);
            if (!items.length) continue;
            html += `<div class="ep-category-label">${cat.label}</div>`;
            html += `<div class="ep-source-grid">`;
            for (const p of items) {
                const disabled = p.enabled ? '' : ' disabled';
                const badge = p.enabled ? '' : `<span class="ep-source-badge">준비 중</span>`;
                const desc = PROVIDER_DESCRIPTIONS[p.id] || '';
                html += `
                    <button class="ep-source-item${disabled}" data-provider-id="${p.id}">
                        <span class="ep-source-icon">${p.icon}</span>
                        <span class="ep-source-info">
                            <span class="ep-source-label">${p.label}</span>
                            ${desc ? `<span class="ep-source-desc">${desc}</span>` : ''}
                        </span>
                        ${badge}
                    </button>
                `;
            }
            html += `</div>`;
        }
        sourcesContainer.innerHTML = html;
    }

    // 2. "새 노트 추가" 버튼
    document.getElementById('epNewNoteBtn')?.addEventListener('click', async () => {
        if (!canCreateTask()) return;
        const { addTaskFromAPI } = await import('./data');
        const result = await addTaskFromAPI({ name: '새 노트' });
        if (result.success && result.taskId) {
            state.selectedTaskIds.clear();
            state.selectedTaskIds.add(result.taskId);
            loadTaskInEditor(result.taskId);
            setTimeout(() => {
                const nameInput = document.getElementById('editorTaskName') as HTMLInputElement;
                if (nameInput) { nameInput.focus(); nameInput.select(); }
            }, 100);
        }
    });

    // 3. Smart URL 입력 (붙여넣기 + Enter)
    const smartInput = document.getElementById('epSmartInput') as HTMLInputElement;
    if (smartInput) {
        const handleSmartInput = (text: string) => {
            if (!text.trim()) return;
            for (const p of providers) {
                if (p.enabled && p.detect?.(text.trim())) {
                    const importBtn = document.getElementById('editorImportBtn');
                    if (importBtn) {
                        openProviderById(p.id, importBtn, text.trim());
                    }
                    return;
                }
            }
        };

        smartInput.addEventListener('paste', () => {
            setTimeout(() => handleSmartInput(smartInput.value), 0);
        });
        smartInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleSmartInput(smartInput.value);
        });
    }

    // 4. 소스 카드 클릭
    document.getElementById('epSources')?.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('.ep-source-item') as HTMLElement;
        if (!btn) return;
        const id = btn.dataset.providerId;
        const provider = providers.find(p => p.id === id);
        if (!provider) return;
        if (!provider.enabled) {
            const existing = btn.querySelector('.import-tooltip');
            if (existing) return;
            const tooltip = document.createElement('span');
            tooltip.className = 'import-tooltip';
            tooltip.textContent = '준비 중인 기능입니다';
            btn.appendChild(tooltip);
            setTimeout(() => tooltip.remove(), 2000);
            return;
        }
        const importBtn = document.getElementById('editorImportBtn');
        if (importBtn) {
            openProviderById(provider.id, importBtn);
        }
    });
}

// ── 이미지 업로드 초기화 ────────────────────────────────────

function setupImageUpload(): void {
    const uploadBtn = document.getElementById('editorImageBtn') as HTMLButtonElement;
    const fileInput = document.getElementById('editorImageFileInput') as HTMLInputElement;
    const container = document.getElementById('editorContainer') as HTMLElement;
    if (!uploadBtn || !fileInput || !container) return;

    initImageUpload(
        async () => {
            if (!currentTaskId) {
                // 런치패드 상태: 새 노트를 자동 생성한 뒤 에디터 반환
                if (!canCreateTask()) return createEditorLikeAdapter();
                const { addTaskFromAPI } = await import('./data');
                const result = await addTaskFromAPI({ name: '새 노트' });
                if (result.success && result.taskId) {
                    state.selectedTaskIds.clear();
                    state.selectedTaskIds.add(result.taskId);
                    loadTaskInEditor(result.taskId);
                }
            }
            return createEditorLikeAdapter();
        },
        uploadBtn,
        fileInput,
        container
    );
}

// ── 콘텐츠 붙여넣기 감지 ──────────────────────────────────────

function setupContentPasteDetection(): void {
    const container = document.getElementById('editorContainer');
    if (!container) return;

    container.addEventListener('paste', (e: Event) => {
        const target = e.target as HTMLElement;
        if (target.closest('#editorPlaceholder')) return; // 런치패드 내부 paste 무시
        const clipboardEvent = e as ClipboardEvent;
        const text = clipboardEvent.clipboardData?.getData('text/plain');
        if (!text) return;
        detectContentFromPaste(text);
    }, { capture: false });

    // AI 채팅 입력창에도 감지 추가
    const aiInput = document.getElementById('aiChatInput');
    if (aiInput) {
        aiInput.addEventListener('paste', (e: Event) => {
            const clipboardEvent = e as ClipboardEvent;
            const text = clipboardEvent.clipboardData?.getData('text/plain');
            if (!text) return;
            detectContentFromPaste(text);
        });
    }
}

// ── 메타데이터 섹션 ─────────────────────────────────────────

function setupMetaSection(): void {
    // 토글 버튼
    const toggle = document.getElementById('editorMetaToggle');
    const body = document.getElementById('editorMetaBody');
    if (toggle && body) {
        toggle.addEventListener('click', () => {
            isMetaExpanded = !isMetaExpanded;
            body.style.display = isMetaExpanded ? 'block' : 'none';
            toggle.classList.toggle('expanded', isMetaExpanded);
        });
    }

    // 날짜 범위 토글
    const dateRangeBtn = document.getElementById('editorDateRangeToggle');
    const endInput = document.getElementById('editorTaskEnd');
    const presetsRow = document.getElementById('editorDatePresets');
    if (dateRangeBtn && endInput) {
        dateRangeBtn.addEventListener('click', () => {
            isDateRangeExpanded = !isDateRangeExpanded;
            endInput.classList.toggle('editor-date-end-collapsed', !isDateRangeExpanded);
            if (presetsRow) presetsRow.style.display = isDateRangeExpanded ? '' : 'none';
            updateDuration();
        });
    }

    // 날짜 프리셋
    const presetBtns = document.querySelectorAll('#editorDatePresets button[data-preset]');
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = (btn as HTMLElement).dataset.preset;
            if (!preset) return;
            applyDatePreset(preset);
        });
    });

    // 날짜 변경
    const startInput = document.getElementById('editorTaskStart') as HTMLInputElement;
    const endDateInput = document.getElementById('editorTaskEnd') as HTMLInputElement;
    [startInput, endDateInput].forEach(el => {
        el?.addEventListener('change', () => {
            updateDuration();
            scheduleSave();
        });
    });

    // 색상
    const colorInput = document.getElementById('editorTaskColor') as HTMLInputElement;
    const colorHex = document.getElementById('editorColorHex');
    if (colorInput) {
        colorInput.addEventListener('input', () => {
            if (colorHex) colorHex.textContent = colorInput.value;
            scheduleSave();
        });
    }

    // 담당자
    const assigneeSelect = document.getElementById('editorAssignee') as HTMLSelectElement;
    assigneeSelect?.addEventListener('change', () => scheduleSave());

    // 체크박스
    ['editorPinToToday', 'editorPinToTop', 'editorIsGroup'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => scheduleSave());
    });
}

function applyDatePreset(preset: string): void {
    const startInput = document.getElementById('editorTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('editorTaskEnd') as HTMLInputElement;
    if (!startInput || !endInput) return;

    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    startInput.value = fmt(today);

    const end = new Date(today);
    switch (preset) {
        case 'today': break;
        case '1w': end.setDate(end.getDate() + 7); break;
        case '2w': end.setDate(end.getDate() + 14); break;
        case '1m': end.setMonth(end.getMonth() + 1); break;
        case '3m': end.setMonth(end.getMonth() + 3); break;
    }
    endInput.value = fmt(end);

    if (!isDateRangeExpanded && preset !== 'today') {
        isDateRangeExpanded = true;
        endInput.classList.remove('editor-date-end-collapsed');
        const presetsRow = document.getElementById('editorDatePresets');
        if (presetsRow) presetsRow.style.display = '';
    }

    updateDuration();
    scheduleSave();
}

function updateDuration(): void {
    const startInput = document.getElementById('editorTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('editorTaskEnd') as HTMLInputElement;
    const durationEl = document.getElementById('editorTaskDuration');
    if (!startInput || !endInput || !durationEl) return;

    if (startInput.value && endInput.value) {
        const days = Math.round((new Date(endInput.value).getTime() - new Date(startInput.value).getTime()) / 86400000);
        durationEl.textContent = days > 0 ? `${days}일` : '';
    } else {
        durationEl.textContent = '';
    }
}

function updateMetaSummary(): void {
    const summary = document.getElementById('editorMetaSummary');
    if (!summary || !currentTaskId) return;

    const task = state.tasks.find(t => t.id === currentTaskId);
    if (!task) { summary.textContent = '속성'; return; }

    const parts: string[] = [];
    if (task.start) parts.push(task.start);
    if (task.tags && task.tags.length > 0) parts.push(`태그 ${task.tags.length}`);
    summary.textContent = parts.length > 0 ? parts.join(' · ') : '속성';
}

// ── 태스크 로드 ─────────────────────────────────────────────

export function loadTaskInEditor(taskId: string): void {
    if (state.viewMode !== 'editor') return;

    if (currentTaskId && currentTaskId !== taskId) {
        flushSave();
    }

    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    // 접힌 패널 자동 펼침 (런치패드에서 작업 생성/선택 시)
    expandTaskListPanel();
    expandAIPanel();

    // 같은 태스크 재로드 시 — split/preview 상태 유지
    if (currentTaskId === taskId) return;

    currentTaskId = taskId;
    setEditorChromeVisible(true);

    // 미리보기/분할 모드 해제 (다른 태스크로 전환할 때만)
    if (isPreviewMode) togglePreview();
    if (isSplitMode) toggleSplit();

    // 태스크 이름
    const nameInput = document.getElementById('editorTaskName') as HTMLInputElement;
    if (nameInput) {
        nameInput.value = task.name || '';
        nameInput.disabled = state.isEditLocked;
    }

    // 메타데이터 필드 채우기
    loadMetaFields(task);

    // Monaco 에디터에 설명 로드
    if (editorInstance) {
        editorInstance.setValue(task.description || '');
        editorInstance.updateOptions({ readOnly: state.isEditLocked });
    }

    // 플레이스홀더 숨기기
    const placeholder = document.getElementById('editorPlaceholder');
    if (placeholder) placeholder.style.display = 'none';

    // Monaco 에디터 표시
    const editorWrap = document.querySelector('#editorContainer .editor-wrap') as HTMLElement;
    if (editorWrap) editorWrap.style.display = '';

    updateMetaSummary();
}

function loadMetaFields(task: Task): void {
    // 날짜
    const startInput = document.getElementById('editorTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('editorTaskEnd') as HTMLInputElement;
    if (startInput) startInput.value = task.start || '';
    if (endInput) endInput.value = task.end || '';

    // 날짜 범위 확장 여부
    if (task.start && task.end && task.start !== task.end) {
        isDateRangeExpanded = true;
        endInput?.classList.remove('editor-date-end-collapsed');
        const presetsRow = document.getElementById('editorDatePresets');
        if (presetsRow) presetsRow.style.display = '';
    } else {
        isDateRangeExpanded = false;
        endInput?.classList.add('editor-date-end-collapsed');
        const presetsRow = document.getElementById('editorDatePresets');
        if (presetsRow) presetsRow.style.display = 'none';
    }
    updateDuration();

    // 색상
    const colorInput = document.getElementById('editorTaskColor') as HTMLInputElement;
    const colorHex = document.getElementById('editorColorHex');
    if (colorInput) colorInput.value = task.color || '#C7C7C7';
    if (colorHex) colorHex.textContent = task.color || '#C7C7C7';

    // 태그
    editorTags = [...(task.tags || [])];
    const chipsContainer = document.getElementById('editorTagsChips');
    const tagsInput = document.getElementById('editorTagsInput') as HTMLInputElement;
    const autocompleteEl = document.getElementById('editorTagsAutocomplete') as HTMLElement;
    if (chipsContainer && tagsInput && autocompleteEl) {
        initTagInput(
            tagsInput,
            chipsContainer,
            autocompleteEl,
            () => editorTags,
            (tags) => { editorTags = tags; scheduleSave(); }
        );
        renderTagChips(chipsContainer, editorTags, state.isEditLocked ? null : (tag) => {
            editorTags = editorTags.filter(t => t !== tag);
            renderTagChips(chipsContainer, editorTags, null);
            scheduleSave();
        });
    }

    // 담당자
    const assigneeGroup = document.getElementById('editorAssigneeGroup') as HTMLElement;
    const assigneeSelect = document.getElementById('editorAssignee') as HTMLSelectElement;
    if (assigneeGroup && assigneeSelect) {
        if (state.projectMembers && state.projectMembers.length > 0) {
            assigneeGroup.style.display = '';
            assigneeSelect.innerHTML = '<option value="">없음</option>' +
                state.projectMembers.map(m =>
                    `<option value="${m.id}" ${task.assigneeMemberId === m.id ? 'selected' : ''}>${m.name}</option>`
                ).join('');
        } else {
            assigneeGroup.style.display = 'none';
        }
    }

    // 체크박스
    const pinToToday = document.getElementById('editorPinToToday') as HTMLInputElement;
    const pinToTop = document.getElementById('editorPinToTop') as HTMLInputElement;
    const isGroup = document.getElementById('editorIsGroup') as HTMLInputElement;
    if (pinToToday) pinToToday.checked = !!task.pinToToday;
    if (pinToTop) pinToTop.checked = !!task.pinToTop;
    if (isGroup) isGroup.checked = !!task.isGroup;
}

// ── 저장 ────────────────────────────────────────────────────

function scheduleSave(): void {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => flushSave(), AUTOSAVE_DELAY);
}

function flushSave(): void {
    if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
    }
    if (!currentTaskId) return;

    const task = state.tasks.find(t => t.id === currentTaskId);
    if (!task) return;

    let changed = false;

    // 이름
    const nameInput = document.getElementById('editorTaskName') as HTMLInputElement;
    const newName = nameInput?.value?.trim() || task.name;
    if (task.name !== newName) { task.name = newName; changed = true; }

    // 설명
    const newDescription = editorInstance?.getValue() ?? task.description;
    if (task.description !== newDescription) { task.description = newDescription; changed = true; }

    // 날짜
    const startInput = document.getElementById('editorTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('editorTaskEnd') as HTMLInputElement;
    const newStart = startInput?.value || undefined;
    const newEnd = endInput?.value || undefined;
    if (task.start !== newStart) { task.start = newStart; changed = true; }
    if (task.end !== newEnd) { task.end = newEnd; changed = true; }

    // 색상
    const colorInput = document.getElementById('editorTaskColor') as HTMLInputElement;
    const newColor = colorInput?.value || task.color;
    if (task.color !== newColor) { task.color = newColor; changed = true; }

    // 태그
    const tagsStr = JSON.stringify(editorTags);
    const oldTagsStr = JSON.stringify(task.tags || []);
    if (tagsStr !== oldTagsStr) { task.tags = [...editorTags]; changed = true; }

    // 담당자
    const assigneeSelect = document.getElementById('editorAssignee') as HTMLSelectElement;
    if (assigneeSelect) {
        const newAssignee = assigneeSelect.value ? parseInt(assigneeSelect.value, 10) : null;
        if (task.assigneeMemberId !== newAssignee) { task.assigneeMemberId = newAssignee; changed = true; }
    }

    // 체크박스
    const pinToToday = document.getElementById('editorPinToToday') as HTMLInputElement;
    const pinToTop = document.getElementById('editorPinToTop') as HTMLInputElement;
    const isGroupEl = document.getElementById('editorIsGroup') as HTMLInputElement;
    if (pinToToday && !!task.pinToToday !== pinToToday.checked) { task.pinToToday = pinToToday.checked; changed = true; }
    if (pinToTop && !!task.pinToTop !== pinToTop.checked) { task.pinToTop = pinToTop.checked; changed = true; }
    if (isGroupEl && task.isGroup !== isGroupEl.checked) { task.isGroup = isGroupEl.checked; changed = true; }

    if (changed) {
        import('./data').then(({ saveBulk }) => saveBulk());
        updateMetaSummary();
        renderGantt();
    }
}

// ── 마크다운 미리보기 / 분할 보기 ───────────────────────────

function togglePreview(): void {
    const container = document.getElementById('editorContainer');
    const preview = document.getElementById('editorPreview');
    const previewWrap = document.getElementById('editorPreviewWrap');
    const monacoEl = container?.querySelector('.editor-wrap') as HTMLElement;
    if (!container || !preview || !previewWrap) return;

    // 분할 모드였으면 해제
    if (isSplitMode) {
        isSplitMode = false;
        container.classList.remove('split-mode');
        document.getElementById('editorSplitBtn')?.classList.remove('active');
        const syncBtn = document.getElementById('editorScrollSyncBtn');
        if (syncBtn) syncBtn.style.display = 'none';
    }

    isPreviewMode = !isPreviewMode;

    if (isPreviewMode) {
        renderMarkdownPreview(preview, editorInstance?.getValue() || '');
        if (monacoEl) monacoEl.style.display = 'none';
        previewWrap.style.display = 'block';
        previewWrap.setAttribute('tabindex', '-1');
        previewWrap.focus();
        const ph = document.getElementById('editorPlaceholder');
        if (ph) ph.style.display = 'none';
        document.getElementById('editorPreviewBtn')?.classList.add('active');
    } else {
        if (monacoEl) monacoEl.style.display = '';
        previewWrap.style.display = 'none';
        document.getElementById('editorPreviewBtn')?.classList.remove('active');
        editorInstance?.focus();
        setTimeout(() => editorInstance?.layout(), 50);
    }
}

function toggleSplit(): void {
    const container = document.getElementById('editorContainer');
    const preview = document.getElementById('editorPreview');
    const previewWrap = document.getElementById('editorPreviewWrap');
    const monacoEl = container?.querySelector('.editor-wrap') as HTMLElement;
    if (!container || !preview || !previewWrap) return;

    // 미리보기 모드였으면 해제
    if (isPreviewMode) {
        isPreviewMode = false;
        document.getElementById('editorPreviewBtn')?.classList.remove('active');
    }

    isSplitMode = !isSplitMode;

    const syncBtn = document.getElementById('editorScrollSyncBtn');

    if (isSplitMode) {
        container.classList.add('split-mode');
        if (monacoEl) monacoEl.style.display = '';
        previewWrap.style.display = 'flex';
        updateSplitPreview();
        document.getElementById('editorSplitBtn')?.classList.add('active');
        if (syncBtn) syncBtn.style.display = '';
        setTimeout(() => editorInstance?.layout(), 50);
    } else {
        container.classList.remove('split-mode');
        if (monacoEl) monacoEl.style.display = '';
        previewWrap.style.display = 'none';
        document.getElementById('editorSplitBtn')?.classList.remove('active');
        if (syncBtn) syncBtn.style.display = 'none';
        editorInstance?.focus();
        setTimeout(() => editorInstance?.layout(), 50);
    }
}

function toggleEditorScrollSync(): void {
    isScrollSynced = !isScrollSynced;
    const btn = document.getElementById('editorScrollSyncBtn');
    if (btn) {
        btn.classList.toggle('active', isScrollSynced);
        btn.title = isScrollSynced ? '스크롤 동기화 해제' : '스크롤 동기화';
    }
}

function updateSplitPreview(): void {
    const preview = document.getElementById('editorPreview');
    if (!preview) return;
    renderMarkdownPreview(preview, editorInstance?.getValue() || '');
}

// ── 전체화면 ────────────────────────────────────────────────

function toggleFullscreen(): void {
    const panel = document.getElementById('editorPanel');
    if (!panel) return;

    panel.classList.toggle('editor-fullscreen');
    document.getElementById('editorFullscreenBtn')?.classList.toggle('active', panel.classList.contains('editor-fullscreen'));

    // Monaco 레이아웃 업데이트
    setTimeout(() => editorInstance?.layout(), 100);
}

// ── 툴바 ────────────────────────────────────────────────────

function setupToolbar(): void {
    const toolbar = document.getElementById('editorToolbar');
    if (!toolbar) return;

    toolbar.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('button');
        if (!btn) return;

        const action = btn.dataset.action;

        // 에디터 불필요한 액션들
        switch (action) {
            case 'image':
                document.getElementById('editorImageFileInput')?.click();
                return;
            case 'inlineTag':
                if (editorInstance) {
                    toggleTagSyntax(createTagEditorLikeAdapter());
                    scheduleSave();
                }
                return;
            case 'import':
                toggleImportPopover(btn);
                return;
            case 'split':
                toggleSplit();
                return;
            case 'preview':
                togglePreview();
                return;
            case 'fullscreen':
                toggleFullscreen();
                return;
            // markdownHelp는 아래 직접 onclick으로 처리
        }

        // 텍스트 포맷팅 액션
        if (!editorInstance) return;
        const selection = editorInstance.getSelection();
        if (!selection) return;
        const model = editorInstance.getModel();
        if (!model) return;

        const selectedText = model.getValueInRange(selection);
        let replacement = '';

        switch (action) {
            case 'bold':
                replacement = `**${selectedText || '굵은 텍스트'}**`;
                break;
            case 'italic':
                replacement = `*${selectedText || '기울임 텍스트'}*`;
                break;
            case 'link':
                replacement = `[${selectedText || '링크 텍스트'}](url)`;
                break;
            case 'code':
                replacement = selectedText.includes('\n')
                    ? `\`\`\`\n${selectedText}\n\`\`\``
                    : `\`${selectedText || '코드'}\``;
                break;
            case 'list':
                replacement = selectedText
                    ? selectedText.split('\n').map(l => `- ${l}`).join('\n')
                    : '- 항목';
                break;
            case 'heading':
                replacement = `## ${selectedText || '제목'}`;
                break;
            default:
                return;
        }

        editorInstance.executeEdits('toolbar', [{
            range: selection,
            text: replacement,
            forceMoveMarkers: true,
        }]);
        editorInstance.focus();
        scheduleSave();
    });

    // 마크다운 도움말 버튼 — 직접 onclick (delegation에서 SVG 클릭 이슈 방지)
    const editorHelpBtn = document.getElementById('editorHelpBtn');
    if (editorHelpBtn) {
        editorHelpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMarkdownHelp(editorHelpBtn);
        });
    }
}

// ── 패널 접기/펼치기 ─────────────────────────────────────────

let panelCollapseInitialized = false;

function setupPanelCollapse(): void {
    if (panelCollapseInitialized) return;
    panelCollapseInitialized = true;

    // 엣지 펼침 버튼
    document.getElementById('taskListExpandBtn')?.addEventListener('click', () => toggleTaskListPanel());
    document.getElementById('aiPanelExpandBtn')?.addEventListener('click', () => toggleAIPanel());

    // document 레벨 단축키 (에디터 모드 전용)
    document.addEventListener('keydown', (e) => {
        if (!document.body.classList.contains('editor-mode')) return;
        // Ctrl+B → 작업 목록 토글
        if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            toggleTaskListPanel();
        }
        // Ctrl+J → AI 패널 토글
        if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'j') {
            e.preventDefault();
            toggleAIPanel();
        }
    });

    // localStorage에서 이전 상태 복원
    if (localStorage.getItem('editorTaskListCollapsed') === '1') toggleTaskListPanel();
    if (localStorage.getItem('editorAIPanelCollapsed') === '1') toggleAIPanel();
}

function collapseTaskListPanel(): void {
    const panel = document.getElementById('taskListPanel');
    const trigger = document.getElementById('leftEdgeTrigger');
    if (!panel || !trigger || panel.classList.contains('collapsed')) return;
    panel.classList.add('collapsed');
    trigger.style.display = 'block';
    setTimeout(() => editorInstance?.layout(), 250);
}

function expandTaskListPanel(): void {
    const panel = document.getElementById('taskListPanel');
    const trigger = document.getElementById('leftEdgeTrigger');
    if (!panel || !trigger) return;
    // display: none 또는 collapsed 상태 둘 다 처리
    panel.style.display = 'flex';
    panel.classList.remove('collapsed');
    trigger.style.display = 'none';
    setTimeout(() => editorInstance?.layout(), 250);
}

function toggleTaskListPanel(): void {
    const panel = document.getElementById('taskListPanel');
    if (!panel) return;
    if (panel.classList.contains('collapsed')) {
        expandTaskListPanel();
    } else {
        collapseTaskListPanel();
    }
    localStorage.setItem('editorTaskListCollapsed', panel.classList.contains('collapsed') ? '1' : '0');
}

function collapseAIPanel(): void {
    const panel = document.getElementById('aiPanel');
    const trigger = document.getElementById('rightEdgeTrigger');
    if (!panel || !trigger || panel.classList.contains('collapsed')) return;
    panel.classList.add('collapsed');
    document.body.classList.add('ai-panel-collapsed');
    trigger.style.display = 'block';
    setTimeout(() => editorInstance?.layout(), 250);
}

function expandAIPanel(): void {
    const panel = document.getElementById('aiPanel');
    const trigger = document.getElementById('rightEdgeTrigger');
    if (!panel || !trigger) return;
    // display: none 또는 collapsed 상태 둘 다 처리
    panel.style.display = 'flex';
    panel.classList.remove('collapsed');
    document.body.classList.remove('ai-panel-collapsed');
    trigger.style.display = 'none';
    setTimeout(() => editorInstance?.layout(), 250);
}

function toggleAIPanel(): void {
    const panel = document.getElementById('aiPanel');
    if (!panel) return;
    if (panel.classList.contains('collapsed')) {
        expandAIPanel();
    } else {
        collapseAIPanel();
    }
    localStorage.setItem('editorAIPanelCollapsed', panel.classList.contains('collapsed') ? '1' : '0');
}

// ── 키보드 단축키 ───────────────────────────────────────────

function setupKeyboardShortcuts(): void {
    const panel = document.getElementById('editorPanel');
    if (!panel) return;

    panel.addEventListener('keydown', (e) => {
        // Ctrl+E → 미리보기 토글
        if (e.ctrlKey && !e.altKey && e.key === 'e') {
            e.preventDefault();
            togglePreview();
            return;
        }
        // Ctrl+Alt+S → 분할 보기 토글
        if (e.ctrlKey && e.altKey && e.key === 's') {
            e.preventDefault();
            toggleSplit();
            return;
        }
        // Alt+T → 인라인 태그 토글
        if (e.altKey && !e.ctrlKey && e.key === 't') {
            e.preventDefault();
            if (editorInstance) {
                toggleTagSyntax(createTagEditorLikeAdapter());
                scheduleSave();
            }
            return;
        }
        // Alt+I → 이미지 업로드
        if (e.altKey && !e.ctrlKey && e.key === 'i') {
            e.preventDefault();
            document.getElementById('editorImageFileInput')?.click();
            return;
        }
        // Ctrl+Shift+F → 전체화면 토글
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') {
            e.preventDefault();
            toggleFullscreen();
            return;
        }
    });
}

// ── 공개 API (AI 연동 등) ───────────────────────────────────

export function insertTextAtCursor(text: string): void {
    if (!editorInstance) return;

    const selection = editorInstance.getSelection();
    if (selection) {
        editorInstance.executeEdits('ai-insert', [{
            range: selection,
            text: text,
            forceMoveMarkers: true,
        }]);
    }
    editorInstance.focus();
    scheduleSave();
}

export function getEditorSelection(): string {
    if (!editorInstance) return '';
    const selection = editorInstance.getSelection();
    if (!selection) return '';
    return editorInstance.getModel()?.getValueInRange(selection) || '';
}

export function getCurrentEditorTaskId(): string | null {
    return currentTaskId;
}

export function clearEditorTask(): void {
    if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
    }
    currentTaskId = null;

    // 런치패드(플레이스홀더) 다시 표시
    const placeholder = document.getElementById('editorPlaceholder');
    const editorWrap = document.querySelector('#editorContainer .editor-wrap') as HTMLElement;
    if (placeholder) placeholder.style.display = '';
    if (editorWrap) editorWrap.style.display = 'none';
    setEditorChromeVisible(false);
}
