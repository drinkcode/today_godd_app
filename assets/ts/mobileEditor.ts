/**
 * 모바일 Obsidian 스타일 에디터 모듈
 *
 * 모바일에서 모달 대신 인라인 편집 화면을 제공합니다.
 * 왼쪽 사이드바 드로어로 작업/그룹 목록을 탐색하고,
 * 메인 영역에서 노트처럼 편집합니다.
 *
 * v2: Property Chips + Bottom Sheet 패턴
 * - 메타데이터를 칩 한 줄로 압축하여 글쓰기 공간 최대화
 * - 각 칩 탭 → 전용 바텀 시트에서 편집
 */

import type { Task } from './types';
import { state } from './config';
import { MOBILE_BREAKPOINT, LS_KEY_TAG_SORT_MODE } from './constants';
import { markDirtyTask, saveTagWeightsDebounced, saveTagGroupReorder, getDefaultValues, getSearchEngine } from './data';
import { addTask, deleteSelectedTasks, getTaskIdsByTag } from './tasks';
import { reorderTasksForHierarchy, applyPinToTopWithChildren, isTaskEffectivelyVisible, getTaskDepth, convertYouTubeLinks } from './utils';
import { decryptRenderedImages } from './imageDecrypt';
import { renderMermaidBlocks } from './mermaidRenderer';
import { isHtmlContent, isMhtmlContent, parseMhtml, renderHtmlPreview } from './htmlRenderer';
import { initImageUpload } from './imageUpload';
import { initTagInput, getTagLeafName } from './tagInput';
import { colorManager } from './colorManager';
import { buildTagTree, filterTagTree, TagTreeNode } from './tagSidebar';
import { registerInlineTagExtension, extractInlineTags, wrapSelectionWithTagSyntax, toggleTagSyntax } from './inlineTagSyntax';
import { registerColorExtensions } from './colorMarkdown';
import { updateBatchToolbarVisibility, closeAllPopovers } from './batchActions';
import { highlightMatch, getDescriptionSnippet } from './searchEngine';
import { recomputeGlobalPriorities } from './priority';
import { onEditorInput, hideRecallCard, isRecallInitialized } from './contextRecall';

/* ==========================================================================
   CDN 라이브러리 타입 선언
   ========================================================================== */

declare const marked: {
    parse: (markdown: string) => string;
} | undefined;

/* ==========================================================================
   모듈 상태
   ========================================================================== */

let currentEditingTaskId: string | null = null;
let isSidebarOpen = false;
let isMobileMode = false;
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let isImageUploadInit = false;
let isMarkdownPreviewActive = false;
let mobileCurrentTags: string[] = [];
let mobileTagFilter: string | null = null;
let mobileTagTreeCollapsed: Record<string, boolean> = {};
let mobileSearchQuery = '';

/** Context Recall 네비게이션 히스토리 스택 (taskId[]) */
let recallNavStack: string[] = [];
/** recall 카드 경유 이동 중 플래그 */
let isRecallNavigating = false;
let mobileColorFilter = new Set<string>();
let mobileSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let mobileTagSearchQuery = '';
let mobileTagSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let mobilePrioritySortActive = false;
let mobileReorderMode = false;
let mobileReorderTag: string | null = null;

/**
 * 모바일 Context Recall 뒤로가기 바 표시/숨김을 갱신합니다.
 */
function updateMobileBackBar(): void {
    const bar = document.getElementById('mobileRecallBackBar');
    const label = document.getElementById('mobileRecallBackLabel');
    if (!bar) return;
    if (recallNavStack.length > 0) {
        bar.style.display = '';
        const prevId = recallNavStack[recallNavStack.length - 1];
        const prevTask = state.tasks.find(t => t.id === prevId);
        if (label) label.textContent = prevTask ? prevTask.name : '이전 작업';
    } else {
        bar.style.display = 'none';
    }
}

