/**
 * 모바일 Obsidian 스타일 에디터 모듈
 *
 * 모바일에서 모달 대신 인라인 편집 화면을 제공합니다.
 * 왼쪽 사이드바 드로어로 작업/그룹 목록을 탐색하고,
 * 메인 영역에서 노트처럼 편집합니다.
 */

import type { Task } from './types';
import { state } from './config';
import { MOBILE_BREAKPOINT } from './constants';
import { markDirtyTask } from './data';
import { addTask, deleteSelectedTasks } from './tasks';
import { reorderTasksForHierarchy, isTaskEffectivelyVisible, getTaskDepth, convertYouTubeLinks } from './utils';
import { initImageUpload } from './imageUpload';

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

    setupSidebarToggle();
    setupSidebarActions();
    setupInlineEditorEvents();
    setupMobileTopBarActions();
    setupMobileActionSheet();
    setupMarkdownToggle();
    renderSidebarList();

    // 프로젝트 이름 동기화
    syncProjectName();

    // 잠금 아이콘 초기 상태 반영
    updateMobileLockIcon();

    // 작업이 있으면 첫 번째 작업 자동 로드
    if (state.tasks.length > 0) {
        const ordered = reorderTasksForHierarchy(state.tasks);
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
    const orderedTasks = reorderTasksForHierarchy(state.tasks);
    const tasksMap = new Map(state.tasks.map(t => [t.id, t]));

    orderedTasks.forEach(task => {
        if (!isTaskEffectivelyVisible(task.id, tasksMap)) return;

        const depth = getTaskDepth(task.id, tasksMap);
        const item = document.createElement('div');
        item.className = `mobile-sidebar-item${task.isGroup ? ' is-group' : ''}${task.id === currentEditingTaskId ? ' selected' : ''}`;
        item.dataset.taskId = task.id;
        item.style.paddingLeft = (12 + depth * 16) + 'px';

        // 그룹 토글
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

        // 색상 점
        const dot = document.createElement('span');
        dot.className = 'item-color-dot';
        dot.style.backgroundColor = task.color || '#ccc';
        item.appendChild(dot);

        // 이름
        const name = document.createElement('span');
        name.className = 'item-name';
        name.textContent = task.name;
        item.appendChild(name);

        // 클릭 시 편집 화면 로드
        item.addEventListener('click', () => {
            handleSidebarItemClick(task.id);
        });

        listContainer.appendChild(item);
    });
}

function handleSidebarItemClick(taskId: string): void {
    // 현재 작업 자동 저장 후 전환
    autoSaveCurrentTask();

    loadTaskInEditor(taskId);
    closeSidebar();
}

/* ==========================================================================
   인라인 에디터
   ========================================================================== */

