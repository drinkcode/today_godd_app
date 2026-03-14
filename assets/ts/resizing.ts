/**
 * 리사이징 기능 모듈
 *
 * 이 파일은 작업 목록 패널 너비 조절과 작업 바 기간 조절 기능을 제공합니다.
 */

import type { Task } from './types';
import { state, DAY_WIDTH } from './config';
import { formatDate, addDaysToDate, dateDiffInDays } from './utils';
import { markDirtyTask } from './data';
import { canEditTask } from './permissions';
import { renderVisibleTasks, taskListPanel } from './render';
import { LS_KEY_TASK_LIST_WIDTH } from './constants';

/**
 * 작업 목록 패널의 너비 조절 기능을 활성화
 * 사용자가 패널 가장자리를 드래그하여 너비를 조절할 수 있음
 */
export function enableTaskListResizing(): void {
    const resizer: Element | null = document.querySelector('.task-list-resizer');
    if (!resizer) return;

    let startX: number, startWidth: number;

    resizer.addEventListener('mousedown', function(e: Event) {
        const mouseEvent = e as MouseEvent;
        mouseEvent.preventDefault();
        startX = mouseEvent.clientX;
        startWidth = parseInt(getComputedStyle(taskListPanel).width, 10);

        document.addEventListener('mousemove', onResizeMouseMove);
        document.addEventListener('mouseup', onResizeMouseUp);
    });

    /**
     * 마우스 이동시 패널 너비 업데이트
     */
    function onResizeMouseMove(e: MouseEvent): void {
        const newWidth: number = startWidth + e.clientX - startX;
        const ganttContainerWidth: number = (document.querySelector('.gantt-container') as HTMLElement).offsetWidth;
        const maxWidth: number = Math.floor(ganttContainerWidth * 5/6); // 최대 너비는 전체의 5/6

        // 최소/최대 너비 제한
        if (newWidth >= 150 && newWidth <= maxWidth) {
            taskListPanel.style.width = newWidth + 'px';
        } else if (newWidth > maxWidth) {
            taskListPanel.style.width = maxWidth + 'px';
        }
    }

    /**
     * 마우스 버튼을 놓았을 때 리사이징 종료
     */
    function onResizeMouseUp(): void {
        document.removeEventListener('mousemove', onResizeMouseMove);
        document.removeEventListener('mouseup', onResizeMouseUp);

        // 너비를 로컬 스토리지에 저장
        localStorage.setItem(LS_KEY_TASK_LIST_WIDTH, taskListPanel.style.width);
    }
}

/**
 * AI 패널의 너비 조절 기능을 활성화
 * 사용자가 패널 왼쪽 가장자리를 드래그하여 너비를 조절할 수 있음
 */
export function enableAIPanelResizing(): void {
    const aiPanel = document.getElementById('aiPanel');
    const resizer = aiPanel?.querySelector('.ai-panel-resizer');
    if (!resizer || !aiPanel) return;

    let startX: number, startWidth: number;

    resizer.addEventListener('mousedown', function(e: Event) {
        const mouseEvent = e as MouseEvent;
        mouseEvent.preventDefault();
        startX = mouseEvent.clientX;
        startWidth = parseInt(getComputedStyle(aiPanel).width, 10);

        document.addEventListener('mousemove', onResizeMouseMove);
        document.addEventListener('mouseup', onResizeMouseUp);
    });

    function onResizeMouseMove(e: MouseEvent): void {
        // AI 패널은 우측이므로 마우스 왼쪽 이동 = 너비 증가
        const newWidth: number = startWidth - (e.clientX - startX);
        const ganttContainerWidth: number = (document.querySelector('.gantt-container') as HTMLElement).offsetWidth;
        const maxWidth: number = Math.floor(ganttContainerWidth * 1/2);

        const clampedWidth = Math.min(Math.max(newWidth, 280), maxWidth);
        aiPanel.style.width = clampedWidth + 'px';
        document.documentElement.style.setProperty('--ai-panel-width', clampedWidth + 'px');
    }

    function onResizeMouseUp(): void {
        document.removeEventListener('mousemove', onResizeMouseMove);
        document.removeEventListener('mouseup', onResizeMouseUp);
        localStorage.setItem('ai-panel-width', aiPanel.style.width);
    }
}

/**
 * 작업 바의 양쪽 끝을 드래그하여 기간을 조절하는 기능을 활성화
 * 일반 작업에만 적용되며 그룹에는 적용되지 않음
 */