function escapeHtmlMobile(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Property state (칩 + 바텀시트에서 사용)
let mobileCurrentColor: string = '';
let mobileCurrentStart: string = '';
let mobileCurrentEnd: string = '';
let mobileCurrentPinToday: boolean = false;
let mobileCurrentPinTop: boolean = false;
let mobileDateMode: 'single' | 'range' = 'single';

// 모바일 멀티 셀렉션 모드 상태
let isMobileSelectMode = false;
let longPressTimer: ReturnType<typeof setTimeout> | null = null;
let longPressFired = false; // long-press 발동 후 click 방지용

/* ==========================================================================
   모바일 감지
   ========================================================================== */

export function isMobile(): boolean {
    return window.innerWidth <= MOBILE_BREAKPOINT;
}

/* ==========================================================================
   초기화
   ========================================================================== */

export function initMobileEditor(): void {
    if (!isMobile()) return;
    isMobileMode = true;

    registerInlineTagExtension();
    registerColorExtensions();

    setupSidebarToggle();
    setupSidebarActions();
    setupInlineEditorEvents();
    setupMobileTopBarActions();
    setupMobileActionSheet();
    setupMobileTagFilter();
    setupMobileSearchAndColorFilter();
    setupMobilePrioritySort();
    setupMarkdownToggle();
    setupPropChipEvents();
    setupDateSheet();
    setupColorSheet();
    setupTagAddSheet();
    renderSidebarList();

    syncProjectName();
    updateMobileLockIcon();

    // Context Recall: 태스크 이름 클릭 → 해당 태스크로 이동 (히스토리 push)
    document.addEventListener('context-recall-navigate', ((e: CustomEvent) => {
        const taskId = e.detail?.taskId;
        if (!taskId) return;
        if (currentEditingTaskId && currentEditingTaskId !== taskId) {
            recallNavStack.push(currentEditingTaskId);
            if (recallNavStack.length > 20) recallNavStack.shift();
        }
        loadTaskInEditor(taskId);
        updateMobileBackBar();
    }) as EventListener);

    // Context Recall: 뒤로가기 버튼 클릭
    document.getElementById('mobileRecallBackBtn')?.addEventListener('click', () => {
        if (recallNavStack.length === 0) return;
        let prevId: string | undefined;
        while (recallNavStack.length > 0) {
            prevId = recallNavStack.pop();
            if (state.tasks.find(t => t.id === prevId)) break;
            prevId = undefined;
        }
        if (!prevId) { updateMobileBackBar(); return; }
        loadTaskInEditor(prevId);
        updateMobileBackBar();
    });

    // Context Recall: 스니펫 클릭 → 에디터 커서 위치에 텍스트 삽입
    document.addEventListener('context-recall-insert', ((e: CustomEvent) => {
        const text = e.detail?.text;
        if (!text) return;
        const textarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
        if (textarea) {
            const pos = textarea.selectionStart;
            const before = textarea.value.slice(0, pos);
            const after = textarea.value.slice(pos);
            textarea.value = before + text + after;
            textarea.selectionStart = textarea.selectionEnd = pos + text.length;
            textarea.dispatchEvent(new Event('input'));
            textarea.focus();
        }
    }) as EventListener);

    if (state.tasks.length > 0) {
        const ordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
        if (ordered.length > 0) {
            loadTaskInEditor(ordered[0].id);
        }
    }
}

/* ==========================================================================
   사이드바 토글
   ========================================================================== */

function setupSidebarToggle(): void {
    const hamburgerBtn = document.getElementById('mobileHamburgerBtn');
    const backdrop = document.getElementById('mobileSidebarBackdrop');

    hamburgerBtn?.addEventListener('click', toggleSidebar);
    backdrop?.addEventListener('click', closeSidebar);
}

function toggleSidebar(): void {
    isSidebarOpen ? closeSidebar() : openSidebar();
}

function openSidebar(): void {
    const sidebar = document.getElementById('mobileSidebar');
    const backdrop = document.getElementById('mobileSidebarBackdrop');
    sidebar?.classList.add('open');
    backdrop?.classList.add('active');
    isSidebarOpen = true;
    renderSidebarList();
}

export function closeSidebar(): void {
    const sidebar = document.getElementById('mobileSidebar');
    const backdrop = document.getElementById('mobileSidebarBackdrop');
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('active');
    isSidebarOpen = false;
}

/* ==========================================================================
   사이드바 목록 렌더링
   ========================================================================== */

export function renderSidebarList(): void {
    const listContainer = document.getElementById('mobileSidebarList');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    // 선택 모드 헤더 업데이트
    updateMobileSelectHeader();

    // 텍스트 검색 활성 시
    if (mobileSearchQuery) {
        const engine = getSearchEngine();
        const colorFilter = mobileColorFilter.size > 0 ? mobileColorFilter : undefined;
        const results = engine.search(mobileSearchQuery, colorFilter);
        if (mobilePrioritySortActive) {
            results.sort((a, b) => b.score - a.score);
        }
        results.forEach(result => {
            const task = result.task;
            const isSelected = isMobileSelectMode
                ? state.selectedTaskIds.has(task.id)
                : task.id === currentEditingTaskId;

            const item = document.createElement('div');
            item.className = `mobile-sidebar-item${task.isGroup ? ' is-group' : ''}${isSelected ? ' selected' : ''}`;
            item.dataset.taskId = task.id;
            item.style.paddingLeft = '12px';

            const dot = document.createElement('span');
            dot.className = 'item-color-dot';
            dot.style.backgroundColor = task.color || '#ccc';
            item.appendChild(dot);

            const content = document.createElement('div');
            content.className = 'mobile-sidebar-item-content';
            const nameEl = document.createElement('span');
            nameEl.className = 'item-name';
            nameEl.innerHTML = highlightMatch(task.name, mobileSearchQuery);
            content.appendChild(nameEl);

            // description 매칭 스니펫 표시
            if (task.description && task.description.toLowerCase().includes(mobileSearchQuery.toLowerCase())) {
                const snippetEl = document.createElement('div');
                snippetEl.className = 'search-match-snippet';
                snippetEl.innerHTML = getDescriptionSnippet(task.description, mobileSearchQuery);
                content.appendChild(snippetEl);
            }

            item.appendChild(content);

            item.addEventListener('click', () => {
                if (isMobileSelectMode) {
                    toggleMobileSelection(task.id);
                } else {
                    handleSidebarItemClick(task.id);
                }
            });

            listContainer.appendChild(item);
        });
        return;
    }

    // 우선순위 정렬 모드: 플랫 리스트, 점수 내림차순
    if (mobilePrioritySortActive && !mobileSearchQuery) {
        recomputeGlobalPriorities();
        let filtered = state.tasks.filter(t => !t.isGroup);

        if (mobileTagFilter) {
            filtered = filtered.filter(t =>
                t.tags?.some(tag => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + '/'))
            );
        }
        if (mobileColorFilter.size > 0) {
            filtered = filtered.filter(t => mobileColorFilter.has((t.color || '').toUpperCase()));
        }

        filtered.sort((a, b) => {
            const sa = state.globalPriorityCache.get(a.id) ?? 0;
            const sb = state.globalPriorityCache.get(b.id) ?? 0;
            return sb - sa;
        });

        for (const task of filtered) {
            const isSelected = isMobileSelectMode
                ? state.selectedTaskIds.has(task.id)
                : task.id === currentEditingTaskId;

            const item = document.createElement('div');
            item.className = `mobile-sidebar-item${isSelected ? ' selected' : ''}`;
            item.dataset.taskId = task.id;
            item.style.paddingLeft = '12px';

            const dot = document.createElement('span');
            dot.className = 'item-color-dot';
            dot.style.backgroundColor = task.color || '#ccc';
            item.appendChild(dot);

            const content = document.createElement('div');
            content.className = 'mobile-sidebar-item-content';

            const nameEl = document.createElement('span');
            nameEl.className = 'item-name';
            nameEl.textContent = task.name;
            content.appendChild(nameEl);

            const score = state.globalPriorityCache.get(task.id);
            if (score !== undefined && score > 0) {
                const badge = document.createElement('span');
                badge.className = 'mobile-priority-badge';
                badge.textContent = `★${score.toFixed(1)}`;
                content.appendChild(badge);
            }

            item.appendChild(content);
            item.addEventListener('click', () => {
                if (isMobileSelectMode) {
                    toggleMobileSelection(task.id);
                } else {
                    handleSidebarItemClick(task.id);
                }
            });
            listContainer.appendChild(item);
        }
        return;
    }

    // 순위 편집 모드: 해당 태그 작업만 tagPriorities 순으로 표시 + ▲▼
    if (mobileReorderMode && mobileReorderTag) {
        const tag = mobileReorderTag;
        const tagTasks = state.tasks.filter(t =>
            !t.isGroup && t.tags?.some(tt => tt === tag || tt.startsWith(tag + '/'))
        );
        tagTasks.sort((a, b) => {
            const rA = a.tagPriorities?.[tag] ?? Infinity;
            const rB = b.tagPriorities?.[tag] ?? Infinity;
            return rA - rB;
        });

        tagTasks.forEach((task, index) => {
            const item = document.createElement('div');
            item.className = 'mobile-sidebar-item mobile-reorder-item';
            item.dataset.taskId = task.id;

            const grip = document.createElement('span');
            grip.className = 'mobile-reorder-grip';
            grip.textContent = '≡';
            item.appendChild(grip);

            const rankEl = document.createElement('span');
            rankEl.className = 'mobile-reorder-rank';
            rankEl.textContent = `#${index + 1}`;
            item.appendChild(rankEl);

            const dot = document.createElement('span');
            dot.className = 'item-color-dot';
            dot.style.backgroundColor = task.color || '#ccc';
            item.appendChild(dot);

            const nameEl = document.createElement('span');
            nameEl.className = 'item-name';
            nameEl.style.flex = '1';
            nameEl.textContent = task.name;
            item.appendChild(nameEl);

            if (index > 0) {
                const upBtn = document.createElement('button');
                upBtn.className = 'mobile-reorder-arrow';
                upBtn.textContent = '▲';
                upBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    swapReorderTasks(tag, tagTasks, index, index - 1);
                });
                item.appendChild(upBtn);
            }
            if (index < tagTasks.length - 1) {
                const downBtn = document.createElement('button');
                downBtn.className = 'mobile-reorder-arrow';
                downBtn.textContent = '▼';
                downBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    swapReorderTasks(tag, tagTasks, index, index + 1);
                });
                item.appendChild(downBtn);
            }

            item.addEventListener('click', () => handleSidebarItemClick(task.id));
            listContainer.appendChild(item);
        });
        return;
    }

    const orderedTasks = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
    const tasksMap = new Map(state.tasks.map(t => [t.id, t]));

    orderedTasks.forEach(task => {
        if (!isTaskEffectivelyVisible(task.id, tasksMap)) return;

        // 태그 필터 적용
        if (mobileTagFilter) {
            if (task.isGroup) {
                const hasMatchingChild = state.tasks.some(t =>
                    t.parentId === task.id &&
                    t.tags?.some(tag => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + '/'))
                );
                if (!hasMatchingChild && !task.tags?.some(tag =>
                    tag === mobileTagFilter || tag.startsWith(mobileTagFilter + '/')
                )) return;
            } else {
                if (!task.tags?.some(tag =>
                    tag === mobileTagFilter || tag.startsWith(mobileTagFilter + '/')
                )) return;
            }
        }

        // 색상 필터 적용 (검색 없이 색상만)
        if (mobileColorFilter.size > 0) {
            const c = (task.color || '').toUpperCase();
            if (!mobileColorFilter.has(c)) {
                if (task.isGroup) {
                    const hasMatchingChild = state.tasks.some(t =>
                        t.parentId === task.id && mobileColorFilter.has((t.color || '').toUpperCase())
                    );
                    if (!hasMatchingChild) return;
                } else {
                    return;
                }
            }
        }

        const depth = getTaskDepth(task.id, tasksMap);
        const isSelected = isMobileSelectMode
            ? state.selectedTaskIds.has(task.id)
            : task.id === currentEditingTaskId;

        const item = document.createElement('div');
        item.className = `mobile-sidebar-item${task.isGroup ? ' is-group' : ''}${isSelected ? ' selected' : ''}`;
        item.dataset.taskId = task.id;
        item.style.paddingLeft = (12 + depth * 16) + 'px';

        // 선택 모드: 체크박스 추가
        if (isMobileSelectMode) {
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'mobile-select-checkbox';
            checkbox.checked = state.selectedTaskIds.has(task.id);
            checkbox.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleMobileSelection(task.id);
            });
            item.appendChild(checkbox);
        }

        if (task.isGroup) {
            const toggle = document.createElement('span');
            toggle.className = 'group-toggle';
            toggle.textContent = task.isCollapsed ? '▶' : '▼';
            toggle.addEventListener('click', async (e) => {
                e.stopPropagation();
                task.isCollapsed = !task.isCollapsed;
                markDirtyTask(task.id);
                renderSidebarList();
            });
            item.appendChild(toggle);
        }

        const dot = document.createElement('span');
        dot.className = 'item-color-dot';
        dot.style.backgroundColor = task.color || '#ccc';
        item.appendChild(dot);

        const content = document.createElement('div');
        content.className = 'mobile-sidebar-item-content';

        const nameEl = document.createElement('span');
        nameEl.className = 'item-name';
        nameEl.textContent = task.name;
        content.appendChild(nameEl);

        if (task.tags && task.tags.length > 0) {
            const tagsRow = document.createElement('div');
            tagsRow.className = 'mobile-sidebar-item-tags';
            const maxShow = 2;
            task.tags.slice(0, maxShow).forEach(tag => {
                const chip = document.createElement('span');
                chip.className = 'mobile-sidebar-tag-chip';
                chip.textContent = getTagLeafName(tag);
                chip.title = tag;
                if (!isMobileSelectMode) {
                    // Long-press → 해당 태그 작업 일괄 선택
                    let chipLPFired = false;
                    let chipLPTimer: ReturnType<typeof setTimeout> | null = null;

                    chip.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (chipLPFired) { chipLPFired = false; return; }
                        setMobileTagFilter(tag);
                    });
                    chip.addEventListener('touchstart', (e) => {
                        e.stopPropagation();
                        chipLPFired = false;
                        chipLPTimer = setTimeout(() => {
                            chipLPTimer = null;
                            chipLPFired = true;
                            selectTasksByTagMobile(tag);
                        }, 500);
                    }, { passive: true });
                    chip.addEventListener('touchend', (e) => {
                        e.stopPropagation();
                        if (chipLPTimer) { clearTimeout(chipLPTimer); chipLPTimer = null; }
                    });
                    chip.addEventListener('touchmove', () => {
                        if (chipLPTimer) { clearTimeout(chipLPTimer); chipLPTimer = null; }
                    });
                }
                tagsRow.appendChild(chip);
            });
            if (task.tags.length > maxShow) {
                const more = document.createElement('span');
                more.className = 'mobile-sidebar-tag-more';
                more.textContent = `+${task.tags.length - maxShow}`;
                tagsRow.appendChild(more);
            }
            content.appendChild(tagsRow);
        }

        item.appendChild(content);

        // 클릭 핸들러: 선택 모드 vs 일반 모드
        if (isMobileSelectMode) {
            item.addEventListener('click', () => {
                toggleMobileSelection(task.id);
            });
        } else {
            item.addEventListener('click', () => {
                // long-press 발동 후 click은 무시
                if (longPressFired) {
                    longPressFired = false;
                    return;
                }
                handleSidebarItemClick(task.id);
            });

            // Long-press 핸들러
            item.addEventListener('touchstart', () => {
                longPressFired = false;
                longPressTimer = setTimeout(() => {
                    longPressTimer = null;
                    longPressFired = true;
                    enterMobileSelectMode(task.id);
                }, 500);
            }, { passive: true });

            item.addEventListener('touchend', () => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
            });

            item.addEventListener('touchmove', () => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
            });
        }

        listContainer.appendChild(item);
    });
}

