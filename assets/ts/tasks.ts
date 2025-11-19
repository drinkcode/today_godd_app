/// <reference path="types.ts" />
/// <reference path="syncManager.ts" />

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
function selectTask(taskId: string | null, event?: MouseEvent): void {
    if (!taskId) {
        clearSelection();
        return;
    }

    const ctrlKey = event?.ctrlKey || event?.metaKey || false;
    const shiftKey = event?.shiftKey || false;

    if (shiftKey && lastSelectedTaskId) {
        // Shift + 클릭: 범위 선택
        selectTaskRange(lastSelectedTaskId, taskId);
    } else if (ctrlKey) {
        // Ctrl + 클릭: 토글
        if (selectedTaskIds.has(taskId)) {
            selectedTaskIds.delete(taskId);
            if (lastSelectedTaskId === taskId) {
                lastSelectedTaskId = selectedTaskIds.size > 0 ? Array.from(selectedTaskIds)[0] : null;
            }
        } else {
            selectedTaskIds.add(taskId);
            lastSelectedTaskId = taskId;
        }
    } else {
        // 일반 클릭: 단일 선택
        selectedTaskIds.clear();
        selectedTaskIds.add(taskId);
        lastSelectedTaskId = taskId;
    }

    // UI 업데이트
    updateSelectionUI();
}

/**
 * 두 작업 사이의 범위를 선택합니다 (Shift+클릭)
 * @param {string} startTaskId - 시작 작업 ID
 * @param {string} endTaskId - 종료 작업 ID
 */
function selectTaskRange(startTaskId: string, endTaskId: string): void {
    // 현재 표시된 작업들의 순서 가져오기
    const visibleTasks = getVisibleTasksInOrder();
    const startIndex = visibleTasks.findIndex(t => t.id === startTaskId);
    const endIndex = visibleTasks.findIndex(t => t.id === endTaskId);

    if (startIndex === -1 || endIndex === -1) return;

    // 범위 내의 모든 작업 선택
    const minIndex = Math.min(startIndex, endIndex);
    const maxIndex = Math.max(startIndex, endIndex);

    for (let i = minIndex; i <= maxIndex; i++) {
        selectedTaskIds.add(visibleTasks[i].id);
    }

    lastSelectedTaskId = endTaskId;
}

/**
 * 현재 표시된 작업들을 순서대로 반환합니다
 * @returns {Task[]} 표시된 작업 배열
 */
