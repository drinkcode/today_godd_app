/**
 * 일괄 작업 모듈 (Batch Actions)
 *
 * 다중 선택된 작업에 대한 태그 추가/제거, 색상 변경, 삭제 기능을 제공합니다.
 * Floating Toolbar + Popover UI를 관리합니다.
 */

import type { Task } from './types';
import { state } from './config';
import { markDirtyTask, saveBulk } from './data';
import { renderGantt } from './render';
import { getSelectedTaskIds, clearSelection, deleteSelectedTasks } from './tasks';
import { getAllProjectTags } from './tagInput';
import { isVirtualTagGroup } from './tagSidebar';
import { canEditTask } from './permissions';

import { colorManager } from './colorManager';
import { isMobile, exitMobileSelectMode, renderSidebarList } from './mobileEditor';

// ============================================================================
// Module State
// ============================================================================

let toolbarEl: HTMLElement | null = null;
let popoverEl: HTMLElement | null = null;
let colorPopoverEl: HTMLElement | null = null;
let backdropEl: HTMLElement | null = null;
let popoverMode: 'add' | 'remove' = 'add';
let isPopoverOpen = false;
let isColorPopoverOpen = false;
const checkedTags = new Set<string>();
let toastTimer: ReturnType<typeof setTimeout> | null = null;

const PRESET_COLORS = [
    '#5cb85c', '#4a90d9', '#f0ad4e', '#d9534f', '#5bc0de', '#9b59b6',
    '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#1abc9c', '#e67e22',
    '#8e44ad', '#2c3e50', '#16a085', '#c0392b', '#7f8c8d', '#34495e',
];

// ============================================================================
// Toolbar
// ============================================================================

/**
 * Toolbar DOM을 생성하고 body에 추가합니다.
 */
export function initBatchActionToolbar(): void {
    if (toolbarEl) return;

    toolbarEl = document.createElement('div');
    toolbarEl.id = 'batchActionToolbar';
    toolbarEl.className = 'batch-action-toolbar';
    toolbarEl.setAttribute('role', 'toolbar');
    toolbarEl.setAttribute('aria-label', '일괄 작업 도구모음');

    toolbarEl.innerHTML = `
        <span class="batch-action-count" aria-live="polite">
            <strong id="batchSelectedCount">0</strong>개 선택됨
        </span>
        <div class="batch-action-divider"></div>
        <button id="batchTagAddBtn" class="batch-action-btn" title="태그 추가 (T)">
            <span class="batch-action-icon">🏷️</span>
            <span class="batch-action-label">태그 추가</span>
        </button>
        <button id="batchTagRemoveBtn" class="batch-action-btn batch-action-btn--danger" title="태그 제거">
            <span class="batch-action-icon">✕</span>
            <span class="batch-action-label">태그 제거</span>
        </button>
        <div class="batch-action-divider"></div>
        <button id="batchColorBtn" class="batch-action-btn" title="색상 변경">
            <span class="batch-action-icon">🎨</span>
            <span class="batch-action-label">색상</span>
        </button>
        <button id="batchDeleteBtn" class="batch-action-btn batch-action-btn--danger" title="삭제 (Delete)">
            <span class="batch-action-icon">🗑️</span>
            <span class="batch-action-label">삭제</span>
        </button>
        <div class="batch-action-divider"></div>
        <button id="batchClearSelectionBtn" class="batch-action-btn batch-action-btn--ghost" title="선택 해제 (Esc)">
            ✕
        </button>
    `;

    document.body.appendChild(toolbarEl);

    // 공통 권한 체크
    const checkBatchPermission = (): boolean => {
        const ids = getRealSelectedIds();
        const blocked = ids.filter(id => {
            const t = state.tasks.find(task => task.id === id);
            return t && !canEditTask(t);
        });
        if (blocked.length > 0) {
            alert('🔒 선택한 태스크 중 편집할 수 없는 항목이 있습니다');
            return false;
        }
        return true;
    };

    // 버튼 이벤트 바인딩
    toolbarEl.querySelector('#batchTagAddBtn')!.addEventListener('click', () => {
        if (!checkBatchPermission()) return;
        openBatchTagPopover('add');
    });
    toolbarEl.querySelector('#batchTagRemoveBtn')!.addEventListener('click', () => {
        if (!checkBatchPermission()) return;
        openBatchTagPopover('remove');
    });
    toolbarEl.querySelector('#batchColorBtn')!.addEventListener('click', () => {
        if (!checkBatchPermission()) return;
        openBatchColorPopover();
    });
    toolbarEl.querySelector('#batchDeleteBtn')!.addEventListener('click', async () => {
        if (!checkBatchPermission()) return;
        const count = getRealSelectedIds().length;
        if (count === 0) return;
        // deleteSelectedTasks()에 자체 confirm이 있으므로 바로 호출
        await deleteSelectedTasks();
        // 모바일 선택 모드 종료
        if (isMobile()) exitMobileSelectMode();
    });
    toolbarEl.querySelector('#batchClearSelectionBtn')!.addEventListener('click', () => {
        if (isMobile()) {
            exitMobileSelectMode();
        } else {
            clearSelection();
        }
    });
}