function handleSidebarItemClick(taskId: string): void {
    autoSaveCurrentTask();
    // 사이드바 직접 선택 시 recall 네비게이션 스택 초기화
    recallNavStack.length = 0;
    loadTaskInEditor(taskId);
    updateMobileBackBar();
    closeSidebar();
}

/* ==========================================================================
   모바일 멀티 셀렉션 모드
   ========================================================================== */

/**
 * 모바일 선택 모드 진입
 */
function enterMobileSelectMode(firstTaskId: string): void {
    if (isMobileSelectMode) return;

    isMobileSelectMode = true;
    state.selectedTaskIds.clear();
    state.selectedTaskIds.add(firstTaskId);

    // 햅틱 피드백
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }

    renderSidebarList();
    updateBatchToolbarVisibility();
}

/**
 * 모바일 선택 모드 종료
 */
export function exitMobileSelectMode(): void {
    if (!isMobileSelectMode) return;

    isMobileSelectMode = false;
    closeAllPopovers();
    state.selectedTaskIds.clear();
    state.lastSelectedTaskId = null;

    updateBatchToolbarVisibility();
    renderSidebarList();
}

/**
 * 모바일 선택 모드 여부 반환
 */
export function getIsMobileSelectMode(): boolean {
    return isMobileSelectMode;
}

/**
 * 모바일에서 태그 Long-press 시 해당 태그 작업 일괄 선택 (3-way toggle)
 */
function selectTasksByTagMobile(tag: string): void {
    const tagTaskIds = getTaskIdsByTag(tag);
    if (tagTaskIds.length === 0) return;

    if (!isMobileSelectMode) {
        isMobileSelectMode = true;
        state.selectedTaskIds.clear();
    }

    // 항상 추가만 (해제는 취소 버튼 / 선택 모드 종료로)
    tagTaskIds.forEach(id => state.selectedTaskIds.add(id));

    if (navigator.vibrate) navigator.vibrate(50);
    updateBatchToolbarVisibility();
    renderSidebarList();
}

/**
 * 모바일 선택 토글
 */
function toggleMobileSelection(taskId: string): void {
    if (state.selectedTaskIds.has(taskId)) {
        state.selectedTaskIds.delete(taskId);
    } else {
        state.selectedTaskIds.add(taskId);
    }

    // 선택 수 0이면 선택 모드 자동 종료
    if (state.selectedTaskIds.size === 0) {
        exitMobileSelectMode();
        return;
    }

    updateBatchToolbarVisibility();

    // 체크박스와 selected 클래스만 업데이트 (전체 재렌더링 없이)
    document.querySelectorAll('.mobile-sidebar-item').forEach(el => {
        const itemId = (el as HTMLElement).dataset.taskId;
        if (!itemId) return;
        const isSelected = state.selectedTaskIds.has(itemId);
        el.classList.toggle('selected', isSelected);
        const checkbox = el.querySelector('.mobile-select-checkbox') as HTMLInputElement | null;
        if (checkbox) checkbox.checked = isSelected;
    });

    updateMobileSelectHeader();
}

/**
 * 선택 모드 헤더 업데이트
 */
function updateMobileSelectHeader(): void {
    const header = document.querySelector('.mobile-sidebar-header') as HTMLElement | null;
    if (!header) return;

    if (isMobileSelectMode) {
        header.classList.add('select-mode');

        let selectInfo = header.querySelector('.mobile-select-header-info') as HTMLElement | null;
        if (!selectInfo) {
            // 기존 헤더 내용 숨기기
            const projectName = header.querySelector('#mobileSidebarProjectName') as HTMLElement | null;
            const switchBtn = header.querySelector('#mobileSidebarProjectSwitchBtn') as HTMLElement | null;
            if (projectName) projectName.style.display = 'none';
            if (switchBtn) switchBtn.style.display = 'none';

            selectInfo = document.createElement('div');
            selectInfo.className = 'mobile-select-header-info';

            const countSpan = document.createElement('span');
            countSpan.className = 'mobile-select-count';
            selectInfo.appendChild(countSpan);

            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'btn btn-secondary btn-sm mobile-select-cancel-btn';
            cancelBtn.textContent = '취소';
            cancelBtn.addEventListener('click', () => exitMobileSelectMode());
            selectInfo.appendChild(cancelBtn);

            header.appendChild(selectInfo);
        }

        const countEl = selectInfo.querySelector('.mobile-select-count');
        if (countEl) {
            countEl.textContent = `${state.selectedTaskIds.size}개 선택됨`;
        }
    } else {
        header.classList.remove('select-mode');

        // 선택 모드 UI 제거, 기존 헤더 복원
        const selectInfo = header.querySelector('.mobile-select-header-info');
        if (selectInfo) selectInfo.remove();

        const projectName = header.querySelector('#mobileSidebarProjectName') as HTMLElement | null;
        const switchBtn = header.querySelector('#mobileSidebarProjectSwitchBtn') as HTMLElement | null;
        if (projectName) projectName.style.display = '';
        if (switchBtn) switchBtn.style.display = '';
    }
}

/* ==========================================================================
   유틸리티
   ========================================================================== */

function mobileDateISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatDateChipText(start?: string, end?: string): string {
    if (!start) return '날짜 설정';
    const fmt = (d: string) => {
        const parts = d.split('-');
        return `${parseInt(parts[1])}/${parseInt(parts[2])}`;
    };
    if (!end || start === end) return fmt(start);
    const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
    return `${fmt(start)}~${fmt(end)} (${days}일)`;
}

/* ==========================================================================
   Property Chip Row 렌더링
   ========================================================================== */

function renderPropChips(task: Task): void {
    const isLocked = state.isEditLocked;

    // 잠금 상태
    const chipsContainer = document.getElementById('mobilePropChips');
    if (chipsContainer) {
        chipsContainer.classList.toggle('locked', isLocked);
    }

    // 날짜 칩
    const dateChip = document.getElementById('mobilePropDateChip');
    const dateText = document.getElementById('mobilePropDateText');
    if (dateChip && dateText) {
        dateChip.style.display = task.isGroup ? 'none' : '';
        dateText.textContent = formatDateChipText(task.start, task.end);
        dateChip.classList.toggle('empty', !task.start);
    }

    // 색상 칩
    const colorDot = document.getElementById('mobilePropColorDot');
    if (colorDot) {
        (colorDot as HTMLElement).style.backgroundColor = task.color || getDefaultValues().taskColor;
    }

    // 핀 칩
    const pinTodayChip = document.getElementById('mobilePropPinTodayChip');
    const pinTopChip = document.getElementById('mobilePropPinTopChip');
    if (pinTodayChip) pinTodayChip.style.display = task.pinToToday ? '' : 'none';
    if (pinTopChip) pinTopChip.style.display = task.pinToTop ? '' : 'none';

    // 태그 칩
    renderPropTagChips(task.tags || []);
}

function renderPropTagChips(tags: string[]): void {
    const container = document.getElementById('mobilePropTags');
    if (!container) return;
    container.innerHTML = '';

    const maxShow = 3;
    tags.slice(0, maxShow).forEach(tag => {
        const chip = document.createElement('span');
        chip.className = 'mobile-prop-tag-chip';
        chip.textContent = getTagLeafName(tag);
        chip.title = tag;
        chip.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.isEditLocked) return;
            openTagAddSheet();
        });
        container.appendChild(chip);
    });

    if (tags.length > maxShow) {
        const more = document.createElement('span');
        more.className = 'mobile-prop-tag-chip';
        more.textContent = `+${tags.length - maxShow}`;
        more.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.isEditLocked) return;
            openTagAddSheet();
        });
        container.appendChild(more);
    }
}

/* ==========================================================================
   Property Chip 이벤트
   ========================================================================== */