function getVisibleTasksInOrder(): Task[] {
    const visible: Task[] = [];

    function addVisibleTasks(parentId: string | null): void {
        tasks.forEach(task => {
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
function clearSelection(): void {
    selectedTaskIds.clear();
    lastSelectedTaskId = null;
    updateSelectionUI();
}

/**
 * 작업이 선택되었는지 확인합니다
 * @param {string} taskId - 확인할 작업 ID
 * @returns {boolean} 선택 여부
 */
function isTaskSelected(taskId: string): boolean {
    return selectedTaskIds.has(taskId);
}

/**
 * 선택된 작업 ID 배열을 반환합니다
 * @returns {string[]} 선택된 작업 ID 배열
 */
function getSelectedTaskIds(): string[] {
    return Array.from(selectedTaskIds);
}

/**
 * UI에 선택 상태를 반영합니다
 */
function updateSelectionUI(): void {
    // 모든 선택 상태 제거
    document.querySelectorAll('.task-item.selected, .task-bar.selected').forEach(el => {
        el.classList.remove('selected');
    });

    // 선택된 항목에 스타일 적용
    selectedTaskIds.forEach(taskId => {
        const taskItem = document.querySelector(`.task-item[data-task-id="${taskId}"]`);
        const taskBar = document.querySelector(`.task-bar[data-task-id="${taskId}"]`);

        if (taskItem) taskItem.classList.add('selected');
        if (taskBar) taskBar.classList.add('selected');
    });
}

/* ========================================================================
 * 그룹 접기/펼치기 관련 함수들 (Group Collapse/Expand Functions)
 * ======================================================================== */

/**
 * 모든 그룹을 접습니다.
 * @description 확장된 모든 그룹을 찾아 접고, 변경사항이 있으면 
 *              베이스라인을 업데이트하고 간트 차트를 다시 렌더링합니다.
 */
function collapseAllGroups(): void {
    let hasChanges = false;
    
    // 모든 작업을 순회하며 확장된 그룹을 접기
    tasks.forEach(task => {
        if (task.isGroup && !task.isCollapsed) {
            task.isCollapsed = true;
            hasChanges = true;
        }
    });
    
    // 변경사항이 있을 때만 UI 업데이트
    if (hasChanges) {
        updateBaselineAfterGroupToggle(tasks);
        renderGantt();
    }
}

/**
 * 모든 그룹을 펼칩니다.
 * @description 접힌 모든 그룹을 찾아 펼치고, 변경사항이 있으면 
 *              베이스라인을 업데이트하고 간트 차트를 다시 렌더링합니다.
 */
function expandAllGroups(): void {
    let hasChanges = false;
    
    // 모든 작업을 순회하며 접힌 그룹을 펼치기
    tasks.forEach(task => {
        if (task.isGroup && task.isCollapsed) {
            task.isCollapsed = false;
            hasChanges = true;
        }
    });
    
    // 변경사항이 있을 때만 UI 업데이트
    if (hasChanges) {
        updateBaselineAfterGroupToggle(tasks);
        renderGantt();
    }
}

/* ========================================================================
 * 작업 삭제 관련 함수들 (Task Deletion Functions)
 * ======================================================================== */

/**
 * 현재 선택된 작업들을 삭제합니다 (다중 선택 지원)
 * @returns {Promise<void>}
 * @description 선택된 작업이 그룹인 경우 하위 항목도 함께 삭제되며,
 *              삭제 전 사용자에게 확인을 요청합니다.
 */
async function deleteSelectedTasks(): Promise<void> {
    // 편집 잠금 상태 확인
    if (isEditLocked) {
        alert('🔒 편집하려면 잠금을 해제하세요');
        return;
    }

    // 선택된 작업이 없으면 종료
    if (selectedTaskIds.size === 0) return;

    const selectedIds = Array.from(selectedTaskIds);

    // 삭제할 작업들 찾기
    const tasksToDelete: Task[] = tasks.filter(t => selectedIds.includes(t.id));
    if (tasksToDelete.length === 0) return;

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
function countAllDescendants(parentId: string): number {
    let count = 0;
    tasks.forEach(task => {
        if (task.parentId === parentId) {
            count++;
            if (task.isGroup) {
                count += countAllDescendants(task.id);
            }
        }
    });
    return count;
}

/**
 * 특정 작업이 다른 작업의 하위 항목인지 확인합니다
 * @param {string} childId - 확인할 작업 ID
 * @param {string} parentId - 부모 작업 ID
 * @returns {boolean} 하위 항목이면 true
 */
function isDescendantOf(childId: string, parentId: string): boolean {
    const child = tasks.find(t => t.id === childId);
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
function filterIndependentItems(selectedIds: string[]): string[] {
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
async function deleteSelectedTask(): Promise<void> {
    await deleteSelectedTasks();
}

/**
 * [레거시 코드 - 이하 제거 예정]
 */
async function _legacyDeleteSelectedTask_DONOTUSE(): Promise<void> {
    // 편집 잠금 상태 확인
    if (isEditLocked) {
        alert('🔒 편집하려면 잠금을 해제하세요');
        return;
    }

    // 선택된 작업이 없으면 종료
    const firstSelected = Array.from(selectedTaskIds)[0];
    if (!firstSelected) return;
    
    // 삭제할 작업 찾기
    const taskToDelete: Task | undefined = tasks.find(t => t.id === selectedTaskId);
    if (!taskToDelete) return;

    // 삭제 확인 대화상자 표시
    let confirmDelete: boolean = true;
    if (taskToDelete.isGroup) {
        // 그룹 삭제 시 하위 항목 개수 확인
        const childTasksCount: number = tasks.filter(t => t.parentId === selectedTaskId).length;
        if (childTasksCount > 0) {
            // 하위 항목이 있는 그룹 삭제 확인
            const confirmMessage: string = `"${taskToDelete.name}" 그룹과 하위 항목 ${childTasksCount}개가 모두 삭제됩니다. 계속하시겠습니까?`;
            if (!confirm(confirmMessage)) {
                confirmDelete = false;
            }
        } else {
            // 빈 그룹 삭제 확인
            if (!confirm(`"${taskToDelete.name}" 그룹을 삭제하시겠습니까?`)) {
                confirmDelete = false;
            }
        }
    } else {
        // 일반 작업 삭제 확인
        if (!confirm(`"${taskToDelete.name}" 작업을 삭제하시겠습니까?`)) {
            confirmDelete = false;
        }
    }

    // 사용자가 취소한 경우 종료
    if (!confirmDelete) return;

    try {
        // API를 통해 작업 삭제 요청
        const apiUrl = getApiBaseUrl();
        const response: Response = await fetch(`${apiUrl}/items/${selectedTaskId}`, {
            method: 'DELETE',
        });
        
        // 응답 오류 처리
        if (!response.ok) {
            const errorText: string = await response.text();
            throw new Error(`Failed to delete item: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }
        
        // 성공 메시지 표시
        const result: any = await response.json();
        alert(result.message || "Item deleted successfully.");

        // UI 상태 초기화 및 새로고침
        selectedTaskId = null;
        await loadTasksOrder();
        renderGantt();

        // 실시간 동기화: 작업 삭제 이벤트 브로드캐스트
        if (typeof broadcastTaskChange === 'function') {
            broadcastTaskChange('deleted', taskToDelete.id);
        }

    } catch (error) {
        // 오류 로깅 및 사용자에게 알림
        console.error("Error deleting item via API:", error);
        alert(`Error deleting item: ${(error as Error).message}`);
    }
}

/**
 * 특정 작업과 그 하위 항목들을 모두 삭제합니다.
 * @param {string} taskId - 삭제할 작업의 ID
 * @returns {Promise<void>}
 * @deprecated deleteSelectedTask 사용을 권장합니다.
 * @description 이 함수는 하위 호환성을 위해 유지되지만, 
 *              deleteSelectedTask 사용을 권장합니다.
 */
async function deleteTaskAndChildren(taskId: string): Promise<void> {
    console.warn("deleteTaskAndChildren called. Recommended to use deleteSelectedTask for API integration.");
    
    const taskToDelete: Task | undefined = tasks.find(t => t.id === taskId);
    if (!taskToDelete) {
        alert(`Task with ID ${taskId} not found for deletion.`);
        return;
    }

    let confirmDelete: boolean = true;
    if (taskToDelete.isGroup) {
        const childTasksCount: number = tasks.filter(t => t.parentId === taskId).length;
         if (childTasksCount > 0) {
            const confirmMessage: string = `"${taskToDelete.name}" 그룹과 하위 항목 ${childTasksCount}개가 모두 삭제됩니다. 계속하시겠습니까?`;
            if (!confirm(confirmMessage)) confirmDelete = false;
        } else {
            if (!confirm(`"${taskToDelete.name}" 그룹을 삭제하시겠습니까?`)) confirmDelete = false;
        }
    } else {
         if (!confirm(`"${taskToDelete.name}" 작업을 삭제하시겠습니까?`)) confirmDelete = false;
    }

    if (!confirmDelete) return;

    try {
        const apiUrl = getApiBaseUrl();
        const response: Response = await fetch(`${apiUrl}/items/${taskId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const errorText: string = await response.text();
            throw new Error(`Failed to delete item: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }
        const result: any = await response.json();
        alert(result.message || "Item and children deleted successfully.");
        
        if (selectedTaskId === taskId) selectedTaskId = null;

        await loadTasksOrder();
        renderGantt();

        // 실시간 동기화: 작업 삭제 이벤트 브로드캐스트
        if (typeof broadcastTaskChange === 'function') {
            broadcastTaskChange('deleted', taskId);
        }

    } catch (error) {
        console.error("Error deleting item and children via API:", error);
        alert(`Error deleting item and children: ${(error as Error).message}`);
    }
}

/* ========================================================================
 * 이벤트 핸들러 설정 함수들 (Event Handler Setup Functions)
 * ======================================================================== */

/**
 * 모바일 더블탭 감지를 위한 변수들
 */
let lastTapTime: number = 0;
let lastTapTarget: Element | null = null;
const DOUBLE_TAP_DELAY: number = 300; // 더블탭 인식 시간 (밀리초)

/**
 * 모바일 더블탭 이벤트 핸들러
 * @param {Element} element - 더블탭을 감지할 요소
 * @param {Function} callback - 더블탭 시 실행할 콜백 함수
 */
function addDoubleTapHandler(element: Element, callback: (e: TouchEvent) => void): void {
    element.addEventListener('touchend', function(e: Event) {
        const touchEvent = e as TouchEvent;
        const currentTime = new Date().getTime();
        const tapInterval = currentTime - lastTapTime;

        // 동일한 요소를 짧은 시간 내에 두 번 터치한 경우
        if (tapInterval < DOUBLE_TAP_DELAY && tapInterval > 0 && lastTapTarget === element) {
            // 더블탭으로 인식
            touchEvent.preventDefault(); // 기본 동작 방지 (확대 등)
            callback(touchEvent);

            // 초기화
            lastTapTime = 0;
            lastTapTarget = null;
        } else {
            // 첫 번째 탭 기록
            lastTapTime = currentTime;
            lastTapTarget = element;
        }
    });
}

/**
 * 작업 선택 기능을 활성화하고 관련 이벤트 핸들러를 설정합니다.
 * @description 작업 목록과 타임라인의 작업 항목에 클릭, 더블클릭 이벤트를 설정하고,
 *              베이스라인 모드에서의 클릭 처리를 추가합니다.
 *              모바일에서는 더블탭으로 편집 모달을 열 수 있습니다.
 */
function enableTaskSelection(): void {
    // 일반 작업 항목에 대한 이벤트 핸들러 설정
    (taskListPanel as HTMLElement).querySelectorAll('.task-item:not(.task-group)').forEach(item => {
        // 클릭 이벤트: 작업 선택
        item.addEventListener('click', function(this: Element, e: Event) {
            const mouseEvent = e as MouseEvent;
            // 액션 버튼 클릭이 아닌 경우에만 작업 선택
            if (!mouseEvent.target ||
                !(mouseEvent.target as HTMLElement).classList.contains('task-item-action-btn') &&
                !(mouseEvent.target as HTMLElement).closest('.task-item-action-btn')) {
                const taskId: string = (this as HTMLElement).dataset.taskId || '';
                selectTask(taskId, mouseEvent);

                // 선택된 작업의 시작 날짜로 스크롤 (Ctrl/Shift 키 없을 때만)
                if (!mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
                    const selectedTask: Task | undefined = tasks.find(t => t.id === taskId);
                    if (selectedTask && selectedTask.start) {
                        const taskStartDate: Date = new Date(selectedTask.start);
                        scrollToDate(taskStartDate);
                    }
                }
            }
        });

        // 더블클릭 이벤트: 작업 편집 모달 열기 (데스크톱)
        item.addEventListener('dblclick', function(this: Element, e: Event) {
            const mouseEvent = e as MouseEvent;

            // 액션 버튼이 아닌 영역을 더블클릭한 경우에만 편집 모달 열기
            if (!mouseEvent.target ||
                (!(mouseEvent.target as HTMLElement).classList.contains('task-item-action-btn') &&
                !(mouseEvent.target as HTMLElement).closest('.task-item-action-btn'))) {
                const taskId: string = (this as HTMLElement).dataset.taskId || '';
                // 다중 선택 해제 및 해당 항목만 선택
                selectedTaskIds.clear();
                selectedTaskIds.add(taskId);
                lastSelectedTaskId = taskId;
                updateSelectionUI();

                openEditTaskModal(taskId);
                mouseEvent.stopPropagation();
            }
        });

        // 더블탭 이벤트: 작업 편집 모달 열기 (모바일)
        addDoubleTapHandler(item, function(e: TouchEvent) {
            const target = e.target as HTMLElement;

            // 액션 버튼이 아닌 영역을 더블탭한 경우에만 편집 모달 열기
            if (!target.classList.contains('task-item-action-btn') &&
                !target.closest('.task-item-action-btn')) {
                const taskId: string = (item as HTMLElement).dataset.taskId || '';
                openEditTaskModal(taskId);
                e.stopPropagation();
            }
        });
    });
    
    // 타임라인 작업 바에 대한 이벤트 핸들러 설정
    (timelineGrid as HTMLElement).querySelectorAll('.task-bar').forEach(bar => {
        // 클릭 이벤트: 작업 선택
        bar.addEventListener('click', function(this: Element, e: Event) {
            const mouseEvent = e as MouseEvent;
            // 리사이저를 클릭하지 않은 경우에만 작업 선택
            if (!mouseEvent.target || !(mouseEvent.target as HTMLElement).classList.contains('task-bar-resizer')) {
                const taskId: string = (this as HTMLElement).dataset.taskId || '';
                selectTask(taskId, mouseEvent);
                mouseEvent.stopPropagation();
            }
        });

        // 더블클릭 이벤트: 작업 편집 모달 열기 (데스크톱)
        bar.addEventListener('dblclick', function(this: Element, e: Event) {
            const mouseEvent = e as MouseEvent;

            // 리사이저가 아닌 영역을 더블클릭한 경우에만 편집 모달 열기
            if (!mouseEvent.target || !(mouseEvent.target as HTMLElement).classList.contains('task-bar-resizer')) {
                const taskId: string = (this as HTMLElement).dataset.taskId || '';
                // 다중 선택 해제 및 해당 항목만 선택
                selectedTaskIds.clear();
                selectedTaskIds.add(taskId);
                lastSelectedTaskId = taskId;
                updateSelectionUI();

                openEditTaskModal(taskId);
                mouseEvent.stopPropagation();
            }
        });

        // 더블탭 이벤트: 작업 편집 모달 열기 (모바일)
        addDoubleTapHandler(bar, function(e: TouchEvent) {
            const target = e.target as HTMLElement;

            // 리사이저가 아닌 영역을 더블탭한 경우에만 편집 모달 열기
            if (!target.classList.contains('task-bar-resizer')) {
                const taskId: string = (bar as HTMLElement).dataset.taskId || '';
                openEditTaskModal(taskId);
                e.stopPropagation();
            }
        });
    });
    
    // 그룹 항목에 대한 더블클릭 이벤트 핸들러 설정
    (taskListPanel as HTMLElement).querySelectorAll('.task-item.task-group').forEach(groupItem => {
        // 더블클릭 이벤트: 그룹 편집 모달 열기 (데스크톱)
        groupItem.addEventListener('dblclick', function(this: Element, e: Event) {
            const mouseEvent = e as MouseEvent;

            // 토글 버튼이나 액션 버튼이 아닌 영역을 더블클릭한 경우에만 편집 모달 열기
            if (!mouseEvent.target ||
                (!(mouseEvent.target as HTMLElement).classList.contains('group-toggle') &&
                !(mouseEvent.target as HTMLElement).closest('.group-toggle') &&
                !(mouseEvent.target as HTMLElement).classList.contains('task-item-action-btn') &&
                !(mouseEvent.target as HTMLElement).closest('.task-item-action-btn'))) {
                const taskId: string = (this as HTMLElement).dataset.taskId || '';
                // 다중 선택 해제 및 해당 항목만 선택
                selectedTaskIds.clear();
                selectedTaskIds.add(taskId);
                lastSelectedTaskId = taskId;
                updateSelectionUI();

                openEditTaskModal(taskId);
                mouseEvent.stopPropagation();
            }
        });

        // 더블탭 이벤트: 그룹 편집 모달 열기 (모바일)
        addDoubleTapHandler(groupItem, function(e: TouchEvent) {
            const target = e.target as HTMLElement;

            // 토글 버튼이나 액션 버튼이 아닌 영역을 더블탭한 경우에만 편집 모달 열기
            if (!target.classList.contains('group-toggle') &&
                !target.closest('.group-toggle') &&
                !target.classList.contains('task-item-action-btn') &&
                !target.closest('.task-item-action-btn')) {
                const taskId: string = (groupItem as HTMLElement).dataset.taskId || '';
                openEditTaskModal(taskId);
                e.stopPropagation();
            }
        });
    });
    
    // 베이스라인 모드에서의 클릭 이벤트 핸들러 설정
    (timelineGrid as HTMLElement).addEventListener('click', function(e: MouseEvent) {
        // 베이스라인 모드가 아니면 무시
        if (!isBaselineMode) return;
        
        // 작업 바 클릭으로의 이벤트 전파 방지
        e.stopPropagation();
        
        // timelineGrid 컨테이너 기준 클릭 위치 계산
        const headerHeight = 180;
        const clickY = e.clientY - headerHeight;

        // 클릭된 행 인덱스 계산
        const rowIndex = Math.floor(clickY / ROW_HEIGHT);
        
        // 유효한 범위를 결정하기 위해 보이는 작업 목록 가져오기
        const visibleTasks = reorderTasksForHierarchy(tasks).filter(task => {
            const tasksMap = new Map(tasks.map(t => [t.id, t]));
            return isTaskEffectivelyVisible(task.id, tasksMap);
        });
        
        // 스크롤 위치를 포함한 실제 인덱스 계산
        const scrollTop = timelineScrollable.scrollTop;
        const scrolledRows = Math.floor(scrollTop / ROW_HEIGHT);
        const actualRowIndex = scrolledRows + rowIndex;
        
        // 베이스라인 위치는 라인이 표시되는 실제 행 인덱스
        const baselinePos = Math.min(Math.max(0, actualRowIndex), visibleTasks.length);
        
        // 베이스라인 위치에 있는 작업 ID 저장 (존재하는 경우)
        if (baselinePos < visibleTasks.length) {
            baselineTaskId = visibleTasks[baselinePos].id;
        } else {
            baselineTaskId = null; // 마지막 위치의 베이스라인
        }
        
        // 클릭된 위치에 베이스라인 설정
        setBaselinePosition(baselinePos);
        
        // 설정 후 베이스라인 모드 종료
        toggleBaselineMode();
    });
}

/**
 * 그룹 항목에 이벤트 리스너를 추가합니다.
 * @returns {Promise<void>}
 * @description 그룹 토글 버튼과 그룹 항목 자체에 클릭 이벤트를 설정하여
 *              그룹의 접기/펼치기 기능을 구현합니다.
 */
async function addEventListenersToGroupItems(): Promise<void> {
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
    const groupTask: Task | undefined = tasks.find(t => t.id === taskId);
    
    // 그룹이 존재하면 접기/펼치기 상태 토글
    if (groupTask && groupTask.isGroup) {
       groupTask.isCollapsed = !groupTask.isCollapsed;
       updateBaselineAfterGroupToggle(tasks);
       await saveTasksOrder();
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
        const selectedTask: Task | undefined = tasks.find(t => t.id === taskId);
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
    const groupTask: Task | undefined = tasks.find(t => t.id === taskId);
    if (groupTask && groupTask.isGroup) {
       groupTask.isCollapsed = !groupTask.isCollapsed;
       updateBaselineAfterGroupToggle(tasks);
       await saveTasksOrder();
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
async function addEventListenersToTaskActions(): Promise<void> {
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
 * 하위 작업 추가 버튼 클릭 이벤트 핸들러
 * @param {Event} e - 클릭 이벤트
 * @returns {Promise<void>}
 * @description 선택된 그룹이나 작업 아래에 새로운 하위 작업을 추가합니다.
 */
async function addSubTaskBtnClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    mouseEvent.stopPropagation(); // 이벤트 버블링 방지
    
    // 부모 작업 ID 가져오기
    const parentId: string = (this as HTMLElement).dataset.parentId || '';
    const parentTask: Task | undefined = tasks.find(t => t.id === parentId);
    if (!parentTask) return;

    // 새 작업 이름 입력받기
    const newTaskName: string | null = prompt("새 하위 작업의 이름을 입력하세요:", "새 하위 작업");
    if (newTaskName) {
        let startDate: Date, endDate: Date;
        
        // 기본값 설정 가져오기
        const defaultValues = getDefaultValues();
        
        // 시작 및 종료 날짜 설정
        if (parentTask.isGroup) {
            // 그룹의 하위 작업인 경우: 오늘 날짜 또는 타임라인 범위 내 가장 가까운 날짜 사용
            const today: Date = getTodayDate();
            if (isDateInRange(today, currentTimelineStartDate, currentTimelineEndDate)) {
                startDate = today;
            } else {
                startDate = getClosestDateInRange(today, currentTimelineStartDate, currentTimelineEndDate);
            }
            // 설정에서 기본 작업 기간 사용
            endDate = addDaysToDate(startDate, defaultValues.taskDuration - 1);
        } else {
            // 일반 작업의 하위 작업인 경우: 부모 작업과 동일한 기간 사용
            startDate = new Date(parentTask.start || '');
            endDate = new Date(parentTask.end || '');
        }
        
        // 새 하위 작업 생성
        const newTask: Task = {
            id: generateUniqueId(),
            name: newTaskName,
            isGroup: false,
            parentId: parentId,
            start: formatDate(startDate),
            end: formatDate(endDate),
            color: defaultValues.taskColor,
            description: '',
        };
        
        // 부모 작업 바로 다음 위치에 삽입
        const parentIndex: number = tasks.findIndex(t => t.id === parentId);
        let insertAtIndex: number = parentIndex + 1;
        tasks.splice(insertAtIndex, 0, newTask);
        
        // 변경사항 저장 및 UI 업데이트
        await saveTasksOrder();
        renderGantt();
    }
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
    
    // 새 그룹 이름 입력받기
    const newGroupName: string | null = prompt("새 하위 그룹의 이름을 입력하세요:", "새 하위 그룹");
    if (newGroupName) {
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
        const parentIndex: number = tasks.findIndex(t => t.id === parentId);
        let insertAtIndex: number = parentIndex + 1;
        tasks.splice(insertAtIndex, 0, newGroup);
        
        // 변경사항 저장 및 UI 업데이트
        await saveTasksOrder();
        renderGantt();
    }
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
async function addTask(parentId: string | null = null, type: 'task' | 'group' = 'task', name: string | null = null): Promise<void> {
    // 편집 잠금 상태 확인
    if (isEditLocked) {
        alert('🔒 편집하려면 잠금을 해제하세요');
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
    const taskName: string = name || (type === 'task' ? '새 작업' : '새 그룹');

    // 새 작업/그룹 객체 생성
    const newTask: Task = {
        id: generateUniqueId(),
        name: taskName,
        isGroup: type === 'group',
        parentId: parentId,
        description: '',
        color: type === 'task' ? defaultValues.taskColor : defaultValues.groupColor,
    };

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
        const parentIndex: number = tasks.findIndex(t => t.id === parentId);
        if (parentIndex !== -1) {
            let insertAtIndex: number = parentIndex + 1;
            tasks.splice(insertAtIndex, 0, newTask);
        } else {
            tasks.unshift(newTask);
        }
    } else {
        // 부모가 없는 경우: 베이스라인 위치 확인
        if (baselineTaskId !== null || (baselinePosition !== null && baselinePosition >= 0)) {
            if (baselineTaskId) {
                // 베이스라인 작업이 지정된 경우: 해당 작업 위치에 삽입
                const baselineTaskIndex = tasks.findIndex(t => t.id === baselineTaskId);
                if (baselineTaskIndex !== -1) {
                    tasks.splice(baselineTaskIndex, 0, newTask);
                } else {
                    // 베이스라인 작업을 찾을 수 없는 경우: 맨 끝에 추가
                    tasks.push(newTask);
                }
            } else {
                // 베이스라인 위치만 있는 경우: 맨 끝에 추가
                tasks.push(newTask);
            }
        } else {
            // 베이스라인이 없는 경우: 맨 위에 추가
            tasks.unshift(newTask);
        }
    }
    // 변경사항 저장 및 UI 업데이트
    await saveTasksOrder();
    renderGantt();

    // 실시간 동기화: 작업 생성 이벤트 브로드캐스트
    if (typeof broadcastTaskChange === 'function') {
        broadcastTaskChange('created', newTask);
    }
}

/**
 * 특정 부모 아래에 하위 작업을 추가합니다.
 * @param {string} parentId - 부모 작업/그룹의 ID
 * @param {string} subTaskName - 하위 작업의 이름
 * @returns {Promise<void>}
 * @description 부모가 그룹인 경우 현재 날짜를, 일반 작업인 경우 부모의 기간을 사용합니다.
 */
async function addSubTask(parentId: string, subTaskName: string = '새 하위 작업'): Promise<void> {
    // 부모 ID 검증
    if (!parentId) {
        console.error("Parent ID is required to add a subtask.");
        return;
    }
    
    // 부모 작업 찾기
    const parentTask: Task | undefined = tasks.find(t => t.id === parentId);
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

    // 부모 바로 다음 위치에 삽입
    const parentIndex: number = tasks.findIndex(t => t.id === parentId);
    if (parentIndex !== -1) {
        let insertAtIndex: number = parentIndex + 1;
        tasks.splice(insertAtIndex, 0, newSubTask);
        
        // 변경사항 저장 및 UI 업데이트
        await saveTasksOrder();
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
function toggleGroupColorMode(): void {
    // 그룹 색상 사용 모드 토글
    useGroupColorForChildTasks = !useGroupColorForChildTasks;
    
    // 변경사항을 반영하여 작업 다시 렌더링
    renderVisibleTasks();
}