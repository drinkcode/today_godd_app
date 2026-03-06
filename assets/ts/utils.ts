import type { Task, TaskMovementBoundaries, TaskBlock, ElementConfig } from './types';
import { state, DAY_WIDTH } from './config';
import { getDefaultValues } from './data';
import { renderGantt } from './render';

// ====================================
// 함수 합성 유틸리티
// Function Composition Utility
// ====================================

/**
 * 여러 변환 함수를 순서대로 합성하는 파이프라인을 생성합니다.
 * @param fns - 순서대로 적용할 변환 함수들
 * @returns 합성된 변환 함수
 */
export function pipe<T>(...fns: Array<(input: T) => T>): (input: T) => T {
    return (input: T) => fns.reduce((value, fn) => fn(value), input);
}

// ====================================
// 선언형 DOM 생성 유틸리티
// Declarative DOM Creation Utility
// ====================================

/**
 * ElementConfig를 기반으로 DOM 요소를 선언적으로 생성합니다.
 * @param config - 요소 설정 객체
 * @returns 생성된 HTMLElement
 */
export function createElement(config: ElementConfig): HTMLElement {
    const el = document.createElement(config.tag);
    if (config.className) el.className = config.className;
    if (config.style) Object.assign(el.style, config.style);
    if (config.attrs) Object.entries(config.attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (config.dataset) Object.entries(config.dataset).forEach(([k, v]) => { el.dataset[k] = v; });
    if (config.text) el.textContent = config.text;
    if (config.html) el.innerHTML = config.html;
    if (config.children) config.children.map(createElement).forEach(child => el.appendChild(child));
    return el;
}

// ====================================
// 날짜 관련 유틸리티 함수
// Date Manipulation Utilities
// ====================================

/**
 * 두 날짜 간의 일 수 차이를 계산합니다.
 * @param date1 - 시작 날짜 (문자열 또는 Date 객체)
 * @param date2 - 종료 날짜 (문자열 또는 Date 객체)
 * @returns 두 날짜 간의 일 수 차이
 */
export function dateDiffInDays(date1: string | Date, date2: string | Date): number {
    const d1: Date = new Date(date1);
    const d2: Date = new Date(date2);
    d1.setHours(0,0,0,0);
    d2.setHours(0,0,0,0);
    const diffTime: number = d2.getTime() - d1.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * 특정 날짜에 일 수를 더한 새로운 날짜를 반환합니다.
 * @param date - 기준 날짜 (문자열 또는 Date 객체)
 * @param days - 더할 일 수
 * @returns 일 수가 더해진 새로운 Date 객체
 */
export function addDaysToDate(date: string | Date, days: number): Date {
    const result: Date = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

/**
 * Date 객체를 YYYY-MM-DD 형식의 문자열로 변환합니다.
 * @param date - 변환할 Date 객체
 * @returns YYYY-MM-DD 형식의 날짜 문자열
 */
export function formatDate(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 오늘 날짜를 반환합니다.
 * @returns 오늘 날짜의 Date 객체
 */
export function getTodayDate(): Date {
    return new Date();
}

/**
 * 특정 날짜가 주어진 범위 내에 있는지 확인합니다.
 * @param date - 확인할 날짜
 * @param startDate - 범위 시작 날짜
 * @param endDate - 범위 종료 날짜
 * @returns 날짜가 범위 내에 있으면 true, 아니면 false
 */
export function isDateInRange(date: Date, startDate: Date, endDate: Date): boolean {
    return date >= startDate && date <= endDate;
}

/**
 * 주어진 날짜를 범위 내의 가장 가까운 날짜로 제한합니다.
 * @param date - 제한할 날짜
 * @param startDate - 범위 시작 날짜
 * @param endDate - 범위 종료 날짜
 * @returns 범위 내로 제한된 날짜
 */
export function getClosestDateInRange(date: Date, startDate: Date, endDate: Date): Date {
    if (date < startDate) return new Date(startDate);
    if (date > endDate) return new Date(endDate);
    return new Date(date);
}

/**
 * 모든 작업의 시작일과 종료일을 포함하는 전체 날짜 범위를 계산합니다.
 * @param allTasks - 작업 배열
 * @returns 시작일과 종료일 객체 (작업이 없으면 null)
 */
export function getTasksDateRange(allTasks: Task[]): { start: Date; end: Date } | null {
    const tasksWithDates = allTasks.filter(task =>
        task.start && task.end &&
        !isNaN(new Date(task.start).getTime()) &&
        !isNaN(new Date(task.end).getTime())
    );

    if (tasksWithDates.length === 0) return null;

    return tasksWithDates.reduce((range, task) => ({
        start: new Date(task.start!) < range.start ? new Date(task.start!) : range.start,
        end: new Date(task.end!) > range.end ? new Date(task.end!) : range.end,
    }), {
        start: new Date(tasksWithDates[0].start!),
        end: new Date(tasksWithDates[0].end!),
    });
}

// ====================================
// 작업 계층 구조 관리 함수
// Task Hierarchy Management Functions
// ====================================

/**
 * 작업의 계층 깊이를 계산합니다.
 * 루트 작업은 깊이 0, 각 하위 레벨마다 1씩 증가합니다.
 * @param taskId - 작업 ID
 * @param allTasksMap - 모든 작업의 Map (ID -> Task)
 * @returns 작업의 계층 깊이 (최대 20으로 제한)
 */
export function getTaskDepth(taskId: string, allTasksMap: Map<string, Task>): number {
    let depth: number = 0;
    let currentId: string | null = taskId;
    while (currentId) {
        const currentTask: Task | undefined = allTasksMap.get(currentId);
        if (!currentTask || !currentTask.parentId) break;
        depth++;
        currentId = currentTask.parentId;
        if (depth > 20) break; // 무한 루프 방지를 위한 최대 깊이 제한
    }
    return depth;
}

/**
 * 작업이 실제로 화면에 표시되는지 확인합니다.
 * 상위 그룹이 접혀있으면 하위 작업은 보이지 않습니다.
 * @param taskId - 확인할 작업 ID
 * @param allTasksMap - 모든 작업의 Map (ID -> Task)
 * @returns 작업이 표시되면 true, 숨겨져 있으면 false
 */
export function isTaskEffectivelyVisible(taskId: string, allTasksMap: Map<string, Task>): boolean {
    let currentId: string | null = taskId;
    while (currentId) {
        const task: Task | undefined = allTasksMap.get(currentId);
        if (!task) return false; // 작업을 찾을 수 없으면 보이지 않는 것으로 간주
        if (task.isGroup && task.isCollapsed && task.id !== taskId) { // 상위 그룹이 접혀있으면
            return false;
        }
        currentId = task.parentId;
    }
    return true;
}

/**
 * 작업 배열을 계층 구조에 맞게 재정렬합니다.
 * 부모 작업 바로 다음에 자식 작업들이 오도록 정렬합니다.
 * @param taskArray - 정렬할 작업 배열
 * @returns 계층 구조에 맞게 정렬된 작업 배열
 */
export function reorderTasksForHierarchy(taskArray: Task[]): Task[] {
    if (!taskArray || taskArray.length <= 1) return taskArray;

    // 각 작업에 children 배열을 추가하여 트리 구조 생성
    const taskMap: Map<string, Task & { children: (Task & { children: any[] })[] }> = new Map(
        taskArray.map(task => [task.id, { ...task, children: [] }])
    );

    const roots: (Task & { children: any[] })[] = []; // 루트 레벨 작업들

    // 부모-자식 관계를 설정하고 루트 노드 찾기
    for (const node of taskMap.values()) {
        if (node.parentId && taskMap.has(node.parentId)) {
            const parentNode = taskMap.get(node.parentId);
            if (parentNode && parentNode.isGroup) {
                parentNode.children.push(node);
            } else {
                roots.push(node); // 부모가 그룹이 아니면 루트로 처리
            }
        } else {
            roots.push(node); // 부모가 없으면 루트
        }
    }

    // 원래 순서를 유지하기 위한 맵
    const originalOrderMap: Map<string, number> = new Map(taskArray.map((task, index) => [task.id, index]));

    const flatList: Task[] = []; // 최종 정렬된 배열

    /**
     * 트리 구조를 평탄화하여 계층 순서대로 배열로 만듭니다.
     * @param nodes - 평탄화할 노드 배열
     */
    function flatten(nodes: (Task & { children: any[] })[]): void {
        if (!nodes || nodes.length === 0) return;

        // 같은 레벨의 작업들은 원래 순서 유지
        nodes.sort((a, b) => {
            const orderA: number = originalOrderMap.get(a.id) ?? Infinity;
            const orderB: number = originalOrderMap.get(b.id) ?? Infinity;
            return orderA - orderB;
        });

        for (const node of nodes) {
            // 원본 작업 객체를 찾아서 추가 (children 속성 없는 원본)
            const originalTask: Task | undefined = taskArray.find(t => t.id === node.id);
            if (originalTask) {
                flatList.push(originalTask);
            }

            if (node.isGroup && node.children.length > 0) {
                flatten(node.children);
            }
        }
    }

    flatten(roots);

    // 누락된 작업이 있으면 추가 (안전장치)
    const addedIds: Set<string> = new Set(flatList.map(task => task.id));
    for (const task of taskArray) {
        if (!addedIds.has(task.id)) {
            flatList.push(task);
        }
    }

    // 중복 제거
    const uniqueIds: Set<string> = new Set();
    const uniqueList = flatList.filter(task => {
        if (uniqueIds.has(task.id)) return false;
        uniqueIds.add(task.id);
        return true;
    });

    return uniqueList;
}

/**
 * pinToTop 그룹의 하위 작업들도 함께 최상단에 배치합니다.
 * reorderTasksForHierarchy 이후 렌더 경로에서만 사용합니다.
 * @param taskList - 계층 순서로 정렬된 작업 배열
 * @returns pinToTop 그룹과 그 자식들이 함께 상단에 배치된 배열
 */
export function applyPinToTopWithChildren(taskList: Task[]): Task[] {
    const pinToTopRoots = taskList.filter(t => t.pinToTop);
    if (pinToTopRoots.length === 0) return taskList;

    // 부모→자식 맵 구축 (taskList 순서 유지)
    const childrenMap = new Map<string, Task[]>();
    for (const task of taskList) {
        if (task.parentId) {
            if (!childrenMap.has(task.parentId)) childrenMap.set(task.parentId, []);
            childrenMap.get(task.parentId)!.push(task);
        }
    }

    // 각 pinToTop 루트의 서브트리를 DFS로 수집
    const pinnedIds = new Set<string>();
    const pinnedBlocks: Task[] = [];
    function collectSubtree(task: Task): void {
        if (pinnedIds.has(task.id)) return;
        pinnedIds.add(task.id);
        pinnedBlocks.push(task);
        const children = childrenMap.get(task.id);
        if (children) children.forEach(c => collectSubtree(c));
    }
    pinToTopRoots.forEach(root => collectSubtree(root));

    const unpinned = taskList.filter(t => !pinnedIds.has(t.id));
    return [...pinnedBlocks, ...unpinned];
}

// ====================================
// 드래그 앤 드롭 관련 함수
// Drag and Drop Related Functions
// ====================================

/**
 * 드래그된 작업과 그 하위 작업들을 포함한 전체 블록을 가져옵니다.
 * @param draggedItem - 드래그된 작업
 * @param allTasks - 모든 작업 배열
 * @returns 이동할 작업 블록 배열
 */
export function getBlockToMove(draggedItem: Task, allTasks: Task[]): Task[] {
    const tasksMap: Map<string, Task> = new Map(allTasks.map(task => [task.id, task]));
    const block: Task[] = []; // 이동할 작업들
    const queue: string[] = [draggedItem.id]; // BFS 탐색 큐
    const visited: Set<string> = new Set(); // 방문한 작업 추적

    while (queue.length > 0) {
        const currentId: string | undefined = queue.shift();
        if (!currentId || visited.has(currentId)) continue;
        visited.add(currentId);

        const currentTask: Task | undefined = tasksMap.get(currentId);
        if (currentTask) {
            block.push(currentTask);
            if (currentTask.isGroup) {
                // 그룹인 경우 모든 자식을 큐에 추가
                allTasks.forEach(child => {
                    if (child.parentId === currentId) {
                        queue.push(child.id);
                    }
                });
            }
        }
    }
    return block;
}

/**
 * 작업이 이동할 수 있는 범위를 계산합니다.
 * 자식 작업은 부모 그룹 내에서만 이동 가능합니다.
 * @param taskToConstrain - 이동 제약을 확인할 작업
 * @param allTasks - 모든 작업 배열
 * @returns 최소/최대 드롭 인덱스를 포함한 경계 정보
 */
export function getTaskMovementBoundaries(taskToConstrain: Task, allTasks: Task[]): TaskMovementBoundaries {
    // 루트 작업이거나 그룹인 경우 제한 없음
    if (!taskToConstrain.parentId || taskToConstrain.isGroup) {
        return { minDropIndex: 0, maxDropIndex: allTasks.length };
    }

    const tasksMap: Map<string, TaskBlock> = new Map(allTasks.map((task, index) => [task.id, { task, index }]));
    const parentId: string = taskToConstrain.parentId; // 부모 그룹 ID

    const parentEntry: TaskBlock | undefined = tasksMap.get(parentId);
    if (!parentEntry || !parentEntry.task.isGroup) {
        console.warn("Task's parent for boundary check not found or not a group:", taskToConstrain);
        return { minDropIndex: 0, maxDropIndex: allTasks.length };
    }

    const minDropIndex: number = parentEntry.index + 1; // 부모 바로 다음 위치
    const parentBlock: Task[] = getBlockToMove(parentEntry.task, allTasks);

    let maxDropIndex: number;
    if (parentBlock.length > 0) {
        const lastElementOfParentBlock: Task = parentBlock[parentBlock.length - 1];
        const lastElementEntry: TaskBlock | undefined = tasksMap.get(lastElementOfParentBlock.id);
        if (lastElementEntry) {
            maxDropIndex = lastElementEntry.index + 1;
        } else {
            maxDropIndex = minDropIndex;
        }
    } else {
        maxDropIndex = minDropIndex;
    }

    return { minDropIndex, maxDropIndex };
}

/**
 * 시각적 드롭 인덱스를 실제 배열 인덱스로 변환합니다.
 * 접힌 그룹의 자식들은 건너뛰고 계산합니다.
 * @param visualDropIndex - 화면에 보이는 위치 기준 인덱스
 * @param currentTasks - 현재 작업 배열
 * @param tasksMap - 작업 Map
 * @returns 실제 배열 인덱스
 */
export function getActualIndexInTasksArray(visualDropIndex: number, currentTasks: Task[], tasksMap: Map<string, Task>): number {
    let countOfVisibleItemsSoFar: number = 0; // 지금까지 본 보이는 항목 수
    for (let i = 0; i < currentTasks.length; i++) {
        if (isTaskEffectivelyVisible(currentTasks[i].id, tasksMap)) {
            if (countOfVisibleItemsSoFar === visualDropIndex) {
                return i; // 목표 위치 찾음
            }
            countOfVisibleItemsSoFar++;
        }
    }
    if (visualDropIndex === countOfVisibleItemsSoFar) { // 마지막 위치에 드롭
        if (countOfVisibleItemsSoFar === 0) return 0;
        let lastVisibleTaskActualIndex: number = -1;
        for (let i = 0; i < currentTasks.length; i++) {
             if (isTaskEffectivelyVisible(currentTasks[i].id, tasksMap)) {
                 lastVisibleTaskActualIndex = i;
             }
        }
        if (lastVisibleTaskActualIndex !== -1) {
            return lastVisibleTaskActualIndex + 1;
        } else {
            return 0;
        }
    }
    return currentTasks.length; // 기본값: 배열 끝
}

// ====================================
// 그룹 관리 함수
// Group Management Functions
// ====================================

/**
 * 그룹의 시작/종료 날짜를 하위 작업들을 기반으로 계산합니다.
 * @param groupId - 그룹 ID
 * @param allTasks - 모든 작업 배열
 * @returns 계산된 시작/종료 날짜
 */
export function calculateGroupDates(groupId: string, allTasks: Task[]): { start: string, end: string } {
    // 직접 하위 작업들의 날짜 수집
    const childTaskDates = allTasks
        .filter(task => task.parentId === groupId && !task.isGroup && task.start && task.end)
        .map(task => ({ start: new Date(task.start!), end: new Date(task.end!) }));

    // 중첩된 하위 그룹의 날짜도 재귀적으로 수집
    const childGroupDates = allTasks
        .filter(task => task.parentId === groupId && task.isGroup)
        .map(childGroup => {
            const dates = calculateGroupDates(childGroup.id, allTasks);
            return { start: new Date(dates.start), end: new Date(dates.end) };
        });

    const allDates = [...childTaskDates, ...childGroupDates];

    // 하위 작업이 없으면 그룹 자체 날짜 또는 기본값 사용
    if (allDates.length === 0) {
        const group = allTasks.find(task => task.id === groupId);
        if (group?.start && group?.end) {
            return { start: group.start, end: group.end };
        }
        const defaultValues = getDefaultValues();
        const startDate = defaultValues.useCurrentDateAsDefault
            ? new Date()
            : new Date(defaultValues.defaultStartDate || new Date());
        const endDate = addDaysToDate(startDate, (defaultValues.taskDuration || 1) - 1);
        return { start: formatDate(startDate), end: formatDate(endDate) };
    }

    // reduce로 최소 시작일, 최대 종료일 계산
    const { start, end } = allDates.reduce((range, dates) => ({
        start: dates.start < range.start ? dates.start : range.start,
        end: dates.end > range.end ? dates.end : range.end,
    }), allDates[0]);

    return { start: formatDate(start), end: formatDate(end) };
}

/**
 * 모든 그룹의 날짜를 하위 작업들을 기반으로 업데이트합니다.
 * @param tasksArray - 작업 배열
 */
export function updateAllGroupDates(tasksArray: Task[]): void {
    tasksArray
        .filter(task => task.isGroup)
        .forEach(group => {
            const dates = calculateGroupDates(group.id, tasksArray);
            group.start = dates.start;
            group.end = dates.end;
        });
}

/**
 * 지정된 루트 ID에서 시작하여 모든 자손 ID를 수집합니다.
 * @param rootId - 루트 작업 ID
 * @param allTasks - 모든 작업 배열
 * @returns 자손 ID 집합 (루트 포함)
 */
export function collectDescendantIds(rootId: string, allTasks: Task[]): Set<string> {
    const ids = new Set<string>([rootId]);
    let frontier = [rootId];
    while (frontier.length > 0) {
        const nextFrontier: string[] = [];
        for (const id of frontier) {
            allTasks
                .filter(t => t.parentId === id && !ids.has(t.id))
                .forEach(t => { ids.add(t.id); nextFrontier.push(t.id); });
        }
        frontier = nextFrontier;
    }
    return ids;
}

/**
 * 그룹과 모든 하위 작업들을 지정된 일 수만큼 이동합니다.
 * @param groupId - 이동할 그룹 ID
 * @param daysDelta - 이동할 일 수 (양수: 미래, 음수: 과거)
 * @param allTasks - 모든 작업 배열
 */
export function moveGroupAndChildren(groupId: string, daysDelta: number, allTasks: Task[]): void {
    const idsToMove = collectDescendantIds(groupId, allTasks);
    allTasks
        .filter(task => idsToMove.has(task.id) && task.start && task.end)
        .forEach(task => {
            task.start = formatDate(addDaysToDate(task.start!, daysDelta));
            task.end = formatDate(addDaysToDate(task.end!, daysDelta));
        });
}

// ====================================
// 기준선 관련 함수
// Baseline Related Functions
// ====================================

/**
 * 현재 기준선 위치를 로컬 스토리지에 저장합니다.
 */
export function saveBaselinePosition(): void {
    if (state.baselinePosition !== null || state.baselineTaskId !== null) {
        const baselineData = {
            position: state.baselinePosition,
            taskId: state.baselineTaskId
        };
        localStorage.setItem('ganttBaselineData', JSON.stringify(baselineData));
    } else {
        localStorage.removeItem('ganttBaselineData');
    }
}

/**
 * 로컬 스토리지에서 기준선 위치를 불러옵니다.
 */
export function loadBaselinePosition(): void {
    const saved = localStorage.getItem('ganttBaselineData');
    if (saved) {
        try {
            const baselineData = JSON.parse(saved);
            state.baselinePosition = baselineData.position;
            state.baselineTaskId = baselineData.taskId || null;
        } catch (e) {
            // 구 버전 데이터 형식 지원
            const oldSaved = localStorage.getItem('ganttBaselinePosition');
            if (oldSaved !== null) {
                state.baselinePosition = parseInt(oldSaved, 10);
                state.baselineTaskId = null;
            }
        }
    }
}

/**
 * 기준선 위치를 설정하고 저장합니다.
 * @param position - 설정할 기준선 위치 (null이면 제거)
 */
export function setBaselinePosition(position: number | null): void {
    state.baselinePosition = position;
    saveBaselinePosition();
    renderGantt();
}

/**
 * 기준선 설정 모드를 토글합니다.
 * UI 요소들의 상태도 함께 업데이트합니다.
 */
export function toggleBaselineMode(): void {
    state.isBaselineMode = !state.isBaselineMode;
    const button = document.getElementById('baselineToggleButton') as HTMLButtonElement;
    const timelineGrid = document.getElementById('timelineGrid') as HTMLElement;

    if (button) {
        if (state.isBaselineMode) {
            button.classList.add('baseline-mode-active');
            button.textContent = '기준선 설정 중...';
        } else {
            button.classList.remove('baseline-mode-active');
            button.textContent = '기준선 설정';
        }
    }

    if (timelineGrid) {
        if (state.isBaselineMode) {
            timelineGrid.classList.add('baseline-mode');
        } else {
            timelineGrid.classList.remove('baseline-mode');
        }
    }
}

/**
 * 설정된 기준선을 제거합니다.
 * 사용자 확인 후 제거를 진행합니다.
 */
export function removeBaseline(): void {
    if (state.baselinePosition !== null || state.baselineTaskId !== null) {
        if (confirm('기준선을 제거하시겠습니까?')) {
            state.baselineTaskId = null;
            setBaselinePosition(null);
        }
    } else {
        alert('설정된 기준선이 없습니다.');
    }
}

/**
 * 접힌 그룹을 고려하여 기준선의 현재 시각적 위치를 계산합니다.
 * @param allTasks - 모든 작업 배열
 * @returns 시각적 위치 (null이면 기준선 제거)
 */
export function calculateBaselineVisualPosition(allTasks: Task[]): number | null {
    if (!state.baselineTaskId && (state.baselinePosition === null || state.baselinePosition < 0)) {
        return null;
    }

    // 렌더링과 동일한 방식으로 작업을 계층 구조에 따라 재정렬
    const reorderedTasks = applyPinToTopWithChildren(reorderTasksForHierarchy(allTasks));
    const tasksMap = new Map(reorderedTasks.map(task => [task.id, task]));

    // 접힌 그룹을 고려하여 현재 보이는 작업들만 가져오기
    const visibleTasks = reorderedTasks.filter(task =>
        isTaskEffectivelyVisible(task.id, tasksMap)
    );

    if (state.baselineTaskId) {
        // 기준선 작업의 시각적 위치 찾기
        const baselineTaskIndex = visibleTasks.findIndex(task => task.id === state.baselineTaskId);
        if (baselineTaskIndex !== -1) {
            return baselineTaskIndex;
        }

        // 기준선 작업이 보이지 않으면 (접힘) 가장 가까운 보이는 위치 찾기
        const baselineTaskInAllTasks = reorderedTasks.find(task => task.id === state.baselineTaskId);
        if (baselineTaskInAllTasks) {
            // 이 작업을 포함하는 부모 그룹 찾기
            let parentId = baselineTaskInAllTasks.parentId;
            while (parentId) {
                const parentTask = tasksMap.get(parentId);
                if (parentTask && parentTask.isGroup && parentTask.isCollapsed) {
                    // 접힌 부모 그룹의 시각적 위치 찾기
                    const parentIndex = visibleTasks.findIndex(task => task.id === parentId);
                    if (parentIndex !== -1) {
                        return parentIndex + 1; // 접힌 그룹 다음 위치
                    }
                }
                parentId = parentTask?.parentId || null;
            }
        }

        // 기준선 작업을 찾을 수 없으면 null 반환 (기준선 제거 필요)
        return null;
    } else {
        // 저장된 위치 사용, 단 보이는 작업 범위 내로 제한
        const storedPosition = state.baselinePosition || 0;
        return Math.min(storedPosition, visibleTasks.length);
    }
}

/**
 * 그룹 접기/펼치기 상태 변경 시 기준선 위치를 업데이트합니다.
 * @param allTasks - 모든 작업 배열
 */
export function updateBaselineAfterGroupToggle(allTasks: Task[]): void {
    if (state.baselineTaskId || (state.baselinePosition !== null && state.baselinePosition >= 0)) {
        const newPosition = calculateBaselineVisualPosition(allTasks);
        if (newPosition !== null) {
            // 저장/렌더링 루프를 트리거하지 않고 기준선 위치 업데이트
            state.baselinePosition = newPosition;
        } else {
            // 작업에 더 이상 접근할 수 없으면 기준선 제거
            state.baselineTaskId = null;
            state.baselinePosition = null;
        }
    }
}

// ====================================
// YouTube 파싱 관련 함수
// YouTube Parsing Functions
// ====================================

/**
 * YouTube URL을 파싱하여 비디오 ID 추출
 * @param url YouTube URL
 * @returns 비디오 ID 또는 null
 */
export function parseYouTubeUrl(url: string): string | null {
    // YouTube URL 패턴들
    const patterns = [
        // https://www.youtube.com/watch?v=VIDEO_ID
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
        // https://youtu.be/VIDEO_ID
        /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
        // https://www.youtube.com/embed/VIDEO_ID
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
        // https://www.youtube.com/v/VIDEO_ID
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
        // https://www.youtube.com/shorts/VIDEO_ID
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
        // https://youtube.com/shorts/VIDEO_ID (www 없는 경우)
        /(?:https?:\/\/)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }

    return null;
}

/**
 * 텍스트에서 YouTube 링크를 찾아 임베드로 변환
 * @param text 원본 텍스트
 * @returns YouTube 임베드가 포함된 HTML
 */
export function convertYouTubeLinks(text: string): string {
    // YouTube URL 찾기 (줄 단위로 처리)
    const lines = text.split('\n');
    const processedLines = lines.map(line => {
        // 전체 줄이 YouTube URL인 경우만 임베드로 변환
        const trimmedLine = line.trim();
        const videoId = parseYouTubeUrl(trimmedLine);

        if (videoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
            // 임베드 HTML 생성
            return `<div class="youtube-embed-container">
                <iframe
                    src="https://www.youtube.com/embed/${videoId}"
                    frameborder="0"
                    allowfullscreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
                </iframe>
            </div>`;
        }

        return line;
    });

    return processedLines.join('\n');
}

// ====================================
// Slug 생성 및 상세 페이지 URL
// Slug Generation and Detail Page URL
// ====================================

/**
 * 이름으로부터 URL-safe slug을 생성합니다 (한국어 지원).
 * @param name - 작업/그룹 이름
 * @returns URL-safe slug 문자열
 */
export function generateSlug(name: string): string {
    if (!name) return 'untitled';
    return name
        .toLowerCase()
        .replace(/[^\w\s가-힣ㄱ-ㅎㅏ-ㅣ-]/gu, '')
        .replace(/[\s_]+/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-|-$/g, '')
        || 'untitled';
}

/**
 * 작업 상세 페이지 URL을 생성합니다.
 * @param projectId - 프로젝트 ID
 * @param taskId - 작업 ID
 * @param taskName - 작업 이름
 * @returns 상세 페이지 URL
 */
export function getTaskDetailUrl(projectId: string, taskId: string, taskName: string): string {
    const slug = generateSlug(taskName);
    return `/project/${projectId}/t/${taskId}/${slug}`;
}

// ====================================
// 데이터 검증 및 정리 함수
// Data Validation and Cleanup Functions
// ====================================


// ====================================
// 스크롤 관련 함수
// Scroll Related Functions
// ====================================

/**
 * 타임라인을 특정 날짜를 중심으로 스크롤합니다.
 * @param targetDate - 스크롤할 대상 날짜
 * @description 날짜가 타임라인 범위 내에 있으면 해당 날짜를 화면 중앙에 위치시키고,
 *              범위 밖이면 가장 가까운 날짜(시작일 또는 종료일)를 화면 중앙에 위치시킵니다.
 */
export function scrollToDate(targetDate: Date): void {
    const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;

    if (!timelineScrollable) return;

    // 날짜가 현재 타임라인 범위 내에 있는지 확인
    if (isDateInRange(targetDate, state.timelineStartDate, state.timelineEndDate)) {
        const daysFromStart: number = dateDiffInDays(state.timelineStartDate, targetDate);
        const scrollPosition: number = daysFromStart * DAY_WIDTH;
        const timelinePanelWidth: number = (document.getElementById('timelinePanel') as HTMLElement).clientWidth;
        // 화면 중앙에 날짜가 위치하도록 스크롤
        const centeredScrollPosition: number = Math.max(0, scrollPosition - (timelinePanelWidth / 2));
        timelineScrollable.scrollLeft = centeredScrollPosition;
    } else {
        // 날짜가 범위 밖이면 가장 가까운 날짜로 이동
        const closestDate: Date = getClosestDateInRange(targetDate, state.timelineStartDate, state.timelineEndDate);
        const daysFromStart: number = dateDiffInDays(state.timelineStartDate, closestDate);
        const scrollPosition: number = daysFromStart * DAY_WIDTH;
        const timelinePanelWidth: number = (document.getElementById('timelinePanel') as HTMLElement).clientWidth;
        const centeredScrollPosition: number = Math.max(0, scrollPosition - (timelinePanelWidth / 2));
        timelineScrollable.scrollLeft = centeredScrollPosition;
    }
}