export function enableTaskBarResizing(): void {
    const resizers: NodeListOf<Element> = document.querySelectorAll('.task-bar-resizer');

    // 리사이징 상태 관리 변수
    let currentResizingTask: string | null = null;
    let originalTaskDataRef: Task | null = null;
    let resizeType: string | null = null;
    let initialMouseX: number = 0;
    let initialTaskStart: Date | null = null;
    let initialTaskEnd: Date | null = null;
    let taskBarElement: HTMLElement | null = null;

    // 각 리사이저에 이벤트 리스너 추가
    resizers.forEach(resizer => {
        resizer.addEventListener('mousedown', (e: Event) => {
            const mouseEvent = e as MouseEvent;
            mouseEvent.stopPropagation();
            mouseEvent.preventDefault();

            // 리사이징할 작업 정보 설정
            const taskId: string = (resizer as HTMLElement).dataset.taskId || '';
            originalTaskDataRef = state.tasks.find(t => t.id === taskId) || null;

            // 그룹 또는 편집 불가 태스크는 리사이징 불가
            if (!originalTaskDataRef || originalTaskDataRef.isGroup || !canEditTask(originalTaskDataRef)) return;

            // 리사이징 상태 초기화
            currentResizingTask = taskId;
            resizeType = (resizer as HTMLElement).dataset.type || null; // 'left' 또는 'right'
            initialMouseX = mouseEvent.clientX;
            initialTaskStart = new Date(originalTaskDataRef.start || '');
            initialTaskEnd = new Date(originalTaskDataRef.end || '');
            taskBarElement = (resizer as HTMLElement).closest('.task-bar') as HTMLElement;

            // 문서 레벨에 이벤트 리스너 추가
            document.addEventListener('mousemove', onResizeMouseMove);
            document.addEventListener('mouseup', onResizeMouseUp);
        });
    });

    /**
     * 마우스 이동시 작업 바 크기 실시간 업데이트 (미리보기)
     */
    function onResizeMouseMove(e: MouseEvent): void {
        if (!currentResizingTask || !taskBarElement || !initialTaskStart || !initialTaskEnd) return;

        // 마우스 이동 거리를 일수로 변환
        const deltaX: number = e.clientX - initialMouseX;
        let dayDelta: number = Math.round(deltaX / DAY_WIDTH);

        let newStartDate: Date = new Date(initialTaskStart);
        let newEndDate: Date = new Date(initialTaskEnd);

        // 왼쪽 리사이저: 시작일 변경
        if (resizeType === 'left') {
            newStartDate = addDaysToDate(initialTaskStart, dayDelta);
            // 시작일이 종료일보다 늦어지지 않도록 제한
            if (newStartDate > newEndDate) {
                newStartDate = new Date(newEndDate);
                dayDelta = dateDiffInDays(initialTaskStart, newStartDate);
            }
        }
        // 오른쪽 리사이저: 종료일 변경
        else {
            newEndDate = addDaysToDate(initialTaskEnd, dayDelta);
            // 종료일이 시작일보다 빠르지 않도록 제한
            if (newEndDate < newStartDate) {
                newEndDate = new Date(newStartDate);
                dayDelta = dateDiffInDays(initialTaskEnd, newEndDate);
            }
        }

        // 타임라인 범위 내로 제한
        if (newStartDate < state.timelineStartDate) newStartDate = new Date(state.timelineStartDate);
        if (newEndDate > state.timelineEndDate) newEndDate = new Date(state.timelineEndDate);
        if (newStartDate > newEndDate) {
            if(resizeType === 'left') newStartDate = new Date(newEndDate);
            else newEndDate = new Date(newStartDate);
        }

        // 작업 바의 시각적 위치와 크기 업데이트
        const visibleTaskStart: Date = newStartDate < state.timelineStartDate ? state.timelineStartDate : newStartDate;
        const visibleTaskEnd: Date = newEndDate > state.timelineEndDate ? state.timelineEndDate : newEndDate;

        if (visibleTaskStart <= visibleTaskEnd) {
            const offsetDays: number = dateDiffInDays(state.timelineStartDate, visibleTaskStart);
            const durationDays: number = dateDiffInDays(visibleTaskStart, visibleTaskEnd) + 1;
            taskBarElement.style.left = offsetDays * DAY_WIDTH + 'px';
            taskBarElement.style.width = durationDays * DAY_WIDTH - 2 + 'px';
        }
    }

    /**
     * 마우스 버튼을 놓았을 때 리사이징 완료 및 데이터 저장
     */
    function onResizeMouseUp(e: MouseEvent): void {
        if (!currentResizingTask || !originalTaskDataRef || !initialTaskStart || !initialTaskEnd) return;

        // 최종 날짜 계산
        const deltaX: number = e.clientX - initialMouseX;
        let dayDelta: number = Math.round(deltaX / DAY_WIDTH);

        let newStartDate: Date = new Date(initialTaskStart);
        let newEndDate: Date = new Date(initialTaskEnd);

        if (resizeType === 'left') {
            newStartDate = addDaysToDate(initialTaskStart, dayDelta);
            if (newStartDate > newEndDate) newStartDate = new Date(newEndDate);
        } else {
            newEndDate = addDaysToDate(initialTaskEnd, dayDelta);
            if (newEndDate < newStartDate) newEndDate = new Date(newStartDate);
        }

        // 타임라인 범위 내로 제한
        if (newStartDate < state.timelineStartDate) newStartDate = new Date(state.timelineStartDate);
        if (newEndDate > state.timelineEndDate) newEndDate = new Date(state.timelineEndDate);
        if (newStartDate > newEndDate) {
            if(resizeType === 'left') newStartDate = new Date(newEndDate);
            else newEndDate = new Date(newStartDate);
        }

        // 작업 데이터 업데이트 및 저장
        const taskIndex: number = state.tasks.findIndex(t => t.id === currentResizingTask);
        if (taskIndex !== -1) {
            state.tasks[taskIndex].start = formatDate(newStartDate);
            state.tasks[taskIndex].end = formatDate(newEndDate);
            markDirtyTask(currentResizingTask!);
            renderVisibleTasks();
        }

        // 리사이징 상태 초기화
        currentResizingTask = null;
        originalTaskDataRef = null;
        initialTaskStart = null;
        initialTaskEnd = null;
        taskBarElement = null;

        // 문서 레벨 이벤트 리스너 제거
        document.removeEventListener('mousemove', onResizeMouseMove);
        document.removeEventListener('mouseup', onResizeMouseUp);
    }
}
