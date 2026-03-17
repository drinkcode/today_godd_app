import type { Task, DefaultValues } from './types';
import { state, DAY_WIDTH, ROW_HEIGHT } from './config';
import { formatDate, addDaysToDate, getTodayDate, isDateInRange, getClosestDateInRange, reorderTasksForHierarchy, isTaskEffectivelyVisible, setBaselinePosition, toggleBaselineMode, updateBaselineAfterGroupToggle, scrollToDate, getBlockToMove, collectDescendantIds } from './utils';
import { loadTasksOrder, generateUniqueId, getDefaultValues, getApiBaseUrl, createTaskOnServer, markDirtyTask, markDirtyReorder } from './data';
import { renderGantt, renderVisibleTasks, taskListPanel, timelineGrid, timelineScrollable } from './render';
import { openEditTaskModal } from './modal';

import { DOUBLE_TAP_DELAY_MS, HEADER_HEIGHT_BASELINE } from './constants';
import { updateBatchToolbarVisibility, closeAllPopovers } from './batchActions';
import { canEditTask, canCreateTask, isEditor } from './permissions';
import { projectManager } from './projectManager';

/* ========================================================================
 * 작업 선택 관련 함수들 (Task Selection Functions)
 * ======================================================================== */

/**
 * 특정 작업을 선택하고 UI에 선택 상태를 표시합니다.
 * @param {string | null} taskId - 선택할 작업의 ID. null이면 선택 해제
 * @param {MouseEvent} event - 마우스 이벤트 (Ctrl, Shift 키 감지용)
 * @description 다중 선택을 지원하며, Ctrl/Shift 키에 따라 동작이 달라집니다:
 *              - 일반 클릭: 기존 선택 해제 후 단일 선택
 *              - Ctrl+클릭: 해당 항목 토글 (선택/해제)
 *              - Shift+클릭: 범위 선택 (마지막 선택 항목부터 현재 항목까지)
 */
export function selectTask(taskId: string | null, event?: MouseEvent): void {
    if (!taskId) {
        clearSelection();
        return;
    }

    const ctrlKey = event?.ctrlKey || event?.metaKey || false;
    const shiftKey = event?.shiftKey || false;

    if (shiftKey && state.lastSelectedTaskId) {
        // Shift + 클릭: 범위 선택
        selectTaskRange(state.lastSelectedTaskId, taskId);
    } else if (ctrlKey) {
        // Ctrl + 클릭: 토글
        if (state.selectedTaskIds.has(taskId)) {
            state.selectedTaskIds.delete(taskId);
            if (state.lastSelectedTaskId === taskId) {
                state.lastSelectedTaskId = state.selectedTaskIds.size > 0 ? Array.from(state.selectedTaskIds)[0] : null;
            }
        } else {
            state.selectedTaskIds.add(taskId);
            state.lastSelectedTaskId = taskId;
        }
    } else {
        // 일반 클릭: 단일 선택
        state.selectedTaskIds.clear();
        state.selectedTaskIds.add(taskId);
        state.lastSelectedTaskId = taskId;
    }

    // UI 업데이트
    updateSelectionUI();

    // 에디터 모드: 선택한 태스크를 에디터에 로드
    if (state.viewMode === 'editor' && state.selectedTaskIds.size === 1) {
        import('./editorMode').then(m => m.loadTaskInEditor(taskId));
    }
}

/**
 * 두 작업 사이의 범위를 선택합니다 (Shift+클릭)
 * @param {string} startTaskId - 시작 작업 ID
 * @param {string} endTaskId - 종료 작업 ID
 */
export function selectTaskRange(startTaskId: string, endTaskId: string): void {
    // 현재 표시된 작업들의 순서 가져오기
    const visibleTasks = getVisibleTasksInOrder();
    const startIndex = visibleTasks.findIndex(t => t.id === startTaskId);
    const endIndex = visibleTasks.findIndex(t => t.id === endTaskId);

    if (startIndex === -1 || endIndex === -1) return;

    // 범위 내의 모든 작업 선택
    const minIndex = Math.min(startIndex, endIndex);
    const maxIndex = Math.max(startIndex, endIndex);

    for (let i = minIndex; i <= maxIndex; i++) {
        state.selectedTaskIds.add(visibleTasks[i].id);
    }

    state.lastSelectedTaskId = endTaskId;
}

/**
 * 현재 표시된 작업들을 순서대로 반환합니다
 * @returns {Task[]} 표시된 작업 배열
 */
export function getVisibleTasksInOrder(): Task[] {
    const visible: Task[] = [];

    function addVisibleTasks(parentId: string | null): void {
        state.tasks.forEach(task => {
            if (task.parentId === parentId) {
                visible.push(task);
                // 그룹이 펼쳐져 있으면 하위 항목도 추가
                if (task.isGroup && !task.isCollapsed) {
                    addVisibleTasks(task.id);
                }
            }
        });
    }

    addVisibleTasks(null);
    return visible;
}