/**
 * 선택 수에 따라 Toolbar 표시/숨김을 업데이트합니다.
 */
export function updateBatchToolbarVisibility(): void {
    if (!toolbarEl) return;

    const count = state.selectedTaskIds.size;
    const countEl = toolbarEl.querySelector('#batchSelectedCount');
    if (countEl) countEl.textContent = String(count);

    // 편집 불가 태스크 포함 시 액션 버튼 비활성화
    const ids = getRealSelectedIds();
    const hasUneditable = ids.some(id => {
        const t = state.tasks.find(task => task.id === id);
        return t && !canEditTask(t);
    });
    const actionBtns = toolbarEl.querySelectorAll('#batchTagAddBtn, #batchTagRemoveBtn, #batchColorBtn, #batchDeleteBtn');
    actionBtns.forEach(btn => {
        (btn as HTMLButtonElement).disabled = hasUneditable;
    });

    if (count >= 2) {
        toolbarEl.classList.add('visible');
    } else {
        toolbarEl.classList.remove('visible');
        closeAllPopovers();
    }
}

// ============================================================================
// Tag Popover
// ============================================================================

/**
 * 태그 Popover를 엽니다.
 */
export function openBatchTagPopover(mode: 'add' | 'remove'): void {
    closeAllPopovers();
    popoverMode = mode;
    checkedTags.clear();

    if (!popoverEl) {
        popoverEl = document.createElement('div');
        popoverEl.className = 'batch-tag-popover';
        document.body.appendChild(popoverEl);
    }

    const selectedIds = getRealSelectedIds();
    const selectedCount = selectedIds.length;
    const tagCounts = computeTagCounts(selectedIds);

    const isAdd = mode === 'add';
    const title = isAdd
        ? `🏷️ 태그 추가 (${selectedCount}개 작업)`
        : `✕ 태그 제거 (${selectedCount}개 작업)`;

    // 표시할 태그 결정
    let displayTags: string[];
    if (isAdd) {
        displayTags = getAllProjectTags();
    } else {
        // 제거 모드: 선택된 작업들이 가진 태그만
        displayTags = Array.from(tagCounts.keys()).sort();
    }

    popoverEl.innerHTML = `
        <div class="batch-popover-header">
            <span class="batch-popover-title">${title}</span>
            <button class="batch-popover-close" title="닫기">✕</button>
        </div>
        <div class="batch-popover-search">
            <input type="text" placeholder="태그 검색..." id="batchTagSearchInput" />
        </div>
        <div class="batch-tag-list" id="batchTagList"></div>
        <div class="batch-popover-footer">
            <button class="batch-popover-apply ${isAdd ? '' : 'batch-popover-apply--danger'}" id="batchTagApplyBtn" disabled>
                ${isAdd ? '적용' : '제거'}
            </button>
        </div>
    `;

    // 태그 리스트 렌더링
    renderTagList(displayTags, tagCounts, selectedCount);

    // 포지셔닝
    positionPopover(popoverEl, isAdd ? '#batchTagAddBtn' : '#batchTagRemoveBtn');

    // 백드롭 추가
    showBackdrop(() => closeAllPopovers());

    // 표시
    popoverEl.classList.add('active');
    isPopoverOpen = true;

    // 트리거 버튼 active 상태
    const triggerBtn = toolbarEl?.querySelector(isAdd ? '#batchTagAddBtn' : '#batchTagRemoveBtn');
    triggerBtn?.classList.add('active');

    // 이벤트 바인딩
    const searchInput = popoverEl.querySelector('#batchTagSearchInput') as HTMLInputElement;
    const applyBtn = popoverEl.querySelector('#batchTagApplyBtn') as HTMLButtonElement;
    const closeBtn = popoverEl.querySelector('.batch-popover-close') as HTMLButtonElement;

    searchInput.focus();

    searchInput.addEventListener('input', () => {
        const filter = searchInput.value.trim().toLowerCase();
        const filtered = filter
            ? displayTags.filter(tag => tag.toLowerCase().includes(filter))
            : displayTags;
        renderTagList(filtered, tagCounts, selectedCount);

        // 새 태그 생성 옵션 (추가 모드, 필터 있음, 완전 매치 없음)
        const listEl = popoverEl!.querySelector('#batchTagList')!;
        const existingCreate = listEl.querySelector('.batch-tag-create');
        if (existingCreate) existingCreate.remove();

        if (isAdd && filter && !displayTags.some(t => t.toLowerCase() === filter)) {
            const createEl = document.createElement('div');
            createEl.className = 'batch-tag-create';
            createEl.innerHTML = `+ 새 태그: "<strong>${escapeHtml(searchInput.value.trim())}</strong>" 만들기`;
            createEl.addEventListener('click', () => {
                const newTag = searchInput.value.trim();
                if (newTag) {
                    checkedTags.add(newTag);
                    searchInput.value = '';
                    // 전체 태그에 추가하고 다시 렌더링
                    if (!displayTags.includes(newTag)) {
                        displayTags.push(newTag);
                        displayTags.sort();
                    }
                    renderTagList(displayTags, tagCounts, selectedCount);
                    updateApplyButton();
                }
            });
            listEl.appendChild(createEl);
        }
    });

    applyBtn.addEventListener('click', () => {
        if (isAdd) {
            applyBatchTagAdd(selectedIds);
        } else {
            applyBatchTagRemove(selectedIds);
        }
    });

    closeBtn.addEventListener('click', () => closeAllPopovers());
}

