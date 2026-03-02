import type { Task } from './types';
import { state, DAY_WIDTH, ROW_HEIGHT } from './config';
import { formatDate, dateDiffInDays, addDaysToDate, reorderTasksForHierarchy, isTaskEffectivelyVisible, getBlockToMove, getTaskMovementBoundaries, getActualIndexInTasksArray, moveGroupAndChildren, updateAllGroupDates, collectDescendantIds } from './utils';
import { markDirtyTask, markDirtyReorder, saveTagGroupReorder } from './data';
import { renderGantt, renderVisibleTasks, taskListScrollable, timelineScrollable, timelineContentWrapper } from './render';
import { selectTask } from './tasks';

import { FRAME_THROTTLE_MS, MIN_DRAG_DISTANCE } from './constants';
import { canEditTask } from './permissions';

/* ===================================
 * 유틸리티 함수 섹션
 * ===================================
 * 드래그 앤 드롭 기능에서 공통으로 사용되는 유틸리티 함수들
 */

/**
 * 함수 호출을 제한하여 성능을 최적화하는 스로틀 함수
 * @param func - 스로틀링할 함수
 * @param limit - 함수 호출 간격(밀리초)
 * @returns 스로틀링된 함수
 * @description 지정된 시간 간격 내에 여러 번 호출되어도 한 번만 실행되도록 제한합니다.
 *              드래그 이벤트처럼 빈번하게 발생하는 이벤트의 성능 최적화에 사용됩니다.
 */