/**
 * 모든 선택을 해제합니다
 */
export function clearSelection(): void {
    closeAllPopovers();
    state.selectedTaskIds.clear();
    state.lastSelectedTaskId = null;
    updateSelectionUI();
}

/**
 * 작업이 선택되었는지 확인합니다
 * @param {string} taskId - 확인할 작업 ID
 * @returns {boolean} 선택 여부
 */
export function isTaskSelected(taskId: string): boolean {
    return state.selectedTaskIds.has(taskId);
}

/**
 * 선택된 작업 ID 배열을 반환합니다
 * @returns {string[]} 선택된 작업 ID 배열
 */
export function getSelectedTaskIds(): string[] {
    return Array.from(state.selectedTaskIds);
}

/**
 * 특정 태그를 가진 모든 작업 ID를 반환합니다 (하위 태그 포함)
 * @param tag - 태그 전체 경로 (예: 'dev/frontend')
 * @returns 해당 태그를 가진 작업 ID 배열
 */
export function getTaskIdsByTag(tag: string): string[] {
    return state.tasks
        .filter(t => !t.id.startsWith('__tag_group_') &&
                     t.tags?.some(tt => tt === tag || tt.startsWith(tag + '/')))
        .map(t => t.id);
}

/**
 * 특정 태그를 가진 모든 작업을 3-way 토글로 선택/해제합니다
 * - 하나도 선택 안 됨 → 모두 추가
 * - 일부만 선택됨 → 나머지도 추가 (완성)
 * - 전부 선택됨 → 모두 제거
 * @param tag - 태그 전체 경로
 */
export function selectTasksByTag(tag: string): void {
    const tagTaskIds = getTaskIdsByTag(tag);
    if (tagTaskIds.length === 0) return;

    // 항상 추가만 (해제는 Escape / 빈 곳 클릭으로)
    tagTaskIds.forEach(id => state.selectedTaskIds.add(id));

    state.lastSelectedTaskId = tagTaskIds[tagTaskIds.length - 1];

    updateSelectionUI();

    // 선택된 작업들에 플래시 애니메이션
    tagTaskIds.forEach(id => {
        const el = document.querySelector(`.task-item[data-task-id="${id}"]`);
        if (el) {
            el.classList.add('batch-flash');
            el.addEventListener('animationend', () => el.classList.remove('batch-flash'), { once: true });
        }
    });
}

/**
 * UI에 선택 상태를 반영합니다
 */
export function updateSelectionUI(): void {
    // 모든 선택 상태 제거
    document.querySelectorAll('.task-item.selected, .task-bar.selected').forEach(el => {
        el.classList.remove('selected');
    });

    // 선택된 항목에 스타일 적용
    state.selectedTaskIds.forEach(taskId => {
        const taskItem = document.querySelector(`.task-item[data-task-id="${taskId}"]`);
        const taskBar = document.querySelector(`.task-bar[data-task-id="${taskId}"]`);

        if (taskItem) taskItem.classList.add('selected');
        if (taskBar) taskBar.classList.add('selected');
    });

    // 일괄 작업 Toolbar 표시/숨김
    updateBatchToolbarVisibility();
}

/* ========================================================================
 * 그룹 접기/펼치기 관련 함수들 (Group Collapse/Expand Functions)
 * ======================================================================== */

/**
 * 모든 그룹의 접힘/펼침 상태를 일괄 변경합니다.
 * @param collapsed - true: 접기, false: 펼치기
 */
export function setAllGroupsCollapsed(collapsed: boolean): void {
    const hasChanges = state.tasks.some(task => task.isGroup && task.isCollapsed !== collapsed);
    if (!hasChanges) return;

    state.tasks.forEach(task => {
        if (task.isGroup) task.isCollapsed = collapsed;
    });
    updateBaselineAfterGroupToggle(state.tasks);
    renderGantt();
}

/** 모든 그룹을 접습니다. */
export const collapseAllGroups = (): void => setAllGroupsCollapsed(true);

/** 모든 그룹을 펼칩니다. */
export const expandAllGroups = (): void => setAllGroupsCollapsed(false);

/* ========================================================================
 * 작업 삭제 관련 함수들 (Task Deletion Functions)
 * ======================================================================== */

/**
 * 현재 선택된 작업들을 삭제합니다 (다중 선택 지원)
 * @returns {Promise<void>}
 * @description 선택된 작업이 그룹인 경우 하위 항목도 함께 삭제되며,
 *              삭제 전 사용자에게 확인을 요청합니다.
 */