/**
 * 태그 리스트를 렌더링합니다.
 */
function renderTagList(tags: string[], tagCounts: Map<string, number>, totalSelected: number): void {
    const listEl = popoverEl?.querySelector('#batchTagList');
    if (!listEl) return;

    if (tags.length === 0) {
        listEl.innerHTML = `<div class="batch-tag-empty">
            ${popoverMode === 'add' ? '아직 태그가 없습니다. 새 태그를 입력하세요.' : '선택된 작업에 태그가 없습니다.'}
        </div>`;
        return;
    }

    listEl.innerHTML = '';
    tags.forEach(tag => {
        const count = tagCounts.get(tag) || 0;
        const item = document.createElement('label');
        item.className = 'batch-tag-item';
        item.dataset.tag = tag;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = checkedTags.has(tag);

        // 추가 모드에서 일부만 보유 시 indeterminate
        if (popoverMode === 'add' && count > 0 && count < totalSelected) {
            checkbox.indeterminate = true;
        }

        const labelSpan = document.createElement('span');
        labelSpan.className = 'batch-tag-item-label';
        labelSpan.textContent = tag;

        const countSpan = document.createElement('span');
        countSpan.className = 'batch-tag-item-count';
        countSpan.textContent = `(${count}/${totalSelected})`;

        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                checkedTags.add(tag);
            } else {
                checkedTags.delete(tag);
            }
            checkbox.indeterminate = false;
            updateApplyButton();
        });

        item.appendChild(checkbox);
        item.appendChild(labelSpan);
        item.appendChild(countSpan);
        listEl.appendChild(item);
    });
}

/**
 * 적용 버튼 상태를 업데이트합니다.
 */
function updateApplyButton(): void {
    const applyBtn = popoverEl?.querySelector('#batchTagApplyBtn') as HTMLButtonElement | null;
    if (!applyBtn) return;

    const count = checkedTags.size;
    applyBtn.disabled = count === 0;

    if (popoverMode === 'add') {
        applyBtn.textContent = count > 0 ? `적용 (${count}개 태그)` : '적용';
    } else {
        applyBtn.textContent = count > 0 ? `제거 (${count}개 태그)` : '제거';
    }
}

/**
 * 일괄 태그 추가를 적용합니다.
 */