export function throttle<T extends any[]>(func: (...args: T) => void, limit: number): (...args: T) => void {
    let inThrottle: boolean;
    return function(this: any, ...args: T) {
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/* ===================================
 * 타임라인 드래그 앤 드롭 섹션
 * ===================================
 * 간트 차트의 타임라인 영역에서 작업 바를 수평으로 이동시키는 기능
 * - 작업의 시작/종료 날짜 변경
 * - 그룹 전체 이동 지원
 * - 최소 드래그 거리 검증
 */

/**
 * 타임라인에서 작업 바의 드래그 앤 드롭 기능을 활성화
 * @description 작업 바를 드래그하여 시작/종료 날짜를 변경하고,
 *              수직 위치도 함께 변경하여 작업 순서를 재배열할 수 있습니다.
 */
export function enableTimeLineDragAndDrop(): void {
    // 모든 작업 바 요소들을 선택
    const taskBars: NodeListOf<Element> = document.querySelectorAll('.task-bar');

    // 드래그 상태 관리 변수들
    let dragClone: HTMLElement | null = null;              // 드래그 중인 작업 바의 복제본
    let originalTaskElement: HTMLElement | null = null;    // 원본 작업 바 요소
    let originalTaskDataRef: Task | null = null;           // 원본 작업 데이터
    let originalTaskId: string | null = null;              // 원본 작업 ID
    let taskDurationDays: number = 0;                      // 작업 기간(일 단위)
    let cloneOffsetX: number = 0;                          // 마우스 위치와 클론 요소 간 X 오프셋
    let cloneOffsetY: number = 0;                          // 마우스 위치와 클론 요소 간 Y 오프셋
    let initialMouseDownX: number = 0;                     // 마우스 다운 시작 X 좌표
    let initialMouseDownY: number = 0;                     // 마우스 다운 시작 Y 좌표
    let timelineContentRect: DOMRect | null = null;        // 타임라인 컨텐츠 영역의 위치/크기 캐시

    // 각 작업 바에 마우스 다운 이벤트 리스너 등록
    taskBars.forEach(bar => {
        bar.addEventListener('mousedown', (e: Event) => {
            const mouseEvent = e as MouseEvent;
            const target = mouseEvent.target as HTMLElement;
            const taskId: string = target.dataset.taskId || '';

            // 리사이저 핸들을 클릭한 경우 드래그 시작하지 않음
            if (target.classList.contains('task-bar-resizer')) {
                return;
            }

            // 드래그할 작업 정보 저장
            originalTaskId = taskId;
            originalTaskDataRef = state.tasks.find(t => t.id === taskId) || null;
            if (!originalTaskDataRef) return;

            // 기본 동작 방지
            mouseEvent.preventDefault();

            // Ctrl/Shift가 눌려있지 않고, 선택되지 않은 항목이면 단일 선택
            // Ctrl/Shift는 click 이벤트에서 처리하여 중복 호출 방지
            if (!state.selectedTaskIds.has(taskId) &&
                !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
                selectTask(taskId, mouseEvent);
            }

            // 편집 불가 태스크는 드래그 시작하지 않음
            {
                const dragTask = state.tasks.find(t => t.id === taskId);
                if (!dragTask || !canEditTask(dragTask)) {
                    return;
                }
            }

            // 클릭한 작업이 선택된 항목이 아니면 드래그하지 않음 (다중 선택 지원)
            if (!state.selectedTaskIds.has(taskId)) {
                return;
            }

            // 초기 마우스 위치 저장 (최소 드래그 거리 계산용)
            initialMouseDownX = mouseEvent.clientX;
            initialMouseDownY = mouseEvent.clientY;

            // 작업 정보 초기화
            originalTaskElement = target;
            taskDurationDays = dateDiffInDays(new Date(originalTaskDataRef.start || ''), new Date(originalTaskDataRef.end || '')) + 1;
            if (taskDurationDays < 1) taskDurationDays = 1;

            // 타임라인 영역 정보 캐시 (성능 최적화)
            timelineContentRect = timelineContentWrapper.getBoundingClientRect();

            // 드래그 클론 요소 생성 및 스타일 설정
            dragClone = originalTaskElement.cloneNode(true) as HTMLElement;
            dragClone.classList.remove('task-bar');
            dragClone.classList.add('task-bar-clone');

            // 원본 요소의 크기와 위치 정보 가져오기
            const originalRect: DOMRect = originalTaskElement.getBoundingClientRect();
            dragClone.style.width = originalRect.width + 'px';

            // 마우스 위치와 요소 간의 오프셋 계산
            cloneOffsetX = mouseEvent.clientX - originalRect.left;
            cloneOffsetY = mouseEvent.clientY - originalRect.top;

            // 클론 요소의 초기 위치 설정
            dragClone.style.left = (mouseEvent.clientX - cloneOffsetX) + 'px';
            dragClone.style.top = (mouseEvent.clientY - cloneOffsetY) + 'px';

            // DOM에 클론 추가 및 이벤트 리스너 등록
            document.body.appendChild(dragClone);
            document.addEventListener('mousemove', throttledTimeLineMouseMove);
            document.addEventListener('mouseup', onTimeLineMouseUp);
        });
    });

    // 마우스 이동 이벤트를 60fps로 제한
    const throttledTimeLineMouseMove = throttle(onTimeLineMouseMove, FRAME_THROTTLE_MS);

    /**
     * 타임라인 드래그 중 마우스 이동 처리
     * @param e - 마우스 이벤트
     * @description 드래그 클론 요소의 위치를 마우스 위치에 따라 업데이트합니다.
     */
    function onTimeLineMouseMove(e: MouseEvent): void {
        if (!dragClone) return;

        // 클론 요소의 위치를 마우스 위치에 맞춰 업데이트
        dragClone.style.left = (e.clientX - cloneOffsetX) + 'px';
        dragClone.style.top = (e.clientY - cloneOffsetY) + 'px';
    }

    /**
     * 타임라인 드래그 종료 처리
     * @param e - 마우스 업 이벤트
     * @description 드래그가 종료되면 작업의 새로운 위치를 계산하고 데이터를 업데이트합니다.
     */
    function onTimeLineMouseUp(e: MouseEvent): void {
        // 유효성 검사
        if (!dragClone || !originalTaskDataRef) {
            cleanupTimeLineDrag();
            return;
        }

        // 마우스 이동 거리 계산
        const mouseUpX: number = e.clientX;
        const mouseUpY: number = e.clientY;
        const movedDistance: number = Math.sqrt(Math.pow(mouseUpX - initialMouseDownX, 2) + Math.pow(mouseUpY - initialMouseDownY, 2));

        // 드래그 클론 제거 및 이벤트 리스너 해제
        document.body.removeChild(dragClone);
        dragClone = null;

        document.removeEventListener('mousemove', throttledTimeLineMouseMove);
        document.removeEventListener('mouseup', onTimeLineMouseUp);

        // 최소 드래그 거리 미달 시 클릭으로 처리
        if (movedDistance < MIN_DRAG_DISTANCE) {
            cleanupTimeLineDrag();
            return;
        }

        // 타임라인 영역 정보 확인
        if (!timelineContentRect) {
            timelineContentRect = timelineContentWrapper.getBoundingClientRect();
        }

        // 새로운 날짜 위치 계산
        const cloneLeftRelativeToTimelineContent: number = (mouseUpX - cloneOffsetX) - timelineContentRect.left;
        let newDaysOffset: number = Math.round(cloneLeftRelativeToTimelineContent / DAY_WIDTH);

        // 날짜 범위 제한 적용
        const maxPossibleOffset: number = state.datesInRange.length > 0 ? state.datesInRange.length - Math.max(1, taskDurationDays) : 0;
        newDaysOffset = Math.max(0, Math.min(newDaysOffset, maxPossibleOffset));
        if (state.datesInRange.length === 0 && newDaysOffset > 0) newDaysOffset = 0;

        // 새로운 시작/종료 날짜 계산
        const newStartDate: Date = addDaysToDate(new Date(state.timelineStartDate), newDaysOffset);
        const newEndDate: Date = addDaysToDate(new Date(newStartDate), Math.max(1, taskDurationDays) - 1);

        // 작업 데이터 업데이트
        const taskIndex: number = state.tasks.findIndex(t => t.id === originalTaskId);
        if (taskIndex !== -1) {
            const task = state.tasks[taskIndex];
            const oldStartDate = new Date(task.start || '');
            const daysDelta = dateDiffInDays(oldStartDate, newStartDate);

            // 다중 선택된 항목들을 모두 이동
            const selectedIds = Array.from(state.selectedTaskIds);
            const movedTaskIds = new Set<string>(); // 이미 이동된 작업 추적

            selectedIds.forEach(taskId => {
                if (movedTaskIds.has(taskId)) return; // 이미 이동한 작업은 스킵

                const selectedTask = state.tasks.find(t => t.id === taskId);
                if (!selectedTask || !selectedTask.start) return;

                if (selectedTask.isGroup) {
                    // 그룹인 경우: 그룹과 모든 하위 작업을 함께 이동
                    moveGroupAndChildren(selectedTask.id, daysDelta, state.tasks);
                    // 하위 작업 ID들을 movedTaskIds에 추가
                    const addDescendants = (parentId: string) => {
                        movedTaskIds.add(parentId);
                        state.tasks.forEach(t => {
                            if (t.parentId === parentId) {
                                addDescendants(t.id);
                            }
                        });
                    };
                    addDescendants(selectedTask.id);
                } else {
                    // 일반 작업인 경우: 해당 작업만 이동
                    const taskOldStart = new Date(selectedTask.start);
                    const taskNewStart = addDaysToDate(taskOldStart, daysDelta);
                    const taskOldEnd = new Date(selectedTask.end || selectedTask.start);
                    const taskNewEnd = addDaysToDate(taskOldEnd, daysDelta);

                    selectedTask.start = formatDate(taskNewStart);
                    selectedTask.end = formatDate(taskNewEnd);
                    movedTaskIds.add(taskId);
                }
            });

            // 모든 그룹 날짜 업데이트
            updateAllGroupDates(state.tasks);

            // 수직 위치 변경 확인 (작업 순서 재배열)
            const mouseYRelativeToTaskList: number = mouseUpY - taskListScrollable.getBoundingClientRect().top + taskListScrollable.scrollTop;
            const newTaskIndex: number = Math.floor(mouseYRelativeToTaskList / ROW_HEIGHT);

            let positionChanged: boolean = false;

            // 유효한 새 위치이고 실제로 위치가 변경된 경우
            if (newTaskIndex >= 0 && newTaskIndex < state.visibleTasksCache.length &&
                Math.abs(newTaskIndex - parseInt((originalTaskElement as HTMLElement).dataset.taskIndex || '0')) > 0) {

                // 대상 작업 정보 가져오기
                const targetTask: Task = state.visibleTasksCache[newTaskIndex];
                const movedTask: Task = state.tasks.splice(taskIndex, 1)[0];

                // 자기 자신을 부모로 설정하지 않도록 검증
                if (targetTask.parentId === movedTask.id) {
                    console.warn(`Cannot set task "${movedTask.name}" as parent of itself`);
                    // 원래 위치로 되돌리기
                    state.tasks.splice(taskIndex, 0, movedTask);
                    cleanupTimeLineDrag();
                    return;
                }

                // 순환 참조 방지: 이동하려는 작업이 그룹인 경우,
                // 대상 위치가 해당 그룹의 하위 작업인지 확인
                if (movedTask.isGroup) {
                    let currentParentId = targetTask.parentId;
                    while (currentParentId) {
                        if (currentParentId === movedTask.id) {
                            console.warn(`Cannot move group "${movedTask.name}" into its own subtree`);
                            // 원래 위치로 되돌리기
                            state.tasks.splice(taskIndex, 0, movedTask);
                            cleanupTimeLineDrag();
                            return;
                        }
                        const parentTask = state.tasks.find(t => t.id === currentParentId);
                        currentParentId = parentTask?.parentId || null;
                    }
                }

                // 이동한 작업의 부모 ID를 대상 작업과 동일하게 설정
                movedTask.parentId = targetTask.parentId;

                // 대상 위치에 작업 삽입
                const targetIndex: number = state.tasks.findIndex(t => t.id === targetTask.id);
                state.tasks.splice(targetIndex, 0, movedTask);

                // 계층 구조에 맞게 작업 순서 재정렬
                state.tasks = reorderTasksForHierarchy(state.tasks);
                positionChanged = true;
            }

            // 변경사항 저장
            selectedIds.forEach(id => markDirtyTask(id));
            if (positionChanged) markDirtyReorder();

            // 위치가 변경된 경우 전체 렌더링, 날짜만 변경된 경우 가시 영역만 렌더링
            if (positionChanged) {
                renderGantt();
            } else {
                renderVisibleTasks();
            }
        }

        // 정리 작업 수행
        cleanupTimeLineDrag();
    }

    /**
     * 타임라인 드래그 관련 리소스 정리
     * @description 드래그 종료 후 또는 취소 시 모든 임시 요소와 이벤트 리스너를 정리합니다.
     */
    function cleanupTimeLineDrag(): void {
        // 드래그 클론 요소 제거
        if (dragClone) document.body.removeChild(dragClone);

        // 상태 변수 초기화
        dragClone = null;
        originalTaskDataRef = null;
        originalTaskId = null;
        timelineContentRect = null;

        // 이벤트 리스너 제거
        document.removeEventListener('mousemove', throttledTimeLineMouseMove);
        document.removeEventListener('mouseup', onTimeLineMouseUp);
    }
}

/* ===================================
 * 작업 목록 드래그 앤 드롭 섹션
 * ===================================
 * 작업 목록에서 작업을 수직으로 드래그하여 순서를 재배열하는 기능
 * - 작업 계층 구조 변경
 * - 자동 스크롤 지원
 * - 드롭 대상 시각적 피드백
 * - 성능 최적화 (캐싱, 스로틀링)
 */

/**
 * 작업 목록에서 드래그 앤 드롭 기능을 활성화
 * @description 작업을 드래그하여 순서를 변경하고, 그룹 내외로 이동시킬 수 있습니다.
 */
export function enableTaskListDragAndDrop(): void {
    // 모든 작업 아이템 요소들을 선택
    const taskItems: NodeListOf<Element> = taskListScrollable.querySelectorAll('.task-item');

    // 드래그 상태 관리 변수들
    let dragItemClone: HTMLElement | null = null;          // 드래그 중인 아이템의 복제본
    let originalListItemElement: HTMLElement | null = null; // 원본 작업 아이템 요소
    let originalTaskDataRef: Task | null = null;           // 원본 작업 데이터
    let originalTaskId: string | null = null;              // 원본 작업 ID
    let originalTaskIndex: number = -1;                    // 원본 작업의 인덱스
    let cloneOffsetY: number = 0;                          // 마우스와 클론 요소 간 Y 오프셋
    let scrollInterval: number | null = null;              // 자동 스크롤 인터벌 ID
    let lastFrameTime: number = 0;                         // 마지막 프레임 시간 (성능 최적화용)
    let isFirstDragMove: boolean = true;                   // 첫 번째 드래그 이동 여부

    // 자동 스크롤 설정 상수
    const SCROLL_THRESHOLD: number = 50;   // 자동 스크롤이 시작되는 경계 영역 크기(픽셀)
    const SCROLL_SPEED: number = 10;       // 자동 스크롤 속도

    // 드롭 대상 관리 변수들
    let currentDropTarget: HTMLElement | null = null;      // 현재 드롭 대상 요소
    let currentDropPosition: string | null = null;         // 드롭 위치 (top/middle/bottom)

    // 성능 최적화를 위한 캐시 변수들
    let taskListScrollableRect: DOMRect | null = null;     // 작업 목록 영역 정보 캐시
    let cachedVisibleTasks: Task[] = [];                   // 가시 영역 작업 캐시
    let cachedTaskElements: { [key: string]: HTMLElement } = {};  // 작업 요소 캐시
    let tasksIdMap: Map<string, number> = new Map();       // 작업 ID -> 인덱스 매핑
    let renderedTasksMap: Map<string, { top: number; height: number; index: number }> = new Map(); // 렌더링된 작업 정보 캐시

    // 각 작업 아이템에 마우스 다운 이벤트 리스너 등록
    taskItems.forEach(item => {
        item.addEventListener('mousedown', onTaskItemMouseDown);
    });

    /**
     * 작업 아이템 마우스 다운 이벤트 처리
     * @param e - 마우스 다운 이벤트
     * @description 드래그 시작을 처리하고 필요한 초기화 작업을 수행합니다.
     */
    function onTaskItemMouseDown(this: Element, e: Event): void {
        const mouseEvent = e as MouseEvent;
        const target = mouseEvent.target as HTMLElement;

        // 그룹 토글 버튼이나 액션 버튼 클릭 시 드래그 시작하지 않음
        if (target.classList.contains('group-toggle') ||
            target.closest('.group-toggle') ||
            target.classList.contains('task-item-action-btn') ||
            target.closest('.task-item-action-btn')) {
            return;
        }

        // 드래그할 작업 정보 저장
        const taskId: string = (this as HTMLElement).dataset.taskId || '';
        originalTaskId = taskId;

        // 원본 작업 인덱스 저장
        originalTaskIndex = parseInt((this as HTMLElement).dataset.taskIndex || '-1');

        // 작업 ID -> 인덱스 매핑 초기화 (최초 1회만)
        if (tasksIdMap.size === 0) {
            state.tasks.forEach((task, index) => {
                tasksIdMap.set(task.id, index);
            });
        }

        // 작업 데이터 확인
        const taskIndex: number | undefined = tasksIdMap.get(taskId);
        if (taskIndex === undefined) return;

        originalTaskDataRef = state.tasks[taskIndex];
        if (!originalTaskDataRef) return;

        // 기본 동작 방지 및 초기화
        mouseEvent.preventDefault();
        originalListItemElement = this as HTMLElement;

        // Ctrl/Shift가 눌려있지 않고, 선택되지 않은 항목이면 단일 선택
        // Ctrl/Shift는 click 이벤트에서 처리하여 중복 호출 방지
        if (!state.selectedTaskIds.has(taskId) &&
            !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
            selectTask(taskId, mouseEvent);
        }

        // 편집 불가 태스크는 드래그 시작하지 않음
        {
            const dragTask = state.tasks.find(t => t.id === taskId);
            if (!dragTask || !canEditTask(dragTask)) {
                return;
            }
        }

        // 클릭한 작업이 선택된 항목이 아니면 드래그하지 않음 (다중 선택 지원)
        if (!state.selectedTaskIds.has(taskId)) {
            return;
        }

        // 드래그 준비
        isFirstDragMove = true;
        prepareDragCache();

        // 드래그 클론 생성
        createDragClone(mouseEvent);

        // 이벤트 리스너 등록
        document.addEventListener('mousemove', onTaskListItemMove);
        document.addEventListener('mouseup', onTaskListItemUp);
    }

    /**
     * 드래그 작업을 위한 캐시 준비
     * @description 성능 최적화를 위해 필요한 DOM 정보를 미리 캐싱합니다.
     */
    function prepareDragCache(): void {
        // 작업 목록 영역 정보 캐시
        taskListScrollableRect = taskListScrollable.getBoundingClientRect();

        // 가시 영역 작업 목록 복사
        cachedVisibleTasks = [...state.visibleTasksCache];

        // 작업 요소 캐시 초기화
        cachedTaskElements = {};
        renderedTasksMap.clear();

        // 모든 작업 아이템 요소의 정보를 캐싱
        const elements: NodeListOf<Element> = taskListScrollable.querySelectorAll('.task-item');
        elements.forEach(el => {
            const taskId: string = (el as HTMLElement).dataset.taskId || '';
            if (taskId) {
                // 요소 참조 캐싱
                cachedTaskElements[taskId] = el as HTMLElement;

                // 요소의 위치와 크기 정보 캐싱
                const rect: DOMRect = el.getBoundingClientRect();
                renderedTasksMap.set(taskId, {
                    top: rect.top,
                    height: rect.height,
                    index: parseInt((el as HTMLElement).dataset.taskIndex || '0')
                });
            }
        });
    }

    /**
     * 드래그 클론 요소 생성
     * @param e - 마우스 이벤트
     * @description 원본 요소의 복제본을 생성하여 드래그 시각화에 사용합니다.
     */
    function createDragClone(e: MouseEvent): void {
        if (!originalListItemElement) return;

        // 원본 요소 복제
        dragItemClone = originalListItemElement.cloneNode(true) as HTMLElement;
        dragItemClone.classList.add('task-item-clone');
        dragItemClone.style.display = '';

        // 원본 요소의 위치와 크기 정보 가져오기
        const originalRect: DOMRect = originalListItemElement.getBoundingClientRect();
        cloneOffsetY = e.clientY - originalRect.top;

        // 클론 요소 스타일 설정
        dragItemClone.style.left = originalRect.left + 'px';
        dragItemClone.style.top = (e.clientY - cloneOffsetY) + 'px';
        dragItemClone.style.width = originalRect.width + 'px';

        // GPU 가속을 위한 성능 최적화 설정
        dragItemClone.style.transform = 'translateZ(0)';
        dragItemClone.style.willChange = 'transform';

        // DOM에 클론 추가
        document.body.appendChild(dragItemClone);
    }

    /**
     * 작업 아이템 드래그 중 마우스 이동 처리
     * @param e - 마우스 이동 이벤트
     * @description 클론 위치 업데이트, 자동 스크롤, 드롭 대상 표시를 처리합니다.
     */
    function onTaskListItemMove(e: Event): void {
        const mouseEvent = e as MouseEvent;

        // 첫 번째 이동 플래그 해제
        if (isFirstDragMove) {
            isFirstDragMove = false;
        }

        // 프레임 레이트 제한 (60fps)
        const now: number = performance.now();
        if (now - lastFrameTime >= FRAME_THROTTLE_MS) {
            lastFrameTime = now;

            // 드래그 클론 위치 업데이트
            if (dragItemClone) {
                const y: number = mouseEvent.clientY - cloneOffsetY;
                dragItemClone.style.transform = `translate3d(0, ${y - dragItemClone.offsetTop}px, 0)`;
                dragItemClone.style.top = y + 'px';
            }

            // 자동 스크롤 처리
            handleAutoScroll(mouseEvent);

            // 드롭 대상 업데이트
            updateDropTargets(mouseEvent);
        }

        // 기본 동작 방지
        mouseEvent.preventDefault();
    }

    /**
     * 자동 스크롤 처리
     * @param e - 마우스 이벤트
     * @description 마우스가 스크롤 영역 경계에 가까워지면 자동으로 스크롤합니다.
     */
    function handleAutoScroll(e: MouseEvent): void {
        // 스크롤 영역 정보 확인
        if (!taskListScrollableRect) {
            taskListScrollableRect = taskListScrollable.getBoundingClientRect();
        }

        // 마우스의 스크롤 영역 내 상대 위치 계산
        const mouseYRelativeToScrollable: number = e.clientY - taskListScrollableRect.top;

        // 기존 스크롤 인터벌 정리
        if (scrollInterval) {
            clearInterval(scrollInterval);
            scrollInterval = null;
        }

        // 상단 경계 근처에서 위로 스크롤
        if (mouseYRelativeToScrollable < SCROLL_THRESHOLD) {
            // 경계에 가까울수록 스크롤 속도 증가
            const speed: number = Math.max(1, Math.round(SCROLL_SPEED * (1 - mouseYRelativeToScrollable / SCROLL_THRESHOLD)));

            scrollInterval = window.setInterval(() => {
                const newScrollTop: number = Math.max(0, taskListScrollable.scrollTop - speed);
                if (newScrollTop !== taskListScrollable.scrollTop) {
                    // 작업 목록과 타임라인 동기화 스크롤
                    taskListScrollable.scrollTop = newScrollTop;
                    timelineScrollable.scrollTop = newScrollTop;

                    // 큰 스크롤 변화 시 캐시 업데이트
                    if (Math.abs(taskListScrollable.scrollTop - newScrollTop) > ROW_HEIGHT * 5) {
                        prepareDragCache();
                    }

                    // 드롭 대상 업데이트
                    updateDropTargets(e);
                } else {
                    clearInterval(scrollInterval!);
                    scrollInterval = null;
                }
            }, 16);
        }
        // 하단 경계 근처에서 아래로 스크롤
        else if (mouseYRelativeToScrollable > taskListScrollableRect.height - SCROLL_THRESHOLD) {
            // 경계에 가까울수록 스크롤 속도 증가
            const fromBottom: number = taskListScrollableRect.height - mouseYRelativeToScrollable;
            const speed: number = Math.max(1, Math.round(SCROLL_SPEED * (1 - fromBottom / SCROLL_THRESHOLD)));

            scrollInterval = window.setInterval(() => {
                const maxScrollTop: number = taskListScrollable.scrollHeight - taskListScrollable.clientHeight;
                const newScrollTop: number = Math.min(maxScrollTop, taskListScrollable.scrollTop + speed);
                if (newScrollTop !== taskListScrollable.scrollTop) {
                    // 작업 목록과 타임라인 동기화 스크롤
                    taskListScrollable.scrollTop = newScrollTop;
                    timelineScrollable.scrollTop = newScrollTop;

                    // 큰 스크롤 변화 시 캐시 업데이트
                    if (Math.abs(taskListScrollable.scrollTop - newScrollTop) > ROW_HEIGHT * 5) {
                        prepareDragCache();
                    }

                    // 드롭 대상 업데이트
                    updateDropTargets(e);
                } else {
                    clearInterval(scrollInterval!);
                    scrollInterval = null;
                }
            }, 16);
        }
    }

    /**
     * 드롭 대상 업데이트
     * @param e - 마우스 이벤트
     * @description 현재 마우스 위치에 따라 드롭 가능한 위치를 시각적으로 표시합니다.
     */
    function updateDropTargets(e: MouseEvent): void {
        // 이전 드롭 대상 표시 제거
        if (currentDropTarget && currentDropPosition) {
            currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
            currentDropTarget = null;
            currentDropPosition = null;
        }

        // 스크롤 영역 정보 확인
        if (!taskListScrollableRect) {
            taskListScrollableRect = taskListScrollable.getBoundingClientRect();
        }

        // 스크롤을 고려한 마우스 Y 위치 계산
        const mouseYWithScroll: number = e.clientY - taskListScrollableRect.top + taskListScrollable.scrollTop;

        // 마우스 위치에 있는 작업 찾기
        let targetTask: Task | null = null;
        let targetElement: HTMLElement | null = null;
        let relativePosition: number = 0;

        for (let i = 0; i < cachedVisibleTasks.length; i++) {
            const task: Task = cachedVisibleTasks[i];
            const taskInfo = renderedTasksMap.get(task.id);

            if (taskInfo) {
                // 작업 요소의 화면상 위치 계산
                const taskTop: number = taskListScrollableRect.top + (i * ROW_HEIGHT) - taskListScrollable.scrollTop;
                const taskBottom: number = taskTop + ROW_HEIGHT;

                // 마우스가 현재 작업 영역 내에 있는지 확인
                if (e.clientY >= taskTop && e.clientY <= taskBottom) {
                    targetTask = task;
                    targetElement = cachedTaskElements[task.id];
                    relativePosition = (e.clientY - taskTop) / ROW_HEIGHT;
                    break;
                }
            }
        }

        // 유효한 드롭 대상인 경우 위치 결정 및 표시
        if (targetElement && targetTask && targetElement !== originalListItemElement) {
            if (targetElement.classList.contains('task-group')) {
                // 그룹인 경우: 상단(이전), 중간(내부), 하단(다음) 구분
                if (relativePosition < 0.3) {
                    currentDropPosition = 'top';    // 그룹 이전에 삽입
                } else if (relativePosition > 0.7) {
                    currentDropPosition = 'bottom'; // 그룹 다음에 삽입
                } else {
                    currentDropPosition = 'middle'; // 그룹 내부에 삽입 (자식으로)
                }
            } else {
                // 일반 작업인 경우: 상단(이전), 하단(다음) 구분
                if (relativePosition < 0.5) {
                    currentDropPosition = 'top';    // 작업 이전에 삽입
                } else {
                    currentDropPosition = 'bottom'; // 작업 다음에 삽입
                }
            }

            // 드롭 대상 시각적 표시 추가
            currentDropTarget = targetElement;
            currentDropTarget.classList.add(`drop-target-${currentDropPosition}`);
        }
    }

    /**
     * 작업 아이템 드래그 종료 처리
     * @param e - 마우스 업 이벤트
     * @description 드래그가 종료되면 작업의 새로운 위치를 계산하고 계층 구조를 업데이트합니다.
     */
    async function onTaskListItemUp(e: Event): Promise<void> {
        const mouseEvent = e as MouseEvent;

        // 자동 스크롤 정지
        if (scrollInterval) {
            clearInterval(scrollInterval);
            scrollInterval = null;
        }

        // 유효성 검사
        if (!dragItemClone || !originalTaskDataRef) {
            cleanupTaskListDrag();
            return;
        }

        // 드래그 클론 제거 및 이벤트 리스너 해제
        document.body.removeChild(dragItemClone);
        dragItemClone = null;
        document.removeEventListener('mousemove', onTaskListItemMove);
        document.removeEventListener('mouseup', onTaskListItemUp);

        // 드롭 대상 정보 수집
        let targetTaskId: string | null = null;
        let targetPosition: string | null = null;

        if (currentDropTarget && currentDropPosition) {
            targetTaskId = currentDropTarget.dataset.taskId || null;
            targetPosition = currentDropPosition;
            currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
        }

        // 유효한 드롭 위치인 경우 작업 이동 처리
        if (targetTaskId && targetPosition) {
            const selectedIds = Array.from(state.selectedTaskIds);

            // 드롭 대상이 선택된 항목 중 하나인 경우 이동하지 않음
            if (selectedIds.includes(targetTaskId)) {
                cleanupTaskListDrag();
                return;
            }

            // 대상 인덱스 확인
            const targetIndex: number | undefined = tasksIdMap.get(targetTaskId);
            if (targetIndex === undefined) {
                cleanupTaskListDrag();
                return;
            }

            const targetTask: Task = state.tasks[targetIndex];
            if (!targetTask) {
                cleanupTaskListDrag();
                return;
            }

            // 선택된 작업들을 배열에서 제거 (역순으로 제거하여 인덱스 꼬임 방지)
            const movedTasks: Task[] = [];
            const selectedIndices: number[] = selectedIds
                .map(id => tasksIdMap.get(id))
                .filter((idx): idx is number => idx !== undefined)
                .sort((a, b) => b - a); // 역순 정렬

            // 선택된 작업들을 배열에서 제거
            selectedIndices.forEach(idx => {
                const task = state.tasks[idx];
                if (task) {
                    movedTasks.unshift(task); // 정순으로 저장
                    state.tasks.splice(idx, 1);
                }
            });

            if (movedTasks.length === 0) {
                cleanupTaskListDrag();
                return;
            }

            // 대상 작업의 새 인덱스 찾기 (제거 후)
            let newTargetIndex = state.tasks.findIndex(t => t.id === targetTaskId);
            if (newTargetIndex === -1) {
                // 대상을 찾을 수 없으면 원위치 복원
                state.tasks.push(...movedTasks);
                cleanupTaskListDrag();
                return;
            }

            // 드롭 위치에 따라 삽입 위치와 부모 ID 결정
            let insertIndex: number = newTargetIndex;
            let newParentId: string | null = null;

            if (targetPosition === 'middle' && targetTask.isGroup) {
                // 그룹 내부로 이동 (자식이 됨)
                newParentId = targetTaskId;
                insertIndex = newTargetIndex + 1;
            } else if (targetPosition === 'top') {
                // 대상 작업 이전에 삽입 (같은 레벨)
                newParentId = targetTask.parentId;
                insertIndex = newTargetIndex;
            } else {
                // 대상 작업 다음에 삽입 (같은 레벨)
                newParentId = targetTask.parentId;
                insertIndex = newTargetIndex + 1;
            }

            // 이동된 작업들의 부모 ID 업데이트
            movedTasks.forEach(task => {
                task.parentId = newParentId;
            });

            // 새 위치에 작업들 삽입
            state.tasks.splice(insertIndex, 0, ...movedTasks);

            // 계층 구조에 맞게 작업 순서 재정렬
            state.tasks = reorderTasksForHierarchy(state.tasks);

            // ID 매핑 캐시 초기화
            tasksIdMap.clear();

            // 변경사항 저장 및 화면 갱신
            markDirtyReorder();
            renderGantt();
        } else {
            // 위치 변경이 없는 경우
        }

        // 정리 작업 수행
        cleanupTaskListDrag();
    }

    /**
     * 작업 목록 드래그 관련 리소스 정리
     * @description 드래그 종료 후 또는 취소 시 모든 임시 요소와 이벤트 리스너를 정리합니다.
     */
    function cleanupTaskListDrag(): void {
        // 드래그 클론 요소 제거
        if (dragItemClone) document.body.removeChild(dragItemClone);

        // 상태 변수 초기화
        dragItemClone = null;
        originalTaskDataRef = null;
        originalTaskId = null;
        currentDropTarget = null;
        currentDropPosition = null;
        taskListScrollableRect = null;

        // 메모리 관리: 캐시가 너무 커지면 초기화
        if (cachedVisibleTasks.length > 1000) {
            cachedVisibleTasks = [];
        }

        // 자동 스크롤 인터벌 정리
        if (scrollInterval) {
            clearInterval(scrollInterval);
            scrollInterval = null;
        }

        // 이벤트 리스너 제거
        document.removeEventListener('mousemove', onTaskListItemMove);
        document.removeEventListener('mouseup', onTaskListItemUp);
    }
}

/* ===================================
 * 태그 그룹 드래그 앤 드롭 섹션
 * ===================================
 * 태그 그룹핑 모드에서 같은 태그 그룹 내 작업 순서를 변경하여
 * tagPriorities를 업데이트하는 기능
 */

const TAG_GROUP_PREFIX = '__tag_group_';

/**
 * 태그 그룹핑 모드에서 작업 순서 변경 드래그앤드롭 활성화
 * 같은 태그 그룹 내에서만 이동 가능하며, drop 후 tagPriorities를 업데이트합니다.
 */
export function enableTagGroupDragAndDrop(): void {
    const taskItems: NodeListOf<Element> = taskListScrollable.querySelectorAll('.task-item:not(.task-group)');

    let dragItemClone: HTMLElement | null = null;
    let originalElement: HTMLElement | null = null;
    let originalTaskId: string | null = null;
    let originalGroupTag: string | null = null;
    let cloneOffsetY: number = 0;
    let scrollInterval: number | null = null;
    let currentDropTarget: HTMLElement | null = null;
    let currentDropPosition: string | null = null;
    let taskListScrollableRect: DOMRect | null = null;

    const SCROLL_THRESHOLD = 50;
    const SCROLL_SPEED = 10;

    taskItems.forEach(item => {
        item.addEventListener('mousedown', onTagGroupItemMouseDown);
    });

    function onTagGroupItemMouseDown(this: Element, e: Event): void {
        const mouseEvent = e as MouseEvent;
        const target = mouseEvent.target as HTMLElement;

        if (target.classList.contains('group-toggle') ||
            target.closest('.group-toggle') ||
            target.classList.contains('task-item-action-btn') ||
            target.closest('.task-item-action-btn')) {
            return;
        }

        const taskId = (this as HTMLElement).dataset.taskId || '';
        if (!taskId) return;

        const task = state.visibleTasksCache.find(t => t.id === taskId);
        if (!task || task.isGroup) return;

        if (!canEditTask(task)) return;

        // 이 작업이 속한 태그 그룹 찾기
        const parentId = task.parentId;
        if (!parentId || !parentId.startsWith(TAG_GROUP_PREFIX)) return;

        originalGroupTag = parentId.replace(TAG_GROUP_PREFIX, '');
        originalTaskId = taskId;
        originalElement = this as HTMLElement;

        mouseEvent.preventDefault();

        taskListScrollableRect = taskListScrollable.getBoundingClientRect();

        // 클론 생성
        dragItemClone = originalElement.cloneNode(true) as HTMLElement;
        dragItemClone.classList.add('task-item-clone');
        const rect = originalElement.getBoundingClientRect();
        cloneOffsetY = mouseEvent.clientY - rect.top;
        dragItemClone.style.left = rect.left + 'px';
        dragItemClone.style.top = (mouseEvent.clientY - cloneOffsetY) + 'px';
        dragItemClone.style.width = rect.width + 'px';
        document.body.appendChild(dragItemClone);

        document.addEventListener('mousemove', onTagGroupMove);
        document.addEventListener('mouseup', onTagGroupUp);
    }

    function onTagGroupMove(e: MouseEvent): void {
        if (!dragItemClone) return;
        e.preventDefault();

        const y = e.clientY - cloneOffsetY;
        dragItemClone.style.top = y + 'px';

        // 자동 스크롤
        if (!taskListScrollableRect) {
            taskListScrollableRect = taskListScrollable.getBoundingClientRect();
        }
        const relY = e.clientY - taskListScrollableRect.top;
        if (scrollInterval) { clearInterval(scrollInterval); scrollInterval = null; }

        if (relY < SCROLL_THRESHOLD) {
            const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - relY / SCROLL_THRESHOLD)));
            scrollInterval = window.setInterval(() => {
                taskListScrollable.scrollTop = Math.max(0, taskListScrollable.scrollTop - speed);
                timelineScrollable.scrollTop = taskListScrollable.scrollTop;
            }, 16);
        } else if (relY > taskListScrollableRect.height - SCROLL_THRESHOLD) {
            const fromBottom = taskListScrollableRect.height - relY;
            const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - fromBottom / SCROLL_THRESHOLD)));
            scrollInterval = window.setInterval(() => {
                const max = taskListScrollable.scrollHeight - taskListScrollable.clientHeight;
                taskListScrollable.scrollTop = Math.min(max, taskListScrollable.scrollTop + speed);
                timelineScrollable.scrollTop = taskListScrollable.scrollTop;
            }, 16);
        }

        // 드롭 대상 업데이트 (같은 태그 그룹 내 작업만)
        if (currentDropTarget && currentDropPosition) {
            currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
            currentDropTarget = null;
            currentDropPosition = null;
        }

        const groupParentId = TAG_GROUP_PREFIX + originalGroupTag;
        const sameGroupItems = taskListScrollable.querySelectorAll(`.task-item[data-task-id]`);

        for (const el of sameGroupItems) {
            const htmlEl = el as HTMLElement;
            const elTaskId = htmlEl.dataset.taskId || '';
            if (elTaskId === originalTaskId) continue;

            // 같은 그룹 내 작업인지 확인
            const elTask = state.visibleTasksCache.find(t => t.id === elTaskId);
            if (!elTask || elTask.isGroup || elTask.parentId !== groupParentId) continue;

            const elRect = htmlEl.getBoundingClientRect();
            if (e.clientY >= elRect.top && e.clientY <= elRect.bottom) {
                const relPos = (e.clientY - elRect.top) / elRect.height;
                currentDropPosition = relPos < 0.5 ? 'top' : 'bottom';
                currentDropTarget = htmlEl;
                htmlEl.classList.add(`drop-target-${currentDropPosition}`);
                break;
            }
        }
    }

    function onTagGroupUp(e: MouseEvent): void {
        if (scrollInterval) { clearInterval(scrollInterval); scrollInterval = null; }

        document.removeEventListener('mousemove', onTagGroupMove);
        document.removeEventListener('mouseup', onTagGroupUp);

        if (dragItemClone) {
            document.body.removeChild(dragItemClone);
            dragItemClone = null;
        }

        if (!currentDropTarget || !currentDropPosition || !originalTaskId || !originalGroupTag) {
            cleanup();
            return;
        }

        const dropTargetId = currentDropTarget.dataset.taskId || '';
        currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);

        if (dropTargetId === originalTaskId) {
            cleanup();
            return;
        }

        // 같은 그룹 내 작업 ID 순서를 재계산
        const groupParentId = TAG_GROUP_PREFIX + originalGroupTag;
        const groupTasks = state.visibleTasksCache.filter(
            t => !t.isGroup && t.parentId === groupParentId
        );

        // 현재 순서에서 원본 제거
        const orderedIds = groupTasks.map(t => t.id).filter(id => id !== originalTaskId);

        // 드롭 위치에 삽입
        const dropIdx = orderedIds.indexOf(dropTargetId);
        if (dropIdx === -1) {
            cleanup();
            return;
        }

        const insertIdx = currentDropPosition === 'top' ? dropIdx : dropIdx + 1;
        orderedIds.splice(insertIdx, 0, originalTaskId);

        // 저장 및 리렌더
        saveTagGroupReorder(originalGroupTag, orderedIds);
        renderGantt();

        cleanup();
    }

    function cleanup(): void {
        if (dragItemClone) document.body.removeChild(dragItemClone);
        dragItemClone = null;
        originalElement = null;
        originalTaskId = null;
        originalGroupTag = null;
        currentDropTarget = null;
        currentDropPosition = null;
        taskListScrollableRect = null;
        if (scrollInterval) { clearInterval(scrollInterval); scrollInterval = null; }
        document.removeEventListener('mousemove', onTagGroupMove);
        document.removeEventListener('mouseup', onTagGroupUp);
    }
}