function setupPropChipEvents(): void {
    document.getElementById('mobilePropDateChip')?.addEventListener('click', () => {
        if (state.isEditLocked) return;
        openDateSheet();
    });

    document.getElementById('mobilePropColorChip')?.addEventListener('click', () => {
        if (state.isEditLocked) return;
        openColorSheet();
    });

    document.getElementById('mobilePropAddTagBtn')?.addEventListener('click', () => {
        if (state.isEditLocked) return;
        openTagAddSheet();
    });

    // 핀 칩 클릭 → 토글 off
    document.getElementById('mobilePropPinTodayChip')?.addEventListener('click', () => {
        if (state.isEditLocked) return;
        mobileCurrentPinToday = false;
        updatePinChipUI();
        syncPinCheckboxes();
        scheduleAutoSave();
    });

    document.getElementById('mobilePropPinTopChip')?.addEventListener('click', () => {
        if (state.isEditLocked) return;
        mobileCurrentPinTop = false;
        updatePinChipUI();
        syncPinCheckboxes();
        scheduleAutoSave();
    });
}

function updatePinChipUI(): void {
    const pinTodayChip = document.getElementById('mobilePropPinTodayChip');
    const pinTopChip = document.getElementById('mobilePropPinTopChip');
    if (pinTodayChip) pinTodayChip.style.display = mobileCurrentPinToday ? '' : 'none';
    if (pinTopChip) pinTopChip.style.display = mobileCurrentPinTop ? '' : 'none';
}

function syncPinCheckboxes(): void {
    const pinTodayCb = document.getElementById('mobilePropPinToday') as HTMLInputElement;
    const pinTopCb = document.getElementById('mobilePropPinTop') as HTMLInputElement;
    if (pinTodayCb) pinTodayCb.checked = mobileCurrentPinToday;
    if (pinTopCb) pinTopCb.checked = mobileCurrentPinTop;
}

/* ==========================================================================
   Date Bottom Sheet
   ========================================================================== */

function setupDateSheet(): void {
    document.getElementById('mobileDateSheetBackdrop')?.addEventListener('click', closeDateSheet);

    // 모드 토글 (단일/기간)
    document.querySelectorAll('#mobileDateSheet .mobile-prop-date-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = (btn as HTMLElement).dataset.mode as 'single' | 'range';
            mobileDateMode = mode;
            updateDateModeUI();
            if (mode === 'single') {
                mobileCurrentEnd = mobileCurrentStart;
            }
            updateDateChipFromSheet();
            scheduleAutoSave();
        });
    });

    // 날짜 입력 변경
    document.getElementById('mobilePropDateStart')?.addEventListener('change', () => {
        const startInput = document.getElementById('mobilePropDateStart') as HTMLInputElement;
        mobileCurrentStart = startInput?.value || '';
        if (mobileDateMode === 'single') {
            mobileCurrentEnd = mobileCurrentStart;
        }
        updateDateSheetDuration();
        updateDateChipFromSheet();
        scheduleAutoSave();
    });

    document.getElementById('mobilePropDateEnd')?.addEventListener('change', () => {
        const endInput = document.getElementById('mobilePropDateEnd') as HTMLInputElement;
        mobileCurrentEnd = endInput?.value || '';
        updateDateSheetDuration();
        updateDateChipFromSheet();
        scheduleAutoSave();
    });

    // 프리셋 버튼
    document.querySelectorAll('#mobileDateSheet .task-date-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = (btn as HTMLElement).dataset.preset;
            if (preset === 'today') {
                const today = mobileDateISO(new Date());
                mobileCurrentStart = today;
                mobileCurrentEnd = today;
                mobileDateMode = 'single';
            } else {
                const days = parseInt((btn as HTMLElement).dataset.days || '0', 10);
                if (days > 0) {
                    const startDate = new Date();
                    const endDate = new Date();
                    endDate.setDate(endDate.getDate() + days - 1);
                    if (!mobileCurrentStart) mobileCurrentStart = mobileDateISO(startDate);
                    mobileCurrentEnd = mobileDateISO(endDate);
                    mobileDateMode = 'range';
                }
            }
            fillDateSheetInputs();
            updateDateModeUI();
            updateDateSheetDuration();
            updateDateChipFromSheet();
            scheduleAutoSave();
            // 프리셋 선택 후 자동 닫기
            setTimeout(closeDateSheet, 300);
        });
    });

    // 날짜 초기화
    document.getElementById('mobilePropDateClear')?.addEventListener('click', () => {
        mobileCurrentStart = '';
        mobileCurrentEnd = '';
        mobileDateMode = 'single';
        fillDateSheetInputs();
        updateDateModeUI();
        updateDateSheetDuration();
        updateDateChipFromSheet();
        scheduleAutoSave();
        setTimeout(closeDateSheet, 300);
    });
}

function openDateSheet(): void {
    fillDateSheetInputs();
    updateDateModeUI();
    updateDateSheetDuration();

    const sheet = document.getElementById('mobileDateSheet');
    const backdrop = document.getElementById('mobileDateSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');
}

function closeDateSheet(): void {
    const sheet = document.getElementById('mobileDateSheet');
    const backdrop = document.getElementById('mobileDateSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

function fillDateSheetInputs(): void {
    const startInput = document.getElementById('mobilePropDateStart') as HTMLInputElement;
    const endInput = document.getElementById('mobilePropDateEnd') as HTMLInputElement;
    if (startInput) startInput.value = mobileCurrentStart;
    if (endInput) endInput.value = mobileCurrentEnd;
}

function updateDateModeUI(): void {
    document.querySelectorAll('#mobileDateSheet .mobile-prop-date-mode-btn').forEach(btn => {
        btn.classList.toggle('active', (btn as HTMLElement).dataset.mode === mobileDateMode);
    });
    const endRow = document.getElementById('mobilePropDateEndRow');
    if (endRow) endRow.style.display = mobileDateMode === 'range' ? '' : 'none';
}

function updateDateSheetDuration(): void {
    const el = document.getElementById('mobilePropDateDuration');
    if (!el) return;
    if (!mobileCurrentStart || !mobileCurrentEnd || mobileCurrentStart === mobileCurrentEnd) {
        el.textContent = '';
        return;
    }
    const days = Math.round((new Date(mobileCurrentEnd).getTime() - new Date(mobileCurrentStart).getTime()) / 86400000) + 1;
    el.textContent = days > 0 ? `${days}일간` : '';
}

function updateDateChipFromSheet(): void {
    const dateText = document.getElementById('mobilePropDateText');
    const dateChip = document.getElementById('mobilePropDateChip');
    if (dateText) dateText.textContent = formatDateChipText(mobileCurrentStart, mobileCurrentEnd);
    if (dateChip) dateChip.classList.toggle('empty', !mobileCurrentStart);
}

/* ==========================================================================
   Color Bottom Sheet
   ========================================================================== */

function setupColorSheet(): void {
    document.getElementById('mobilePropColorSheetBackdrop')?.addEventListener('click', closeColorSheet);

    // 프리셋 스와치 클릭
    document.querySelectorAll('#mobilePropColorGrid .mobile-prop-color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            const color = (swatch as HTMLElement).dataset.color;
            if (color) {
                mobileCurrentColor = color;
                updateColorSwatchSelection();
                updateColorChipUI();
                scheduleAutoSave();
                setTimeout(closeColorSheet, 200);
            }
        });
    });

    // 커스텀 색상
    document.getElementById('mobilePropColorCustom')?.addEventListener('input', () => {
        const input = document.getElementById('mobilePropColorCustom') as HTMLInputElement;
        if (input) {
            mobileCurrentColor = input.value;
            updateColorSwatchSelection();
            updateColorChipUI();
            scheduleAutoSave();
        }
    });
}

function openColorSheet(): void {
    const customInput = document.getElementById('mobilePropColorCustom') as HTMLInputElement;
    if (customInput) customInput.value = mobileCurrentColor;
    updateColorSwatchSelection();
    renderMobileColorHistory();

    const sheet = document.getElementById('mobilePropColorSheet');
    const backdrop = document.getElementById('mobilePropColorSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');
}

function renderMobileColorHistory(): void {
    const recentContainer = document.getElementById('mobilePropColorRecent');
    const frequentContainer = document.getElementById('mobilePropColorFrequent');
    const historyContainer = document.getElementById('mobilePropColorHistory');
    if (!recentContainer || !frequentContainer) return;

    const recent = colorManager.getRecentColors();
    const frequent = colorManager.getFrequentColors();

    // 둘 다 비어있으면 히스토리 섹션 숨기기
    if (recent.length === 0 && frequent.length === 0) {
        if (historyContainer) historyContainer.style.display = 'none';
        return;
    }
    if (historyContainer) historyContainer.style.display = '';

    // 최근 사용
    recentContainer.innerHTML = '';
    if (recent.length === 0) {
        recentContainer.innerHTML = '<span class="mobile-prop-color-empty">아직 없음</span>';
    } else {
        recent.forEach(color => {
            recentContainer.appendChild(createMobileColorHistorySwatch(color));
        });
    }

    // 자주 사용
    frequentContainer.innerHTML = '';
    if (frequent.length === 0) {
        frequentContainer.innerHTML = '<span class="mobile-prop-color-empty">아직 없음</span>';
    } else {
        frequent.forEach(usage => {
            frequentContainer.appendChild(createMobileColorHistorySwatch(usage.color, usage.count));
        });
    }
}

function createMobileColorHistorySwatch(color: string, count?: number): HTMLElement {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'mobile-prop-color-swatch-sm';
    swatch.style.backgroundColor = color;
    swatch.title = color;
    if (color.toUpperCase() === mobileCurrentColor.toUpperCase()) {
        swatch.classList.add('selected');
    }
    if (count && count > 1) {
        const badge = document.createElement('span');
        badge.className = 'mobile-prop-color-count';
        badge.textContent = String(count);
        swatch.appendChild(badge);
    }
    swatch.addEventListener('click', () => {
        mobileCurrentColor = color;
        updateColorSwatchSelection();
        updateColorChipUI();
        scheduleAutoSave();
        setTimeout(closeColorSheet, 200);
    });
    return swatch;
}