export function loadTaskInEditor(taskId: string): void {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    currentEditingTaskId = taskId;

    // 선택 상태 업데이트
    state.selectedTaskIds.clear();
    state.selectedTaskIds.add(taskId);
    state.lastSelectedTaskId = taskId;

    // 빈 상태 숨기고 폼 표시
    const emptyState = document.getElementById('mobileEditEmpty');
    const editForm = document.getElementById('mobileEditForm');
    if (emptyState) emptyState.style.display = 'none';
    if (editForm) editForm.style.display = 'block';

    // 폼 필드 채우기
    const taskIdInput = document.getElementById('mobileEditTaskId') as HTMLInputElement;
    const nameInput = document.getElementById('mobileEditTaskName') as HTMLInputElement;
    const startInput = document.getElementById('mobileEditTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('mobileEditTaskEnd') as HTMLInputElement;
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
    const colorInput = document.getElementById('mobileEditTaskColor') as HTMLInputElement;
    const colorPreview = document.getElementById('mobileEditColorPreview') as HTMLElement;
    const pinTodayCheckbox = document.getElementById('mobileEditPinToToday') as HTMLInputElement;
    const pinTopCheckbox = document.getElementById('mobileEditPinToTop') as HTMLInputElement;
    const datesRow = document.getElementById('mobileEditDatesRow') as HTMLElement;

    if (taskIdInput) taskIdInput.value = task.id;
    if (nameInput) nameInput.value = task.name;
    if (descTextarea) descTextarea.value = task.description || '';
    if (colorInput) colorInput.value = task.color || '#4CAF50';
    if (colorPreview) colorPreview.style.backgroundColor = colorInput?.value || '';
    if (pinTodayCheckbox) pinTodayCheckbox.checked = task.pinToToday || false;
    if (pinTopCheckbox) pinTopCheckbox.checked = task.pinToTop || false;

    // 그룹이면 날짜 필드 숨김
    if (datesRow) {
        datesRow.style.display = task.isGroup ? 'none' : 'flex';
    }
    if (!task.isGroup) {
        if (startInput) startInput.value = task.start || '';
        if (endInput) endInput.value = task.end || '';
    }

    // 잠금 상태에 따른 입력 비활성화
    const isLocked = state.isEditLocked;
    [nameInput, startInput, endInput, descTextarea, colorInput, pinTodayCheckbox, pinTopCheckbox].forEach(el => {
        if (el) el.disabled = isLocked;
    });

    // 마크다운 미리보기 초기화 (편집 모드로)
    resetMarkdownPreview();

    // 사이드바 선택 상태 업데이트
    updateSidebarSelection();

    // 이미지 업로드 초기화 (한 번만)
    if (!isImageUploadInit) {
        const imgBtn = document.getElementById('mobileImageUploadBtn') as HTMLButtonElement;
        const imgInput = document.getElementById('mobileImageFileInput') as HTMLInputElement;
        const descArea = document.querySelector('.mobile-edit-description-area') as HTMLElement;

        if (imgBtn && imgInput && descArea && descTextarea) {
            initImageUpload(descTextarea, imgBtn, imgInput, descArea);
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
    const fieldsToWatch = [
        'mobileEditTaskName', 'mobileEditTaskStart', 'mobileEditTaskEnd',
        'mobileEditTaskDescription', 'mobileEditTaskColor',
        'mobileEditPinToToday', 'mobileEditPinToTop'
    ];

    fieldsToWatch.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        const eventType = (el instanceof HTMLInputElement &&
            (el.type === 'checkbox' || el.type === 'color')) ? 'change' : 'input';

        el.addEventListener(eventType, () => {
            scheduleAutoSave();
        });
    });

    // 색상 미리보기 업데이트
    const colorInput = document.getElementById('mobileEditTaskColor') as HTMLInputElement;
    const colorPreview = document.getElementById('mobileEditColorPreview') as HTMLElement;
    colorInput?.addEventListener('input', () => {
        if (colorPreview) colorPreview.style.backgroundColor = colorInput.value;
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
    const startInput = document.getElementById('mobileEditTaskStart') as HTMLInputElement;
    const endInput = document.getElementById('mobileEditTaskEnd') as HTMLInputElement;
    const descTextarea = document.getElementById('mobileEditTaskDescription') as HTMLTextAreaElement;
    const colorInput = document.getElementById('mobileEditTaskColor') as HTMLInputElement;
    const pinTodayCheckbox = document.getElementById('mobileEditPinToToday') as HTMLInputElement;
    const pinTopCheckbox = document.getElementById('mobileEditPinToTop') as HTMLInputElement;

    const newName = nameInput?.value?.trim();
    if (!newName) return; // 빈 이름은 저장하지 않음

    // 작업 객체 업데이트
    task.name = newName;
    task.description = descTextarea?.value || '';
    task.color = colorInput?.value || task.color;
    task.pinToToday = pinTodayCheckbox?.checked || false;
    task.pinToTop = pinTopCheckbox?.checked || false;

    if (!task.isGroup) {
        const newStart = startInput?.value;
        const newEnd = endInput?.value;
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

        // 사이드바 항목 이름/색상 업데이트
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
            // 마크다운 렌더링
            let content = descTextarea.value || '';
            content = convertYouTubeLinks(content);
            if (typeof marked !== 'undefined') {
                preview.innerHTML = marked.parse(content);
            } else {
                preview.textContent = content;
            }
            descTextarea.style.display = 'none';
            preview.style.display = 'block';
            toggleBtn?.classList.add('active');
        } else if (descTextarea && preview) {
            // 편집 모드로 돌아가기
            descTextarea.style.display = 'block';
            preview.style.display = 'none';
            toggleBtn?.classList.remove('active');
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

/* ==========================================================================
   상단 바 액션
   ========================================================================== */

function setupMobileTopBarActions(): void {
    // 잠금 버튼 - 데스크톱 버튼 클릭을 위임
    // 아이콘/상태 갱신은 auth.ts의 lockEditing/attemptUnlock에서 updateMobileLockIcon 호출로 처리
    const lockBtn = document.getElementById('mobileLockBtn');
    lockBtn?.addEventListener('click', () => {
        const desktopLockBtn = document.getElementById('editLockToggleButton');
        desktopLockBtn?.click();
    });

    // 더보기 버튼 → 액션 시트 열기
    const moreBtn = document.getElementById('mobileMoreBtn');
    moreBtn?.addEventListener('click', openMobileActionSheet);
}

/**
 * 모바일 잠금 아이콘 상태 업데이트
 */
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
            const ordered = reorderTasksForHierarchy(state.tasks);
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
}

function openMobileActionSheet(): void {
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
    // 작업 추가 (FAB)
    document.getElementById('mobileFabAddTask')?.addEventListener('click', async () => {
        if (state.isEditLocked) return;
        const newTaskId = await addTask(null, 'task');
        // addTask 내부에서 renderGantt → refreshMobileEditor가 이미 호출됨
        if (newTaskId) {
            loadTaskInEditor(newTaskId);
        }
    });

    // 그룹 추가 (FAB)
    document.getElementById('mobileFabAddGroup')?.addEventListener('click', async () => {
        if (state.isEditLocked) return;
        const newTaskId = await addTask(null, 'group');
        if (newTaskId) {
            loadTaskInEditor(newTaskId);
        }
    });

    // 프로젝트 전환 버튼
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
    const addTaskBtn = document.getElementById('mobileFabAddTask') as HTMLButtonElement;
    const addGroupBtn = document.getElementById('mobileFabAddGroup') as HTMLButtonElement;

    [addTaskBtn, addGroupBtn].forEach(btn => {
        if (btn) {
            btn.disabled = state.isEditLocked;
            btn.style.opacity = state.isEditLocked ? '0.5' : '1';
        }
    });
}

/* ==========================================================================
   프로젝트 이름 동기화
   ========================================================================== */

function syncProjectName(): void {
    const mobileProjectName = document.getElementById('mobileSidebarProjectName');
    const desktopProjectDisplay = document.getElementById('current-project-display-mobile');

    if (mobileProjectName && desktopProjectDisplay) {
        mobileProjectName.textContent = desktopProjectDisplay.textContent || '프로젝트';

        // MutationObserver로 프로젝트 이름 변경 감지
        const observer = new MutationObserver(() => {
            mobileProjectName.textContent = desktopProjectDisplay.textContent || '프로젝트';
        });
        observer.observe(desktopProjectDisplay, { childList: true, characterData: true, subtree: true });
    }
}

/* ==========================================================================
   외부 호출용 API
   ========================================================================== */

/**
 * 모바일 에디터 전체 갱신 (renderGantt 후 호출)
 */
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
    }
}

export function getCurrentEditingTaskId(): string | null {
    return currentEditingTaskId;
}