function applyBatchTagAdd(selectedIds: string[]): void {
    if (checkedTags.size === 0) return;

    const tagsToAdd = Array.from(checkedTags);
    let modifiedCount = 0;

    for (const id of selectedIds) {
        const task = state.tasks.find(t => t.id === id);
        if (!task) continue;

        const existing = new Set(task.tags || []);
        let changed = false;
        for (const tag of tagsToAdd) {
            if (!existing.has(tag)) {
                existing.add(tag);
                changed = true;
            }
        }
        if (changed) {
            task.tags = Array.from(existing);
            modifiedCount++;
        }
    }

    if (modifiedCount > 0) {
        persistBatchChanges(selectedIds);
        showBatchToast(`${modifiedCount}개 작업에 태그 ${tagsToAdd.length}개 추가됨`, 'success');
    }

    closeAllPopovers();
}

/**
 * 일괄 태그 제거를 적용합니다.
 */
function applyBatchTagRemove(selectedIds: string[]): void {
    if (checkedTags.size === 0) return;

    const tagsToRemove = Array.from(checkedTags);
    let modifiedCount = 0;

    for (const id of selectedIds) {
        const task = state.tasks.find(t => t.id === id);
        if (!task || !task.tags) continue;

        const before = task.tags.length;
        task.tags = task.tags.filter(t => !tagsToRemove.includes(t));
        if (task.tags.length !== before) {
            modifiedCount++;
        }
    }

    if (modifiedCount > 0) {
        persistBatchChanges(selectedIds);
        showBatchToast(`${modifiedCount}개 작업에서 태그 ${tagsToRemove.length}개 제거됨`, 'success');
    }

    closeAllPopovers();
}

// ============================================================================
// Color Popover
// ============================================================================

/**
 * 색상 Popover를 엽니다.
 */
function openBatchColorPopover(): void {
    closeAllPopovers();

    if (!colorPopoverEl) {
        colorPopoverEl = document.createElement('div');
        colorPopoverEl.className = 'batch-color-popover';
        document.body.appendChild(colorPopoverEl);
    }

    // 최근 사용 색상
    const recentColors = colorManager.getRecentColors();

    let recentHtml = '';
    if (recentColors.length > 0) {
        recentHtml = `
            <div class="batch-popover-header">
                <span class="batch-popover-title">최근 사용</span>
            </div>
            <div class="batch-color-grid">
                ${recentColors.slice(0, 12).map(c =>
                    `<button class="batch-color-swatch" data-color="${c}" style="background-color: ${c}" title="${c}"></button>`
                ).join('')}
            </div>
        `;
    }

    colorPopoverEl.innerHTML = `
        <div class="batch-popover-header">
            <span class="batch-popover-title">🎨 색상 변경</span>
            <button class="batch-popover-close" title="닫기">✕</button>
        </div>
        <div class="batch-color-grid">
            ${PRESET_COLORS.map(c =>
                `<button class="batch-color-swatch" data-color="${c}" style="background-color: ${c}" title="${c}"></button>`
            ).join('')}
        </div>
        ${recentHtml}
        <div class="batch-color-custom">
            <label>커스텀:</label>
            <input type="color" id="batchCustomColor" value="#5cb85c" />
        </div>
    `;

    positionPopover(colorPopoverEl, '#batchColorBtn');
    showBackdrop(() => closeAllPopovers());
    colorPopoverEl.classList.add('active');
    isColorPopoverOpen = true;
    toolbarEl?.querySelector('#batchColorBtn')?.classList.add('active');

    // 프리셋 클릭
    colorPopoverEl.querySelectorAll('.batch-color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            const color = (swatch as HTMLElement).dataset.color!;
            applyBatchColorChange(color);
        });
    });

    // 커스텀 색상
    const customInput = colorPopoverEl.querySelector('#batchCustomColor') as HTMLInputElement;
    customInput.addEventListener('change', () => {
        applyBatchColorChange(customInput.value);
    });

    // 닫기 버튼
    colorPopoverEl.querySelector('.batch-popover-close')!.addEventListener('click', () => closeAllPopovers());
}

/**
 * 일괄 색상 변경을 적용합니다.
 */