function closeColorSheet(): void {
    const sheet = document.getElementById('mobilePropColorSheet');
    const backdrop = document.getElementById('mobilePropColorSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

function updateColorSwatchSelection(): void {
    document.querySelectorAll('#mobilePropColorGrid .mobile-prop-color-swatch').forEach(swatch => {
        const isMatch = (swatch as HTMLElement).dataset.color?.toLowerCase() === mobileCurrentColor.toLowerCase();
        swatch.classList.toggle('selected', isMatch);
    });
}

function updateColorChipUI(): void {
    const colorDot = document.getElementById('mobilePropColorDot');
    if (colorDot) (colorDot as HTMLElement).style.backgroundColor = mobileCurrentColor;
}

/* ==========================================================================
   Tag Add Bottom Sheet
   ========================================================================== */

function setupTagAddSheet(): void {
    document.getElementById('mobileTagAddSheetBackdrop')?.addEventListener('click', closeTagAddSheet);
}

function openTagAddSheet(): void {
    renderTagAddSheetChips();

    const mobileTagsInput = document.getElementById('mobileEditTagsInput') as HTMLInputElement;
    const mobileTagsAutocomplete = document.getElementById('mobileTagsAutocomplete') as HTMLElement;
    const chipContainer = document.getElementById('mobilePropTagCurrentChips') as HTMLElement;

    if (mobileTagsInput && mobileTagsAutocomplete && chipContainer) {
        mobileTagsInput.value = '';
        mobileTagsInput.disabled = false;
        // 태그 입력 재초기화 (시트가 열릴 때마다)
        initTagInput(
            mobileTagsInput,
            chipContainer,
            mobileTagsAutocomplete,
            () => mobileCurrentTags,
            (newTags) => {
                mobileCurrentTags = newTags;
                renderPropTagChips(mobileCurrentTags);
                renderTagAddSheetChips();
                scheduleAutoSave();
            }
        );
    }

    const sheet = document.getElementById('mobileTagAddSheet');
    const backdrop = document.getElementById('mobileTagAddSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');

    // 인풋 포커스
    setTimeout(() => mobileTagsInput?.focus(), 300);
}

function closeTagAddSheet(): void {
    const sheet = document.getElementById('mobileTagAddSheet');
    const backdrop = document.getElementById('mobileTagAddSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

function renderTagAddSheetChips(): void {
    const container = document.getElementById('mobilePropTagCurrentChips');
    if (!container) return;
    container.innerHTML = '';

    mobileCurrentTags.forEach(tag => {
        const chip = document.createElement('span');
        chip.className = 'mobile-prop-tag-current-chip';
        chip.innerHTML = `${getTagLeafName(tag)}<span class="remove-tag" title="${tag}">✕</span>`;
        chip.querySelector('.remove-tag')?.addEventListener('click', () => {
            mobileCurrentTags = mobileCurrentTags.filter(t => t !== tag);
            renderPropTagChips(mobileCurrentTags);
            renderTagAddSheetChips();
            scheduleAutoSave();
        });
        container.appendChild(chip);
    });
}

/* ==========================================================================
   인라인 에디터: loadTaskInEditor
   ========================================================================== */

export function loadTaskInEditor(taskId: string): void {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    hideRecallCard();
    currentEditingTaskId = taskId;

    // 선택 상태 업데이트
    state.selectedTaskIds.clear();
    state.selectedTaskIds.add(taskId);
    state.lastSelectedTaskId = taskId;

    // 빈 상태 숨기고 폼 표시
    const emptyState = document.getElementById('mobileEditEmpty');
    const editForm = document.getElementById('mobileEditForm');
    if (emptyState) emptyState.style.display = 'none';
    if (editForm) editForm.style.display = '';

    // 제목 + 설명
    const taskIdInput = document.getElementById('mobileEditTaskId') as HTMLInputElement;
    const nameInput = document.getElementById('mobileEditTaskName') as HTMLInputElement;
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;

    if (taskIdInput) taskIdInput.value = task.id;
    if (nameInput) nameInput.value = task.name;
    if (descTextarea) descTextarea.value = task.description || '';

    // 모듈 상태에 메타데이터 로드
    mobileCurrentColor = task.color || getDefaultValues().taskColor;
    mobileCurrentStart = task.start || '';
    mobileCurrentEnd = task.end || '';
    mobileCurrentPinToday = task.pinToToday || false;
    mobileCurrentPinTop = task.pinToTop || false;
    mobileCurrentTags = [...(task.tags || [])];
    mobileDateMode = (!task.start || !task.end || task.start === task.end) ? 'single' : 'range';

    // 잠금 상태
    const isLocked = state.isEditLocked;
    if (nameInput) nameInput.disabled = isLocked;
    if (descTextarea) descTextarea.disabled = isLocked;

    // 잠금 시 편집 전용 툴바 버튼 숨기기
    const editToolbarBtns = ['mobileImageUploadBtn', 'mobileTagWrapBtn', 'mobileMarkdownToggleBtn'];
    editToolbarBtns.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.style.display = isLocked ? 'none' : '';
    });

    // Property Chip Row 렌더링
    renderPropChips(task);

    // 액션 시트 핀 체크박스 동기화
    syncPinCheckboxes();

    // isGroup 체크박스 동기화
    const isGroupCb = document.getElementById('mobilePropIsGroup') as HTMLInputElement;
    if (isGroupCb) {
        isGroupCb.checked = task.isGroup || false;
        isGroupCb.disabled = state.isEditLocked;
    }

    // 마크다운 미리보기 초기화 (잠금 시 자동 Preview)
    if (isLocked) {
        activateMarkdownPreview();
    } else {
        resetMarkdownPreview();
    }

    // 사이드바 선택 상태 업데이트
    updateSidebarSelection();

    // 이미지 업로드 초기화 (한 번만)
    if (!isImageUploadInit) {
        const imgBtn = document.getElementById('mobileImageUploadBtn') as HTMLButtonElement;
        const imgInput = document.getElementById('mobileImageFileInput') as HTMLInputElement;
        const descArea = document.querySelector('.mobile-edit-description-area') as HTMLElement;

        if (imgBtn && imgInput && descArea && descTextarea) {
            initImageUpload(() => descTextarea, imgBtn, imgInput, descArea);
            isImageUploadInit = true;
        }
    }
}

function updateSidebarSelection(): void {
    document.querySelectorAll('.mobile-sidebar-item').forEach(el => {
        el.classList.remove('selected');
        if ((el as HTMLElement).dataset.taskId === currentEditingTaskId) {
            el.classList.add('selected');
        }
    });
}

/* ==========================================================================
   자동 저장
   ========================================================================== */

function setupInlineEditorEvents(): void {
    // 제목과 설명만 감시 (메타데이터는 바텀 시트에서 처리)
    const fieldsToWatch = ['mobileEditTaskName', 'mobileEditTaskDescription'];

    fieldsToWatch.forEach(id => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => {
            scheduleAutoSave();
            // Context Recall 트리거 (설명 필드만)
            if (id === 'mobileEditTaskDescription' && isRecallInitialized()) {
                const textarea = el as HTMLTextAreaElement;
                const text = textarea.value;
                const cursorPos = textarea.selectionStart;
                const taskIdInput = document.getElementById('mobileEditTaskId') as HTMLInputElement;
                if (taskIdInput?.value && text) {
                    onEditorInput(text, taskIdInput.value, el as HTMLElement, cursorPos);
                }
            }
        });
    });

    // 웹페이지 복사-붙여넣기: text/html 클립보드 감지 → HTML 소스 삽입
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
    descTextarea?.addEventListener('paste', (e: ClipboardEvent) => {
        const htmlData = e.clipboardData?.getData('text/html');
        if (!htmlData) return;
        if (!/<(html|head|body|style|div|table|section)/i.test(htmlData)) return;

        e.preventDefault();
        const start = descTextarea.selectionStart;
        const end = descTextarea.selectionEnd;
        descTextarea.value = descTextarea.value.slice(0, start) + htmlData + descTextarea.value.slice(end);
        descTextarea.selectionStart = descTextarea.selectionEnd = start + htmlData.length;
        descTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

function scheduleAutoSave(): void {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
        autoSaveCurrentTask();
    }, 1000);
}

async function autoSaveCurrentTask(): Promise<void> {
    if (!currentEditingTaskId || state.isEditLocked) return;

    const task = state.tasks.find(t => t.id === currentEditingTaskId);
    if (!task) return;

    const nameInput = document.getElementById('mobileEditTaskName') as HTMLInputElement;
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;

    const newName = nameInput?.value?.trim();
    if (!newName) return;

    // isGroup 상태 업데이트
    const isGroupCb = document.getElementById('mobilePropIsGroup') as HTMLInputElement;
    if (isGroupCb) {
        task.isGroup = isGroupCb.checked;
    }

    // 작업 객체 업데이트
    task.name = newName;
    task.description = descTextarea?.value || '';
    if (mobileCurrentColor) {
        task.color = mobileCurrentColor;
        colorManager.addColor(mobileCurrentColor);
    }
    task.pinToToday = mobileCurrentPinToday;
    task.pinToTop = mobileCurrentPinTop;
    task.tags = [...mobileCurrentTags];

    // 인라인 태그 병합
    const inlineTags = extractInlineTags(task.description || '');
    if (inlineTags.length > 0) {
        task.tags = [...new Set([...task.tags, ...inlineTags])];
    }

    if (!task.isGroup) {
        const newStart = mobileCurrentStart;
        let newEnd = mobileCurrentEnd;
        if (newStart && (!newEnd || mobileDateMode === 'single')) {
            newEnd = newStart;
        }
        if (newStart && newEnd) {
            const startDate = new Date(newStart);
            const endDate = new Date(newEnd);
            if (startDate <= endDate) {
                task.start = newStart;
                task.end = newEnd;
            }
        }
    }

    try {
        markDirtyTask(currentEditingTaskId!);
        getSearchEngine().updateTask(task);
        updateSidebarItemInfo(task.id, task.name, task.color);
    } catch (error) {
        console.error('[MobileEditor] Auto-save failed:', error);
    }
}

function updateSidebarItemInfo(taskId: string, name: string, color: string): void {
    const item = document.querySelector(`.mobile-sidebar-item[data-task-id="${taskId}"]`) as HTMLElement;
    if (!item) return;

    const nameEl = item.querySelector('.item-name');
    if (nameEl) nameEl.textContent = name;

    const dotEl = item.querySelector('.item-color-dot') as HTMLElement;
    if (dotEl) dotEl.style.backgroundColor = color;
}

/* ==========================================================================
   마크다운 미리보기 토글
   ========================================================================== */

function setupMarkdownToggle(): void {
    const toggleBtn = document.getElementById('mobileMarkdownToggleBtn');
    toggleBtn?.addEventListener('click', () => {
        isMarkdownPreviewActive = !isMarkdownPreviewActive;

        const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
        const preview = document.getElementById('mobileEditDescriptionPreview') as HTMLElement;

        if (isMarkdownPreviewActive && descTextarea && preview) {
            const rawContent = descTextarea.value || '';

            // HTML/MHTML 감지 → sandboxed iframe 렌더링
            if (isMhtmlContent(rawContent)) {
                renderHtmlPreview(preview, parseMhtml(rawContent));
            } else if (isHtmlContent(rawContent)) {
                renderHtmlPreview(preview, rawContent);
            } else {
                let content = convertYouTubeLinks(rawContent);
                if (typeof marked !== 'undefined') {
                    preview.innerHTML = marked.parse(content);
                    decryptRenderedImages(preview);
                    renderMermaidBlocks(preview);
                } else {
                    preview.textContent = content;
                }
            }
            descTextarea.style.display = 'none';
            preview.style.display = 'block';
            toggleBtn?.classList.add('active');
        } else if (descTextarea && preview) {
            descTextarea.style.display = 'block';
            preview.style.display = 'none';
            toggleBtn?.classList.remove('active');
        }
    });

    // 태그 래핑 툴바 버튼
    const mobileTagWrapBtn = document.getElementById('mobileTagWrapBtn');
    mobileTagWrapBtn?.addEventListener('click', () => {
        const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
        if (!descTextarea || descTextarea.style.display === 'none') return;
        toggleTagSyntax(descTextarea);
        scheduleAutoSave();
    });

    // 마크다운 문법 도움말 버튼
    const mobileHelpBtn = document.getElementById('mobileMarkdownHelpBtn');
    mobileHelpBtn?.addEventListener('click', () => {
        import('./modal').then(m => m.toggleMarkdownHelp(mobileHelpBtn as HTMLElement));
    });

    // 미리보기 인라인 태그 칩 클릭 핸들러
    const preview = document.getElementById('mobileEditDescriptionPreview');
    preview?.addEventListener('click', (e) => {
        const chip = (e.target as HTMLElement).closest('.inline-tag-chip');
        if (chip) {
            const tag = (chip as HTMLElement).dataset.tag;
            if (tag) setMobileTagFilter(tag);
        }
    });
}

function resetMarkdownPreview(): void {
    isMarkdownPreviewActive = false;
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
    const preview = document.getElementById('mobileEditDescriptionPreview') as HTMLElement;
    const toggleBtn = document.getElementById('mobileMarkdownToggleBtn');

    if (descTextarea) descTextarea.style.display = 'block';
    if (preview) preview.style.display = 'none';
    toggleBtn?.classList.remove('active');
}

function activateMarkdownPreview(): void {
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
    const preview = document.getElementById('mobileEditDescriptionPreview') as HTMLElement;
    const toggleBtn = document.getElementById('mobileMarkdownToggleBtn');

    if (descTextarea && preview) {
        const rawContent = descTextarea.value || '';

        // HTML/MHTML 감지 → sandboxed iframe 렌더링
        if (isMhtmlContent(rawContent)) {
            renderHtmlPreview(preview, parseMhtml(rawContent));
        } else if (isHtmlContent(rawContent)) {
            renderHtmlPreview(preview, rawContent);
        } else {
            let content = convertYouTubeLinks(rawContent);
            if (typeof marked !== 'undefined') {
                preview.innerHTML = marked.parse(content);
                decryptRenderedImages(preview);
                renderMermaidBlocks(preview);
            } else {
                preview.textContent = rawContent;
            }
        }
        descTextarea.style.display = 'none';
        preview.style.display = 'block';
        isMarkdownPreviewActive = true;
        toggleBtn?.classList.add('active');
    }
}

/* ==========================================================================
   상단 바 액션
   ========================================================================== */

function setupMobileTopBarActions(): void {
    const lockBtn = document.getElementById('mobileLockBtn');
    lockBtn?.addEventListener('click', () => {
        const desktopLockBtn = document.getElementById('editLockToggleButton');
        desktopLockBtn?.click();
    });

    const moreBtn = document.getElementById('mobileMoreBtn');
    moreBtn?.addEventListener('click', openMobileActionSheet);
}

export function updateMobileLockIcon(): void {
    const lockBtn = document.getElementById('mobileLockBtn');
    if (!lockBtn) return;
    const icon = lockBtn.querySelector('.lock-icon');
    if (icon) icon.textContent = state.isEditLocked ? '🔒' : '🔓';
}

/* ==========================================================================
   액션 시트
   ========================================================================== */

function setupMobileActionSheet(): void {
    const backdrop = document.getElementById('mobileActionSheetBackdrop');
    const cancelBtn = document.getElementById('mobileActionCancel');

    backdrop?.addEventListener('click', closeMobileActionSheet);
    cancelBtn?.addEventListener('click', closeMobileActionSheet);

    // 삭제
    document.getElementById('mobileActionDelete')?.addEventListener('click', async () => {
        closeMobileActionSheet();
        if (state.isEditLocked || !currentEditingTaskId) return;

        state.selectedTaskIds.clear();
        state.selectedTaskIds.add(currentEditingTaskId);
        await deleteSelectedTasks();
        renderSidebarList();
        currentEditingTaskId = null;

        if (state.tasks.length > 0) {
            const ordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
            loadTaskInEditor(ordered[0].id);
        } else {
            showEmptyState();
        }
    });

    // 초기값 설정
    document.getElementById('mobileActionSetDefaults')?.addEventListener('click', () => {
        closeMobileActionSheet();
        const defaultValueModal = document.getElementById('defaultValueModal') as HTMLElement;
        if (defaultValueModal) {
            defaultValueModal.style.display = 'flex';
        }
    });

    // 프로젝트 전환
    document.getElementById('mobileActionProjectSwitch')?.addEventListener('click', () => {
        closeMobileActionSheet();
        document.getElementById('project-switch-btn-mobile')?.click();
    });

    // 핀 토글
    const pinTodayCb = document.getElementById('mobilePropPinToday') as HTMLInputElement;
    const pinTopCb = document.getElementById('mobilePropPinTop') as HTMLInputElement;

    pinTodayCb?.addEventListener('change', () => {
        mobileCurrentPinToday = pinTodayCb.checked;
        updatePinChipUI();
        scheduleAutoSave();
    });

    pinTopCb?.addEventListener('change', () => {
        mobileCurrentPinTop = pinTopCb.checked;
        updatePinChipUI();
        scheduleAutoSave();
    });

    // isGroup 토글
    const isGroupCb = document.getElementById('mobilePropIsGroup') as HTMLInputElement;
    isGroupCb?.addEventListener('change', () => {
        // 날짜 칩 표시/숨김
        const dateChip = document.getElementById('mobilePropDateChip');
        if (dateChip) dateChip.style.display = isGroupCb.checked ? 'none' : '';
        scheduleAutoSave();
    });
}

function openMobileActionSheet(): void {
    // 핀 체크박스를 현재 상태로 동기화
    syncPinCheckboxes();

    // 잠금 모드일 때 편집 전용 항목 숨기기
    const locked = state.isEditLocked;
    const setDefaultsBtn = document.getElementById('mobileActionSetDefaults');
    const deleteBtn = document.getElementById('mobileActionDelete');
    if (setDefaultsBtn) setDefaultsBtn.style.display = locked ? 'none' : '';
    if (deleteBtn) deleteBtn.style.display = locked ? 'none' : '';

    const sheet = document.getElementById('mobileActionSheet');
    const backdrop = document.getElementById('mobileActionSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');
}

function closeMobileActionSheet(): void {
    const sheet = document.getElementById('mobileActionSheet');
    const backdrop = document.getElementById('mobileActionSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

/* ==========================================================================
   사이드바 액션 버튼 (추가/삭제)
   ========================================================================== */

function setupSidebarActions(): void {
    document.getElementById('mobileFabAdd')?.addEventListener('click', async () => {
        if (state.isEditLocked) return;
        const newTaskId = await addTask(null, 'task');
        if (newTaskId) {
            loadTaskInEditor(newTaskId);
        }
    });

    document.getElementById('mobileSidebarProjectSwitchBtn')?.addEventListener('click', () => {
        closeSidebar();
        document.getElementById('project-switch-btn-mobile')?.click();
    });

    updateMobileSidebarButtonStates();
}

function showEmptyState(): void {
    const emptyState = document.getElementById('mobileEditEmpty');
    const editForm = document.getElementById('mobileEditForm');
    if (emptyState) emptyState.style.display = 'flex';
    if (editForm) editForm.style.display = 'none';
}

/* ==========================================================================
   버튼 상태 관리
   ========================================================================== */

export function updateMobileSidebarButtonStates(): void {
    const addBtn = document.getElementById('mobileFabAdd') as HTMLButtonElement;
    if (addBtn) {
        addBtn.disabled = state.isEditLocked;
        addBtn.style.opacity = state.isEditLocked ? '0.5' : '1';
    }
}

/* ==========================================================================
   프로젝트 이름 동기화
   ========================================================================== */

function syncProjectName(): void {
    const mobileProjectName = document.getElementById('mobileSidebarProjectName');
    const desktopProjectDisplay = document.getElementById('current-project-display-mobile');

    if (mobileProjectName && desktopProjectDisplay) {
        mobileProjectName.textContent = desktopProjectDisplay.textContent || '프로젝트';

        const observer = new MutationObserver(() => {
            mobileProjectName.textContent = desktopProjectDisplay.textContent || '프로젝트';
        });
        observer.observe(desktopProjectDisplay, { childList: true, characterData: true, subtree: true });
    }
}

/* ==========================================================================
   모바일 태그 필터
   ========================================================================== */

function setupMobileTagFilter(): void {
    document.getElementById('mobileTagFilterBtn')?.addEventListener('click', openMobileTagSheet);
    document.getElementById('mobileTagSheetBackdrop')?.addEventListener('click', closeMobileTagSheet);
    document.getElementById('mobileTagFilterClear')?.addEventListener('click', () => {
        setMobileTagFilter(null);
    });

    // 순위 편집 버튼
    document.getElementById('mobileTagReorderBtn')?.addEventListener('click', () => {
        if (state.isEditLocked || !mobileTagFilter) return;
        toggleMobileReorderMode();
    });

    // 태그 검색 입력
    const tagSearchInput = document.getElementById('mobileTagSearchInput') as HTMLInputElement;
    tagSearchInput?.addEventListener('input', () => {
        if (mobileTagSearchDebounceTimer) clearTimeout(mobileTagSearchDebounceTimer);
        mobileTagSearchDebounceTimer = setTimeout(() => {
            mobileTagSearchQuery = tagSearchInput.value.trim();
            renderMobileTagSheetList();
        }, 100);
    });

    // 태그 정렬 토글
    const tagSortBtn = document.getElementById('mobileTagSortToggleBtn');
    if (tagSortBtn) {
        updateMobileTagSortBtn();
        tagSortBtn.addEventListener('click', () => {
            state.tagSortMode = state.tagSortMode === 'alpha' ? 'weight' : 'alpha';
            localStorage.setItem(LS_KEY_TAG_SORT_MODE, state.tagSortMode);
            updateMobileTagSortBtn();
            renderMobileTagSheetList();
        });
    }
}

/* ==========================================================================
   모바일 검색 + 색상 필터
   ========================================================================== */

function setupMobileSearchAndColorFilter(): void {
    // 검색 입력
    const searchInput = document.getElementById('mobileSearchInput') as HTMLInputElement;
    searchInput?.addEventListener('input', () => {
        if (mobileSearchDebounceTimer) clearTimeout(mobileSearchDebounceTimer);
        mobileSearchDebounceTimer = setTimeout(() => {
            mobileSearchQuery = searchInput.value.trim();
            renderSidebarList();
        }, 150);
    });

    // 색상 필터 버튼
    document.getElementById('mobileColorFilterBtn')?.addEventListener('click', openMobileColorSheet);
    document.getElementById('mobileColorSheetBackdrop')?.addEventListener('click', closeMobileColorSheet);
    document.getElementById('mobileColorSheetClear')?.addEventListener('click', () => {
        mobileColorFilter.clear();
        updateMobileColorFilterBanner();
        renderSidebarList();
        renderMobileColorSheetList();
    });
    document.getElementById('mobileColorFilterClear')?.addEventListener('click', () => {
        mobileColorFilter.clear();
        updateMobileColorFilterBanner();
        renderSidebarList();
    });
}

/* ==========================================================================
   모바일 우선순위 정렬
   ========================================================================== */

function setupMobilePrioritySort(): void {
    const btn = document.getElementById('mobilePrioritySortBtn');
    btn?.addEventListener('click', () => {
        mobilePrioritySortActive = !mobilePrioritySortActive;
        if (mobilePrioritySortActive) recomputeGlobalPriorities();
        updateMobilePrioritySortBtn();
        renderSidebarList();
    });
}

function updateMobilePrioritySortBtn(): void {
    const btn = document.getElementById('mobilePrioritySortBtn');
    if (!btn) return;
    btn.classList.toggle('active', mobilePrioritySortActive);
    btn.textContent = mobilePrioritySortActive ? '⚡✓' : '⚡';
}

/* ==========================================================================
   모바일 태그 순위 편집 모드
   ========================================================================== */

function toggleMobileReorderMode(): void {
    mobileReorderMode = !mobileReorderMode;
    mobileReorderTag = mobileReorderMode ? mobileTagFilter : null;

    const btn = document.getElementById('mobileTagReorderBtn');
    if (btn) {
        btn.classList.toggle('active', mobileReorderMode);
        btn.textContent = mobileReorderMode ? '✓' : '≡';
    }

    renderSidebarList();
}

function exitMobileReorderMode(): void {
    mobileReorderMode = false;
    mobileReorderTag = null;
    const btn = document.getElementById('mobileTagReorderBtn');
    if (btn) {
        btn.classList.remove('active');
        btn.textContent = '≡';
    }
}

function swapReorderTasks(tag: string, tasks: Task[], fromIdx: number, toIdx: number): void {
    const temp = tasks[fromIdx];
    tasks[fromIdx] = tasks[toIdx];
    tasks[toIdx] = temp;
    const orderedIds = tasks.map(t => t.id);
    saveTagGroupReorder(tag, orderedIds);
    renderSidebarList();
}

function openMobileColorSheet(): void {
    const sheet = document.getElementById('mobileColorSheet');
    const backdrop = document.getElementById('mobileColorSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');
    renderMobileColorSheetList();
}

function closeMobileColorSheet(): void {
    const sheet = document.getElementById('mobileColorSheet');
    const backdrop = document.getElementById('mobileColorSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

function renderMobileColorSheetList(): void {
    const listContainer = document.getElementById('mobileColorSheetList');
    if (!listContainer) return;
    listContainer.innerHTML = '';

    const engine = getSearchEngine();
    const usedColors = engine.getUsedColors();
    const sorted = [...usedColors.entries()].sort((a, b) => b[1] - a[1]);

    for (const [color, count] of sorted) {
        const wrapper = document.createElement('div');
        wrapper.style.textAlign = 'center';

        const swatch = document.createElement('div');
        swatch.className = 'mobile-color-sheet-swatch' + (mobileColorFilter.has(color) ? ' selected' : '');
        swatch.style.backgroundColor = color;
        swatch.addEventListener('click', () => {
            if (mobileColorFilter.has(color)) {
                mobileColorFilter.delete(color);
            } else {
                mobileColorFilter.add(color);
            }
            updateMobileColorFilterBanner();
            renderSidebarList();
            renderMobileColorSheetList();
        });

        const countLabel = document.createElement('div');
        countLabel.className = 'mobile-color-sheet-swatch-count';
        countLabel.textContent = String(count);

        wrapper.appendChild(swatch);
        wrapper.appendChild(countLabel);
        listContainer.appendChild(wrapper);
    }
}

function updateMobileColorFilterBanner(): void {
    const banner = document.getElementById('mobileColorFilterBanner');
    const label = document.getElementById('mobileColorFilterLabel');
    const btn = document.getElementById('mobileColorFilterBtn');
    if (!banner || !label) return;

    if (mobileColorFilter.size > 0) {
        banner.style.display = 'flex';
        label.textContent = `🎨 ${mobileColorFilter.size}개 색상 선택됨`;
        btn?.classList.add('active');
    } else {
        banner.style.display = 'none';
        btn?.classList.remove('active');
    }
}

function updateMobileTagSortBtn(): void {
    const btn = document.getElementById('mobileTagSortToggleBtn');
    if (!btn) return;
    if (state.tagSortMode === 'weight') {
        btn.textContent = 'W↓';
        btn.title = '가중치순 (탭: 알파벳순)';
        btn.classList.add('active');
    } else {
        btn.textContent = 'A→Z';
        btn.title = '알파벳순 (탭: 가중치순)';
        btn.classList.remove('active');
    }
}

function openMobileTagSheet(): void {
    const sheet = document.getElementById('mobileTagSheet');
    const backdrop = document.getElementById('mobileTagSheetBackdrop');
    sheet?.classList.add('active');
    backdrop?.classList.add('active');

    // 검색 초기화
    const tagSearchInput = document.getElementById('mobileTagSearchInput') as HTMLInputElement;
    if (tagSearchInput) tagSearchInput.value = '';
    mobileTagSearchQuery = '';

    renderMobileTagSheetList();
}

function closeMobileTagSheet(): void {
    const sheet = document.getElementById('mobileTagSheet');
    const backdrop = document.getElementById('mobileTagSheetBackdrop');
    sheet?.classList.remove('active');
    backdrop?.classList.remove('active');
}

function renderMobileTagSheetList(): void {
    const listContainer = document.getElementById('mobileTagSheetList');
    if (!listContainer) return;
    listContainer.innerHTML = '';

    let tree = buildTagTree(state.tasks);
    let matchPaths: Set<string> | null = null;
    let ancestorPaths: Set<string> | null = null;

    if (mobileTagSearchQuery) {
        const result = filterTagTree(tree, mobileTagSearchQuery);
        tree = result.filteredTree;
        matchPaths = result.matchPaths;
        ancestorPaths = result.ancestorPaths;

        if (result.matchCount === 0) {
            listContainer.innerHTML = '<div style="padding:16px;text-align:center;color:#999;font-size:13px;">일치하는 태그가 없습니다.</div>';
            return;
        }
    }

    // 검색 중이 아닐 때만 "전체 보기" 표시
    if (!mobileTagSearchQuery) {
        const allItem = document.createElement('div');
        allItem.className = `mobile-tag-tree-item${!mobileTagFilter ? ' selected' : ''}`;
        allItem.innerHTML = `
            <span class="mobile-tag-tree-toggle"></span>
            <span class="mobile-tag-tree-icon">📋</span>
            <span class="mobile-tag-tree-label">전체 보기</span>
            <span class="mobile-tag-tree-count">${state.tasks.filter(t => !t.isGroup).length}</span>
        `;
        allItem.addEventListener('click', () => {
            setMobileTagFilter(null);
            closeMobileTagSheet();
        });
        listContainer.appendChild(allItem);
    }

    if (tree.length === 0) return;

    renderMobileTagTreeNodes(listContainer, tree, 0, mobileTagSearchQuery, matchPaths, ancestorPaths);
}

function renderMobileTagTreeNodes(
    container: HTMLElement,
    nodes: TagTreeNode[],
    depth: number,
    searchQuery?: string,
    matchPaths?: Set<string> | null,
    ancestorPaths?: Set<string> | null
): void {
    for (const node of nodes) {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'mobile-tag-tree-node';

        const contentEl = document.createElement('div');
        contentEl.className = 'mobile-tag-tree-item';
        contentEl.style.paddingLeft = (16 + depth * 20) + 'px';

        if (mobileTagFilter === node.fullPath) {
            contentEl.classList.add('selected');
        }

        // 검색 매칭/조상 상태
        if (matchPaths && matchPaths.has(node.fullPath)) {
            contentEl.classList.add('search-match');
        } else if (ancestorPaths && ancestorPaths.has(node.fullPath)) {
            contentEl.classList.add('search-ancestor');
        }

        const isCollapsed = searchQuery ? false : (mobileTagTreeCollapsed[node.fullPath] ?? false);

        const toggleEl = document.createElement('span');
        toggleEl.className = 'mobile-tag-tree-toggle';
        if (node.children.length > 0) {
            toggleEl.textContent = isCollapsed ? '▶' : '▼';
            toggleEl.addEventListener('click', (e) => {
                e.stopPropagation();
                mobileTagTreeCollapsed[node.fullPath] = !isCollapsed;
                renderMobileTagSheetList();
            });
        }
        contentEl.appendChild(toggleEl);

        const iconEl = document.createElement('span');
        iconEl.className = 'mobile-tag-tree-icon';
        iconEl.textContent = node.children.length > 0 ? '📁' : '🏷️';
        contentEl.appendChild(iconEl);

        const labelEl = document.createElement('span');
        labelEl.className = 'mobile-tag-tree-label';
        if (searchQuery && matchPaths?.has(node.fullPath)) {
            const q = searchQuery.toLowerCase();
            const lower = node.name.toLowerCase();
            const idx = lower.indexOf(q);
            if (idx >= 0) {
                labelEl.innerHTML = escapeHtmlMobile(node.name.slice(0, idx))
                    + '<span class="tag-search-highlight">' + escapeHtmlMobile(node.name.slice(idx, idx + searchQuery.length)) + '</span>'
                    + escapeHtmlMobile(node.name.slice(idx + searchQuery.length));
            } else {
                labelEl.innerHTML = '<span class="tag-search-highlight">' + escapeHtmlMobile(node.name) + '</span>';
            }
        } else {
            labelEl.textContent = node.name;
        }
        contentEl.appendChild(labelEl);

        const countEl = document.createElement('span');
        countEl.className = 'mobile-tag-tree-count';
        countEl.textContent = String(node.taskCount);
        contentEl.appendChild(countEl);

        // 가중치 배지
        const weightVal = state.tagWeights[node.fullPath] ?? 1;
        const weightEl = document.createElement('span');
        weightEl.className = 'mobile-tag-tree-weight';
        weightEl.textContent = `W${weightVal}`;
        if (weightVal > 1) weightEl.classList.add('mobile-tag-tree-weight-high');
        weightEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.isEditLocked) return;
            const input = document.createElement('input');
            input.type = 'number';
            input.inputMode = 'numeric';
            input.min = '0';
            input.max = '100';
            input.value = String(weightVal);
            input.className = 'mobile-tag-weight-input';
            weightEl.replaceWith(input);
            input.focus();
            input.select();
            const commit = () => {
                const nw = Math.max(0, Math.min(100, parseInt(input.value) || 1));
                state.tagWeights[node.fullPath] = nw;
                saveTagWeightsDebounced();
                recomputeGlobalPriorities();
                renderMobileTagSheetList();
            };
            input.addEventListener('blur', commit);
            input.addEventListener('keydown', (ke) => {
                if (ke.key === 'Enter') { ke.preventDefault(); input.blur(); }
                if (ke.key === 'Escape') { ke.preventDefault(); renderMobileTagSheetList(); }
            });
        });
        contentEl.appendChild(weightEl);

        // Long-press → 해당 태그 작업 일괄 선택
        let treeLPFired = false;
        let treeLPTimer: ReturnType<typeof setTimeout> | null = null;

        contentEl.addEventListener('click', () => {
            if (treeLPFired) { treeLPFired = false; return; }
            setMobileTagFilter(node.fullPath);
            closeMobileTagSheet();
        });
        contentEl.addEventListener('touchstart', () => {
            treeLPFired = false;
            treeLPTimer = setTimeout(() => {
                treeLPTimer = null;
                treeLPFired = true;
                closeMobileTagSheet();
                selectTasksByTagMobile(node.fullPath);
            }, 500);
        }, { passive: true });
        contentEl.addEventListener('touchend', () => {
            if (treeLPTimer) { clearTimeout(treeLPTimer); treeLPTimer = null; }
        });
        contentEl.addEventListener('touchmove', () => {
            if (treeLPTimer) { clearTimeout(treeLPTimer); treeLPTimer = null; }
        });

        nodeEl.appendChild(contentEl);

        if (node.children.length > 0 && !isCollapsed) {
            const childrenEl = document.createElement('div');
            childrenEl.className = 'mobile-tag-tree-children';
            renderMobileTagTreeNodes(childrenEl, node.children, depth + 1, searchQuery, matchPaths, ancestorPaths);
            nodeEl.appendChild(childrenEl);
        }

        container.appendChild(nodeEl);
    }
}

function setMobileTagFilter(tag: string | null): void {
    if (mobileReorderMode) exitMobileReorderMode();
    mobileTagFilter = tag;

    const banner = document.getElementById('mobileTagFilterBanner');
    const label = document.getElementById('mobileTagFilterLabel');
    if (banner && label) {
        if (tag) {
            label.textContent = `🏷️ ${getTagLeafName(tag)}`;
            label.title = tag;
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }

    const reorderBtn = document.getElementById('mobileTagReorderBtn');
    if (reorderBtn) reorderBtn.style.display = tag ? '' : 'none';

    const btn = document.getElementById('mobileTagFilterBtn');
    if (btn) {
        btn.classList.toggle('active', !!tag);
    }

    renderSidebarList();
}

/* ==========================================================================
   외부 호출용 API
   ========================================================================== */

export function refreshMobileEditor(): void {
    if (!isMobileMode) return;
    renderSidebarList();
    if (currentEditingTaskId) {
        const taskStillExists = state.tasks.find(t => t.id === currentEditingTaskId);
        if (taskStillExists) {
            loadTaskInEditor(currentEditingTaskId);
        } else {
            currentEditingTaskId = null;
            showEmptyState();
        }
    } else if (state.tasks.length > 0) {
        // 데이터 로드 후 자동으로 첫 번째 작업 선택
        const ordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
        if (ordered.length > 0) {
            loadTaskInEditor(ordered[0].id);
        }
    }
}

export function getCurrentEditingTaskId(): string | null {
    return currentEditingTaskId;
}