export async function deleteSelectedTasks(): Promise<void> {
    // 선택된 작업이 없으면 종료
    if (state.selectedTaskIds.size === 0) return;

    const selectedIds = Array.from(state.selectedTaskIds);

    // 삭제할 작업들 찾기
    const tasksToDelete: Task[] = state.tasks.filter(t => selectedIds.includes(t.id));
    if (tasksToDelete.length === 0) return;

    // 권한 확인 — 편집 불가 태스크가 포함되어 있으면 차단
    const unauthorizedTasks = tasksToDelete.filter(t => !canEditTask(t));
    if (unauthorizedTasks.length > 0) {
        alert(`🔒 ${unauthorizedTasks.length}개의 태스크는 삭제할 수 없습니다 (권한 부족)`);
        return;
    }

    // 총 삭제될 항목 수 계산 (그룹의 하위 항목 포함)
    let totalItemsToDelete = 0;
    const itemsWithChildren: Map<string, number> = new Map();

    tasksToDelete.forEach(task => {
        totalItemsToDelete++; // 작업 자체
        if (task.isGroup) {
            const childCount = countAllDescendants(task.id);
            totalItemsToDelete += childCount;
            if (childCount > 0) {
                itemsWithChildren.set(task.id, childCount);
            }
        }
    });

    // 삭제 확인 메시지 생성
    let confirmMessage = '';
    if (selectedIds.length === 1) {
        const task = tasksToDelete[0];
        const childCount = itemsWithChildren.get(task.id) || 0;
        if (childCount > 0) {
            confirmMessage = `"${task.name}" 그룹과 하위 항목 ${childCount}개가 모두 삭제됩니다. 계속하시겠습니까?`;
        } else {
            confirmMessage = `"${task.name}" ${task.isGroup ? '그룹' : '작업'}을(를) 삭제하시겠습니까?`;
        }
    } else {
        confirmMessage = `${selectedIds.length}개의 항목을 삭제하시겠습니까?`;
        if (totalItemsToDelete > selectedIds.length) {
            confirmMessage += `\n(하위 항목 포함 총 ${totalItemsToDelete}개 삭제)`;
        }
    }

    if (!confirm(confirmMessage)) return;

    try {
        // 선택된 항목 중 독립적인 항목만 필터링
        // (그룹과 그 하위 항목이 함께 선택된 경우, 그룹만 삭제하면 하위 항목도 함께 삭제됨)
        const independentIds = filterIndependentItems(selectedIds);

        console.log(`Total selected: ${selectedIds.length}, Independent items to delete: ${independentIds.length}`);

        // 독립적인 항목만 삭제 (순차적으로)
        for (const taskId of independentIds) {
            const apiUrl = getApiBaseUrl();
            const response = await fetch(`${apiUrl}/items/${taskId}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`Failed to delete item ${taskId}: ${response.status} ${errorText}`);
                // 개별 삭제 실패는 무시하고 계속 진행 (이미 삭제된 경우일 수 있음)
            }
        }

        // 성공 메시지
        alert(`${totalItemsToDelete}개의 항목이 삭제되었습니다.`);

        // 에디터 모드 상태 초기화 (삭제된 태스크의 autosave 방지)
        if (state.viewMode === 'editor') {
            import('./editorMode').then(m => m.clearEditorTask());
        }

        // 로컬 데이터에서 삭제
        await loadTasksOrder();

        // 선택 상태 초기화
        clearSelection();

        // UI 업데이트
        renderGantt();

    } catch (error: any) {
        console.error('Delete error:', error);
        alert(`삭제 실패: ${error.message}`);

        // 오류 발생 시 데이터 다시 로드
        await loadTasksOrder();
        renderGantt();
    }
}

/**
 * 특정 그룹의 모든 하위 항목 개수를 계산합니다
 * @param {string} parentId - 부모 그룹 ID
 * @returns {number} 하위 항목 총 개수
 */
export function countAllDescendants(parentId: string): number {
    return state.tasks
        .filter(task => task.parentId === parentId)
        .reduce((count, child) =>
            count + 1 + (child.isGroup ? countAllDescendants(child.id) : 0), 0
        );
}

/**
 * 특정 작업이 다른 작업의 하위 항목인지 확인합니다
 * @param {string} childId - 확인할 작업 ID
 * @param {string} parentId - 부모 작업 ID
 * @returns {boolean} 하위 항목이면 true
 */
export function isDescendantOf(childId: string, parentId: string): boolean {
    const child = state.tasks.find(t => t.id === childId);
    if (!child || !child.parentId) return false;

    if (child.parentId === parentId) return true;

    // 재귀적으로 조상 확인
    return isDescendantOf(child.parentId, parentId);
}

/**
 * 선택된 항목 중 독립적인 항목만 필터링합니다
 * @param {string[]} selectedIds - 선택된 작업 ID 배열
 * @returns {string[]} 다른 선택된 항목의 하위가 아닌 항목들
 * @description 그룹과 그 하위 항목이 함께 선택된 경우, 그룹만 반환
 */
export function filterIndependentItems(selectedIds: string[]): string[] {
    return selectedIds.filter(id => {
        // 이 항목이 다른 선택된 항목의 하위인지 확인
        return !selectedIds.some(otherId => {
            return otherId !== id && isDescendantOf(id, otherId);
        });
    });
}

/**
 * 현재 선택된 작업을 삭제합니다 (하위 호환성)
 * @returns {Promise<void>}
 * @deprecated deleteSelectedTasks()를 사용하세요
 */
export async function deleteSelectedTask(): Promise<void> {
    await deleteSelectedTasks();
}

/* ========================================================================
 * 이벤트 핸들러 설정 함수들 (Event Handler Setup Functions)
 * ======================================================================== */

/**
 * 모바일 더블탭 감지를 위한 변수들 (이벤트 위임용)
 */
let lastTapTime: number = 0;
let lastTapTaskId: string | null = null;

/**
 * 이벤트 위임 기반 더블탭 감지 함수
 * 터치 이벤트에서 작업 ID를 추출하여 동일 작업에 대한 더블탭을 감지합니다.
 *
 * @param taskId - 탭한 작업 ID
 * @param e - 터치 이벤트
 * @returns 더블탭으로 감지되면 true
 */
function detectDoubleTap(taskId: string, e: TouchEvent): boolean {
    const currentTime = Date.now();
    const tapInterval = currentTime - lastTapTime;

    if (tapInterval < DOUBLE_TAP_DELAY_MS && tapInterval > 0 && lastTapTaskId === taskId) {
        e.preventDefault();
        lastTapTime = 0;
        lastTapTaskId = null;
        return true;
    }

    lastTapTime = currentTime;
    lastTapTaskId = taskId;
    return false;
}

/**
 * 클릭 대상이 액션 버튼인지 확인합니다.
 */
function isActionButton(target: HTMLElement): boolean {
    return target.classList.contains('task-item-action-btn') ||
        !!target.closest('.task-item-action-btn');
}

/**
 * 클릭 대상이 그룹 토글인지 확인합니다.
 */
function isGroupToggle(target: HTMLElement): boolean {
    return target.classList.contains('group-toggle') ||
        !!target.closest('.group-toggle');
}

/**
 * 작업 더블클릭/더블탭 시 편집 모달을 엽니다.
 */
function openEditForTask(taskId: string): void {
    state.selectedTaskIds.clear();
    state.selectedTaskIds.add(taskId);
    state.lastSelectedTaskId = taskId;
    updateSelectionUI();
    openEditTaskModal(taskId);
}

/** 이벤트 위임 초기화 여부 */
let _taskSelectionDelegationInitialized = false;

/**
 * 이벤트 위임을 사용하여 작업 선택 기능을 활성화합니다.
 * 부모 컨테이너에 한 번만 리스너를 등록하여
 * 동적으로 생성된 요소에도 작동합니다.
 */
export function enableTaskSelection(): void {
    // 이미 위임이 설정되어 있으면 건너뜀
    if (_taskSelectionDelegationInitialized) return;
    _taskSelectionDelegationInitialized = true;

    // === 작업 목록 패널: 클릭 위임 ===
    taskListPanel.addEventListener('click', (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (isActionButton(target)) return;

        // 미니 태그 칩 Ctrl+Click → 해당 태그 작업 일괄 선택
        const tagChip = target.closest('.task-item-tag-mini') as HTMLElement;
        if (tagChip && (e.ctrlKey || e.metaKey)) {
            const tag = tagChip.title;
            if (tag) {
                e.stopPropagation();
                selectTasksByTag(tag);
                return;
            }
        }

        const taskItem = target.closest('.task-item') as HTMLElement;
        if (!taskItem) return;

        const taskId = taskItem.dataset.taskId || '';
        if (!taskId) return;

        selectTask(taskId, e);

        // 선택된 작업의 시작 날짜로 스크롤
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
            const task = state.tasks.find(t => t.id === taskId);
            if (task?.start) scrollToDate(new Date(task.start));
        }
    });

    // === 작업 목록 패널: 더블클릭 위임 ===
    taskListPanel.addEventListener('dblclick', (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (isActionButton(target) || isGroupToggle(target)) return;

        const taskItem = target.closest('.task-item') as HTMLElement;
        if (!taskItem) return;

        const taskId = taskItem.dataset.taskId || '';
        if (taskId) {
            openEditForTask(taskId);
            e.stopPropagation();
        }
    });

    // === 타임라인: 클릭 위임 ===
    timelineGrid.addEventListener('click', (e: MouseEvent) => {
        const target = e.target as HTMLElement;

        // 베이스라인 모드 처리
        if (state.isBaselineMode) {
            e.stopPropagation();
            const clickY = e.clientY - HEADER_HEIGHT_BASELINE;
            const rowIndex = Math.floor(clickY / ROW_HEIGHT);

            const visibleTasks = reorderTasksForHierarchy(state.tasks).filter(task => {
                const tMap = new Map(state.tasks.map(t => [t.id, t]));
                return isTaskEffectivelyVisible(task.id, tMap);
            });

            const scrolledRows = Math.floor(timelineScrollable.scrollTop / ROW_HEIGHT);
            const actualRowIndex = scrolledRows + rowIndex;
            const baselinePos = Math.min(Math.max(0, actualRowIndex), visibleTasks.length);

            state.baselineTaskId = baselinePos < visibleTasks.length ? visibleTasks[baselinePos].id : null;
            setBaselinePosition(baselinePos);
            toggleBaselineMode();
            return;
        }

        // 리사이저 클릭 무시
        if (target.classList.contains('task-bar-resizer')) return;

        const taskBar = target.closest('.task-bar') as HTMLElement;
        if (!taskBar) return;

        const taskId = taskBar.dataset.taskId || '';
        if (taskId) {
            selectTask(taskId, e);
            e.stopPropagation();
        }
    });

    // === 타임라인: 더블클릭 위임 ===
    timelineGrid.addEventListener('dblclick', (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.classList.contains('task-bar-resizer')) return;

        const taskBar = target.closest('.task-bar') as HTMLElement;
        if (!taskBar) return;

        const taskId = taskBar.dataset.taskId || '';
        if (taskId) {
            openEditForTask(taskId);
            e.stopPropagation();
        }
    });

    // === 모바일: 작업 목록 더블탭 위임 ===
    taskListPanel.addEventListener('touchend', (e: Event) => {
        const touchEvent = e as TouchEvent;
        const target = touchEvent.target as HTMLElement;
        if (isActionButton(target) || isGroupToggle(target)) return;

        const taskItem = target.closest('.task-item') as HTMLElement;
        if (!taskItem) return;

        const taskId = taskItem.dataset.taskId || '';
        if (taskId && detectDoubleTap(taskId, touchEvent)) {
            openEditForTask(taskId);
        }
    });

    // === 모바일: 타임라인 더블탭 위임 ===
    timelineGrid.addEventListener('touchend', (e: Event) => {
        const touchEvent = e as TouchEvent;
        const target = touchEvent.target as HTMLElement;
        if (target.classList.contains('task-bar-resizer')) return;

        const taskBar = target.closest('.task-bar') as HTMLElement;
        if (!taskBar) return;

        const taskId = taskBar.dataset.taskId || '';
        if (taskId && detectDoubleTap(taskId, touchEvent)) {
            openEditForTask(taskId);
        }
    });
}

/**
 * 그룹 항목에 이벤트 리스너를 추가합니다.
 * @returns {Promise<void>}
 * @description 그룹 토글 버튼과 그룹 항목 자체에 클릭 이벤트를 설정하여
 *              그룹의 접기/펼치기 기능을 구현합니다.
 */
export async function addEventListenersToGroupItems(): Promise<void> {
    (taskListPanel as HTMLElement).querySelectorAll('.task-item.task-group').forEach(groupDiv => {
        // 그룹 토글 버튼에 이벤트 리스너 추가
        const toggleElement: Element | null = groupDiv.querySelector('.group-toggle');
        if (toggleElement) {
            // 기존 리스너 제거 후 새로 추가 (중복 방지)
            toggleElement.removeEventListener('click', groupToggleClickHandler);
            toggleElement.addEventListener('click', groupToggleClickHandler);
        }

        // 그룹 항목 자체에 클릭 이벤트 리스너 추가
        groupDiv.removeEventListener('click', groupItemClickHandler);
        groupDiv.addEventListener('click', groupItemClickHandler);
    });
}

/* ========================================================================
 * 그룹 관련 이벤트 핸들러들 (Group Event Handlers)
 * ======================================================================== */

/**
 * 그룹 토글 버튼 클릭 이벤트 핸들러
 * @param {Event} e - 클릭 이벤트
 * @returns {Promise<void>}
 * @description 그룹의 접힌/펼친 상태를 토글하고 변경사항을 저장합니다.
 */
async function groupToggleClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    mouseEvent.stopPropagation(); // 이벤트 버블링 방지

    // 클릭된 그룹의 ID 가져오기
    const taskId: string = (this.closest('.task-item.task-group') as HTMLElement)?.dataset.taskId || '';
    const groupTask: Task | undefined = state.tasks.find(t => t.id === taskId);

    // 그룹이 존재하면 접기/펼치기 상태 토글
    if (groupTask && groupTask.isGroup) {
       groupTask.isCollapsed = !groupTask.isCollapsed;
       updateBaselineAfterGroupToggle(state.tasks);
       markDirtyTask(taskId);
       renderGantt();
    }
}

/**
 * 그룹 항목 클릭 이벤트 핸들러
 * @param {Event} e - 클릭 이벤트
 * @returns {Promise<void>}
 * @description 그룹 항목을 클릭하면 선택하고, 토글/액션 버튼이 아닌 경우
 *              그룹의 접기/펼치기 상태를 토글합니다.
 */
async function groupItemClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    const taskId: string = (this as HTMLElement).dataset.taskId || '';

    // 그룹 선택
    selectTask(taskId, mouseEvent);

    // 선택된 그룹의 시작 날짜로 스크롤 (Ctrl/Shift 키 없을 때만)
    if (!mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
        const selectedTask: Task | undefined = state.tasks.find(t => t.id === taskId);
        if (selectedTask && selectedTask.start) {
            const taskStartDate: Date = new Date(selectedTask.start);
            scrollToDate(taskStartDate);
        }
    }

    // 클릭된 요소가 토글 버튼이나 액션 버튼인지 확인
    const target = mouseEvent.target as HTMLElement;
    if (target.classList.contains('group-toggle') ||
        target.closest('.group-toggle') ||
        target.classList.contains('task-item-action-btn') ||
        target.closest('.task-item-action-btn')) {
        return; // 버튼 클릭인 경우 토글하지 않음
    }

    // 그룹의 접기/펼치기 상태 토글
    const groupTask: Task | undefined = state.tasks.find(t => t.id === taskId);
    if (groupTask && groupTask.isGroup) {
       groupTask.isCollapsed = !groupTask.isCollapsed;
       updateBaselineAfterGroupToggle(state.tasks);
       markDirtyTask(taskId);
       renderGantt();
    }
}

/* ========================================================================
 * 작업 액션 버튼 이벤트 설정 함수들 (Task Action Button Event Setup)
 * ======================================================================== */

/**
 * 작업 액션 버튼들에 이벤트 리스너를 추가합니다.
 * @returns {Promise<void>}
 * @description 하위 작업 추가, 하위 그룹 추가 버튼에 클릭 이벤트를 설정합니다.
 */
export async function addEventListenersToTaskActions(): Promise<void> {
    // 하위 작업 추가 버튼에 이벤트 리스너 설정
    (taskListPanel as HTMLElement).querySelectorAll('.add-sub-task-btn').forEach(button => {
        button.removeEventListener('click', addSubTaskBtnClickHandler);
        button.addEventListener('click', addSubTaskBtnClickHandler);
    });

    // 하위 그룹 추가 버튼에 이벤트 리스너 설정
    (taskListPanel as HTMLElement).querySelectorAll('.add-sub-group-btn').forEach(button => {
        button.removeEventListener('click', addSubGroupBtnClickHandler);
        button.addEventListener('click', addSubGroupBtnClickHandler);
    });
}

/**
 * 작업 추가 버튼 클릭 이벤트 핸들러
 * @param {Event} e - 클릭 이벤트
 * @returns {Promise<void>}
 * @description 그룹이면 자식으로, 일반 작업이면 형제로 새 작업을 추가합니다.
 */
async function addSubTaskBtnClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    mouseEvent.stopPropagation(); // 이벤트 버블링 방지

    // 클릭한 작업 ID 가져오기
    const parentId: string = (this as HTMLElement).dataset.parentId || '';
    const parentTask: Task | undefined = state.tasks.find(t => t.id === parentId);
    if (!parentTask) return;

    // 새 작업 이름
    const newTaskName: string = "무제";

    let startDate: Date, endDate: Date;
    let newParentId: string | null;

    // 기본값 설정 가져오기
    const defaultValues = getDefaultValues();

    const parentIndex: number = state.tasks.findIndex(t => t.id === parentId);
    let insertAtIndex: number;

    if (parentTask.isGroup) {
        // 그룹 → 자식으로 추가 (현재 동작 유지)
        newParentId = parentId;
        insertAtIndex = parentIndex + 1;

        // 오늘 날짜 또는 타임라인 범위 내 가장 가까운 날짜 사용
        const today: Date = getTodayDate();
        if (isDateInRange(today, state.timelineStartDate, state.timelineEndDate)) {
            startDate = today;
        } else {
            startDate = getClosestDateInRange(today, state.timelineStartDate, state.timelineEndDate);
        }
        endDate = addDaysToDate(startDate, defaultValues.taskDuration - 1);
    } else {
        // 일반 작업 → 형제로 추가 (같은 parentId)
        newParentId = parentTask.parentId || null;

        // 삽입 위치: 클릭한 작업과 그 하위 항목들 바로 뒤
        insertAtIndex = parentIndex + 1;
        while (insertAtIndex < state.tasks.length) {
            if (isDescendantOf(state.tasks[insertAtIndex].id, parentId)) {
                insertAtIndex++;
            } else {
                break;
            }
        }

        // 오늘 날짜 또는 타임라인 범위 내 가장 가까운 날짜 사용
        const today: Date = getTodayDate();
        if (isDateInRange(today, state.timelineStartDate, state.timelineEndDate)) {
            startDate = today;
        } else {
            startDate = getClosestDateInRange(today, state.timelineStartDate, state.timelineEndDate);
        }
        endDate = addDaysToDate(startDate, defaultValues.taskDuration - 1);
    }

    // 새 작업 생성
    const newTask: Task = {
        id: generateUniqueId(),
        name: newTaskName,
        isGroup: false,
        parentId: newParentId,
        start: formatDate(startDate),
        end: formatDate(endDate),
        color: defaultValues.taskColor,
        description: '',
    };

    state.tasks.splice(insertAtIndex, 0, newTask);

    // 서버에 개별 생성 및 리오더
    await createTaskOnServer(newTask, insertAtIndex);
    markDirtyReorder();
    renderGantt();
}

/**
 * 하위 그룹 추가 버튼 클릭 이벤트 핸들러
 * @param {Event} e - 클릭 이벤트
 * @returns {Promise<void>}
 * @description 선택된 그룹 아래에 새로운 하위 그룹을 추가합니다.
 */
async function addSubGroupBtnClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    mouseEvent.stopPropagation(); // 이벤트 버블링 방지

    // 부모 그룹 ID 가져오기
    const parentId: string = (this as HTMLElement).dataset.parentId || '';

    // 새 그룹 이름
    const newGroupName: string = "무제";

    // 새 하위 그룹 생성
    const newGroup: Task = {
        id: generateUniqueId(),
        name: newGroupName,
        isGroup: true,
        parentId: parentId,
        color: getDefaultValues().groupColor || '#e0e0e0',
        isCollapsed: false,
        description: '',
    };

    // 부모 그룹 바로 다음 위치에 삽입
    const parentIndex: number = state.tasks.findIndex(t => t.id === parentId);
    let insertAtIndex: number = parentIndex + 1;
    state.tasks.splice(insertAtIndex, 0, newGroup);

    // 서버에 개별 생성 및 리오더
    await createTaskOnServer(newGroup, insertAtIndex);
    markDirtyReorder();
    renderGantt();
}

/* ========================================================================
 * 작업 생성 및 관리 함수들 (Task Creation and Management Functions)
 * ======================================================================== */

/**
 * 새로운 작업이나 그룹을 추가합니다.
 * @param {string | null} parentId - 부모 작업/그룹의 ID. null이면 최상위 레벨에 추가
 * @param {'task' | 'group'} type - 추가할 항목의 타입 (작업 또는 그룹)
 * @param {string | null} name - 작업/그룹의 이름. null이면 기본값 사용
 * @returns {Promise<void>}
 * @description 베이스라인 위치를 고려하여 새 작업/그룹을 적절한 위치에 삽입합니다.
 */
export async function addTask(parentId: string | null = null, type: 'task' | 'group' = 'task', name: string | null = null): Promise<string | undefined> {
    // 권한 확인
    if (!canCreateTask()) {
        alert('🔒 작업을 추가할 권한이 없습니다');
        return;
    }

    // 기본값 설정 가져오기
    const defaultValues: DefaultValues = getDefaultValues();

    // 시작 날짜 설정
    let startDate: Date;
    if (defaultValues.useCurrentDateAsDefault) {
        startDate = new Date();
    } else if (defaultValues.defaultStartDate) {
        startDate = new Date(defaultValues.defaultStartDate);
    } else {
        startDate = new Date();
    }

    // 종료 날짜 계산 (기본 작업 기간 사용)
    const endDate: Date = new Date(startDate);
    endDate.setDate(startDate.getDate() + (defaultValues.taskDuration || 1) - 1);
    // 작업/그룹 이름 설정
    const taskName: string = name || (type === 'task' ? '무제' : '새 그룹');

    // 새 작업/그룹 객체 생성
    const newTask: Task = {
        id: generateUniqueId(),
        name: taskName,
        isGroup: type === 'group',
        parentId: parentId,
        description: '',
        color: type === 'task' ? defaultValues.taskColor : defaultValues.groupColor,
    };

    // Editor 자동 담당 할당
    if (state.currentMember && isEditor()) {
        newTask.assigneeMemberId = state.currentMember.id;
    }

    // 날짜 정보 설정
    newTask.start = formatDate(startDate);
    newTask.end = formatDate(endDate);

    // 그룹인 경우 펼침 상태로 초기화
    if(type === 'group') {
        newTask.isCollapsed = false;
    }
    // 작업 삽입 위치 결정
    if (parentId) {
        // 부모가 있는 경우: 부모 바로 다음에 삽입
        const parentIndex: number = state.tasks.findIndex(t => t.id === parentId);
        if (parentIndex !== -1) {
            let insertAtIndex: number = parentIndex + 1;
            state.tasks.splice(insertAtIndex, 0, newTask);
        } else {
            state.tasks.unshift(newTask);
        }
    } else {
        // 부모가 없는 경우: 베이스라인 위치 확인
        if (state.baselineTaskId !== null || (state.baselinePosition !== null && state.baselinePosition >= 0)) {
            if (state.baselineTaskId) {
                // 베이스라인 작업이 지정된 경우: 해당 작업 위치에 삽입
                const baselineTaskIndex = state.tasks.findIndex(t => t.id === state.baselineTaskId);
                if (baselineTaskIndex !== -1) {
                    state.tasks.splice(baselineTaskIndex, 0, newTask);
                } else {
                    // 베이스라인 작업을 찾을 수 없는 경우: 맨 끝에 추가
                    state.tasks.push(newTask);
                }
            } else {
                // 베이스라인 위치만 있는 경우: 맨 끝에 추가
                state.tasks.push(newTask);
            }
        } else {
            // 베이스라인이 없는 경우: 맨 위에 추가
            state.tasks.unshift(newTask);
        }
    }
    // 서버에 개별 생성 및 리오더
    await createTaskOnServer(newTask, state.tasks.indexOf(newTask));
    markDirtyReorder();
    renderGantt();

    // 퀵스타트 프로젝트: 태스크 3개 이상이면 설정 모달 표시
    if (projectManager.isQuickStartProject() && state.tasks.length >= 3) {
        projectManager.showProjectSetupModal();
    }

    return newTask.id;
}

/**
 * 특정 부모 아래에 하위 작업을 추가합니다.
 * @param {string} parentId - 부모 작업/그룹의 ID
 * @param {string} subTaskName - 하위 작업의 이름
 * @returns {Promise<void>}
 * @description 부모가 그룹인 경우 현재 날짜를, 일반 작업인 경우 부모의 기간을 사용합니다.
 */
export async function addSubTask(parentId: string, subTaskName: string = '새 하위 작업'): Promise<void> {
    // 부모 ID 검증
    if (!parentId) {
        console.error("Parent ID is required to add a subtask.");
        return;
    }

    // 부모 작업 찾기
    const parentTask: Task | undefined = state.tasks.find(t => t.id === parentId);
    if (!parentTask) {
        console.error("Parent task/group not found for adding subtask.");
        alert('부모 작업 또는 그룹을 찾을 수 없습니다.');
        return;
    }
    // 기본값 설정 가져오기
    const defaultValues: DefaultValues = getDefaultValues();

    // 시작 날짜 설정
    let startDate: Date;
    if (parentTask.isGroup || !parentTask.start) {
        // 부모가 그룹이거나 시작 날짜가 없는 경우: 현재 날짜 사용
        startDate = new Date();
    } else {
        // 부모가 일반 작업인 경우: 부모의 시작 날짜 사용
        startDate = new Date(parentTask.start);
    }

    // 종료 날짜 계산
    const endDate: Date = new Date(startDate);
    endDate.setDate(startDate.getDate() + (defaultValues.taskDuration || 1) - 1);
    // 새 하위 작업 생성
    const newSubTask: Task = {
        id: generateUniqueId(),
        name: subTaskName,
        start: formatDate(startDate),
        end: formatDate(endDate),
        isGroup: false,
        description: '',
        color: defaultValues.taskColor,
        parentId: parentId
    };

    // Editor 자동 담당 할당
    if (state.currentMember && isEditor()) {
        newSubTask.assigneeMemberId = state.currentMember.id;
    }

    // 부모 바로 다음 위치에 삽입
    const parentIndex: number = state.tasks.findIndex(t => t.id === parentId);
    if (parentIndex !== -1) {
        let insertAtIndex: number = parentIndex + 1;
        state.tasks.splice(insertAtIndex, 0, newSubTask);

        // 서버에 개별 생성 및 리오더
        await createTaskOnServer(newSubTask, insertAtIndex);
        markDirtyReorder();
        renderGantt();
    } else {
        console.error("Parent task not found for adding subtask (should not happen if first check passed).");
    }
}

/* ========================================================================
 * 색상 모드 관련 함수 (Color Mode Functions)
 * ======================================================================== */

/**
 * 그룹 색상 모드를 토글합니다.
 * @description 하위 작업이 그룹의 색상을 상속받을지 여부를 전환하고,
 *              화면에 보이는 작업들을 다시 렌더링합니다.
 */
export function toggleGroupColorMode(): void {
    // 그룹 색상 사용 모드 토글
    state.useGroupColorForChildTasks = !state.useGroupColorForChildTasks;

    // 변경사항을 반영하여 작업 다시 렌더링
    renderVisibleTasks();
}