function applyBatchColorChange(color: string): void {
    const selectedIds = getRealSelectedIds();
    let modifiedCount = 0;

    for (const id of selectedIds) {
        const task = state.tasks.find(t => t.id === id);
        if (!task) continue;
        if (task.color !== color) {
            task.color = color;
            modifiedCount++;
        }
    }

    if (modifiedCount > 0) {
        colorManager.addColor(color);
        persistBatchChanges(selectedIds);
        showBatchToast(`${modifiedCount}개 작업 색상 변경됨`, 'success');
    }

    closeAllPopovers();
}

// ============================================================================
// Shared Utilities
// ============================================================================

/**
 * 가상 태그 그룹을 제외한 실제 선택된 작업 ID를 반환합니다.
 */
function getRealSelectedIds(): string[] {
    return getSelectedTaskIds().filter(id => !isVirtualTagGroup(id));
}

/**
 * 선택된 작업들의 태그별 보유 수를 계산합니다.
 */
function computeTagCounts(selectedIds: string[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const id of selectedIds) {
        const task = state.tasks.find(t => t.id === id);
        if (!task?.tags) continue;
        for (const tag of task.tags) {
            counts.set(tag, (counts.get(tag) || 0) + 1);
        }
    }
    return counts;
}

/**
 * 일괄 변경을 서버에 저장합니다.
 */
function persistBatchChanges(taskIds: string[]): void {
    if (taskIds.length <= 10) {
        taskIds.forEach(id => markDirtyTask(id));
    } else {
        saveBulk();
    }
    renderGantt();

    // 모바일: 사이드바 리렌더링 + 선택 모드 종료
    if (isMobile()) {
        exitMobileSelectMode();
        renderSidebarList();
    }
}

/**
 * Popover를 트리거 버튼 위에 위치시킵니다.
 */
function positionPopover(el: HTMLElement, triggerSelector: string): void {
    const trigger = toolbarEl?.querySelector(triggerSelector) as HTMLElement | null;
    if (!trigger) return;

    const triggerRect = trigger.getBoundingClientRect();
    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
        // 모바일: bottom sheet
        el.style.removeProperty('left');
        el.style.removeProperty('bottom');
    } else {
        // 데스크톱: 트리거 버튼 위에 위치
        const elWidth = el === colorPopoverEl ? 280 : 320;
        let left = triggerRect.left + triggerRect.width / 2 - elWidth / 2;

        // 화면 밖으로 나가지 않도록 조정
        if (left < 8) left = 8;
        if (left + elWidth > window.innerWidth - 8) left = window.innerWidth - elWidth - 8;

        const bottom = window.innerHeight - triggerRect.top + 8;

        el.style.left = `${left}px`;
        el.style.bottom = `${bottom}px`;
    }
}

/**
 * 백드롭을 표시합니다.
 */
function showBackdrop(onClose: () => void): void {
    if (backdropEl) backdropEl.remove();
    backdropEl = document.createElement('div');
    backdropEl.className = 'batch-popover-backdrop';
    backdropEl.addEventListener('click', onClose);
    document.body.appendChild(backdropEl);
}

/**
 * 모든 Popover를 닫습니다.
 */
export function closeAllPopovers(): void {
    if (popoverEl) {
        popoverEl.classList.remove('active');
        isPopoverOpen = false;
    }
    if (colorPopoverEl) {
        colorPopoverEl.classList.remove('active');
        isColorPopoverOpen = false;
    }
    if (backdropEl) {
        backdropEl.remove();
        backdropEl = null;
    }
    checkedTags.clear();

    // 트리거 버튼 active 해제
    toolbarEl?.querySelectorAll('.batch-action-btn.active').forEach(btn => {
        btn.classList.remove('active');
    });
}

/**
 * Popover가 열려있는지 확인합니다.
 */
export function isBatchPopoverOpen(): boolean {
    return isPopoverOpen || isColorPopoverOpen;
}

/**
 * Toast 알림을 표시합니다.
 */
function showBatchToast(message: string, type: 'success' | 'error'): void {
    // 기존 toast 제거
    const existing = document.querySelector('.batch-toast');
    if (existing) existing.remove();
    if (toastTimer) clearTimeout(toastTimer);

    const toast = document.createElement('div');
    toast.className = `batch-toast batch-toast--${type}`;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    document.body.appendChild(toast);

    // 표시 애니메이션
    requestAnimationFrame(() => {
        toast.classList.add('visible');
    });

    // 3초 후 자동 닫기
    toastTimer = setTimeout(() => {
        toast.classList.remove('visible');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * HTML escape 유틸리티
 */
function escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
