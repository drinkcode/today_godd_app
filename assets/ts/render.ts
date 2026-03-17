import type { Task, ElementConfig } from './types';
import { state, DAY_WIDTH, ROW_HEIGHT, INDENT_WIDTH, BUFFER_SIZE, DEFAULT_CALENDAR_SETTINGS } from './config';
import { formatDate, addDaysToDate, dateDiffInDays, getTaskDepth, isTaskEffectivelyVisible, reorderTasksForHierarchy, applyPinToTopWithChildren, updateAllGroupDates, calculateGroupDates, getTasksDateRange, calculateBaselineVisualPosition, createElement, getBlockToMove, scrollToDate, updateBaselineAfterGroupToggle } from './utils';
import { getDefaultValues, markDirtyTask } from './data';
import { selectTask, updateSelectionUI, enableTaskSelection, addEventListenersToGroupItems, addEventListenersToTaskActions } from './tasks';
import { enableTimeLineDragAndDrop, enableTaskListDragAndDrop, enableTagGroupDragAndDrop } from './dragdrop';
import { enableTaskListResizing, enableTaskBarResizing, enableAIPanelResizing } from './resizing';
import { LS_KEY_TASK_LIST_WIDTH } from './constants';
import { isMobile, refreshMobileEditor } from './mobileEditor';
import { openEditTaskModal, refreshEditTaskModal } from './modal';
import { renderMiniTagChips } from './tagInput';
import { reorderTasksForTagGrouping, isVirtualTagGroup } from './tagSidebar';
import { highlightMatch, getDescriptionSnippet } from './searchEngine';
import { recomputeGlobalPriorities } from './priority';
import { canEditTask } from './permissions';

const SEARCH_ROW_HEIGHT = 56;

/** 담당자 아바타 HTML 생성 */
function renderAssigneeAvatar(task: Task): string {
    if (!task.assigneeMemberId) return '';
    const member = state.projectMembers.find(m => m.id === task.assigneeMemberId);
    if (!member) return '';
    const initial = member.name.charAt(0).toUpperCase();
    return `<span class="assignee-avatar" style="background:${member.color}" title="${member.name}">${initial}</span>`;
}

function getEffectiveRowHeight(): number {
    return state.searchQuery ? SEARCH_ROW_HEIGHT : ROW_HEIGHT;
}

// ========================================
// DOM 요소 참조
// ========================================

/** 작업 목록 패널 요소 */
export const taskListPanel = document.getElementById('taskListPanel') as HTMLElement;

/** 타임라인 헤더 상단 (월 표시) */
export const timelineHeaderTop = document.getElementById('timelineHeaderTop') as HTMLElement;

/** 타임라인 헤더 하단 (일 표시) */
export const timelineHeaderBottom = document.getElementById('timelineHeaderBottom') as HTMLElement;

/** 타임라인 그리드 컨테이너 */
export const timelineGrid = document.getElementById('timelineGrid') as HTMLElement;

/** 작업 목록 스크롤 가능 영역 */
export const taskListScrollable = document.getElementById('taskListScrollable') as HTMLElement;

/** 타임라인 스크롤 가능 영역 */
export const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;

/** 타임라인 콘텐츠 래퍼 */
export const timelineContentWrapper = document.querySelector('.timeline-content-wrapper') as HTMLElement;

/** 타임라인 패널 */
export const timelinePanel = document.getElementById('timelinePanel') as HTMLElement;

// ========================================
// 타임라인 그리드 요소
// ========================================

/** 타임라인 그리드 배경 (주말 표시용) */
let timelineGridBackground: HTMLElement | null = null;

/** 타임라인 그리드 선 */
let timelineGridLines: HTMLElement | null = null;

// ========================================
// 메인 렌더링 함수
// ========================================

/**
 * 간트 차트 전체를 렌더링하는 메인 함수
 * - 그룹 날짜 업데이트
 * - 작업 계층 구조 재정렬
 * - 타임라인 헤더 렌더링
 * - 그리드 라인 렌더링
 * - 가시적인 작업 렌더링
 * - 이벤트 리스너 설정
 */
/**
 * pinToToday 작업들의 날짜를 오늘로 업데이트합니다.
 */
function updatePinnedTaskDates(): void {
    const today = formatDate(new Date());
    const defaultValues = getDefaultValues();
    const duration = defaultValues.taskDuration || 1;
    const endDate = formatDate(addDaysToDate(new Date(), duration - 1));

    state.tasks.forEach(task => {
        if (task.pinToToday) {
            task.start = today;
            task.end = endDate;
        }
    });
}

/**
 * 모바일 환경에서 타임라인 범위를 자동 조정합니다.
 */
function adjustMobileTimelineRange(): void {
    if (window.innerWidth > 768 || state.tasks.length === 0) return;

    const range = getTasksDateRange(state.tasks);
    if (!range) return;

    const newStart = new Date(range.start);
    newStart.setDate(newStart.getDate() - 2);
    const newEnd = new Date(range.end);
    newEnd.setDate(newEnd.getDate() + 2);

    state.timelineStartDate = newStart;
    state.timelineEndDate = newEnd;
}

/**
 * 타임라인 범위 내 날짜 배열을 생성합니다.
 */
function buildDatesInRange(): Date[] {
    const start = new Date(state.timelineStartDate);
    const end = new Date(state.timelineEndDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    const dates: Date[] = [];
    const current = new Date(start);
    while (current <= end) {
        dates.push(new Date(current));
        current.setDate(current.getDate() + 1);
    }
    return dates;
}

/**
 * 월별 일수를 계산합니다.
 */
function calculateMonthDayCounts(dates: Date[]): Record<string, number> {
    return dates.reduce((months, date) => {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months[key] = (months[key] || 0) + 1;
        return months;
    }, {} as Record<string, number>);
}

/**
 * 타임라인 헤더 (월/일)를 렌더링합니다.
 */
function renderTimelineHeaders(dates: Date[], months: Record<string, number>): void {
    // 월 헤더
    timelineHeaderTop.innerHTML = Object.entries(months)
        .map(([month, count]) => {
            const w = count * DAY_WIDTH;
            return `<div class="timeline-month" style="min-width:${w}px;width:${w}px;border-right:1px solid #ccc;">${month}</div>`;
        }).join('');

    // 일 헤더
    timelineHeaderBottom.innerHTML = dates
        .map(date => {
            const weekend = (date.getDay() === 0 || date.getDay() === 6) ? ' weekend' : '';
            return `<div class="timeline-day${weekend}" style="min-width:${DAY_WIDTH}px;width:${DAY_WIDTH}px;">${date.getDate()}</div>`;
        }).join('');
}

/**
 * 그리드 배경/선 컨테이너를 선언형으로 생성합니다.
 */
function createGridContainers(): void {
    timelineGrid.innerHTML = '';

    const gridLayerStyle: Partial<CSSStyleDeclaration> = {
        position: 'absolute', top: '0', left: '0', width: '100%', height: '100%',
    };

    timelineGridBackground = createElement({
        tag: 'div', className: 'timeline-grid-background',
        style: { ...gridLayerStyle, zIndex: '-1' } as any,
    });

    timelineGridLines = createElement({
        tag: 'div', className: 'timeline-grid-lines',
        style: { ...gridLayerStyle, zIndex: '0' } as any,
    });

    timelineGrid.appendChild(timelineGridBackground);
    timelineGrid.appendChild(timelineGridLines);
}

/**
 * 검색/색상 필터를 적용하여 가시적 작업 캐시를 빌드
 */
function buildFilteredTasksCache(allTasks: Task[], tasksMap: Map<string, Task>): Task[] {
    // 텍스트 검색 활성 시 (계층 무시)
    if (state.searchQuery && (window as any).__searchEngine) {
        const engine = (window as any).__searchEngine;
        const colorFilter = state.colorFilter.size > 0 ? state.colorFilter : undefined;
        const results = engine.search(state.searchQuery, colorFilter);
        if (state.prioritySortMode === 'priority') {
            results.sort((a: any, b: any) => b.score - a.score);
        }
        return results.map((r: any) => r.task);
    }

    // 색상 필터만 적용 (계층 유지)
    let tasks = allTasks;
    if (state.colorFilter.size > 0) {
        const colorSet = state.colorFilter;
        tasks = tasks.filter(t => {
            const c = (t.color || '').toUpperCase();
            if (colorSet.has(c)) return true;
            // 그룹: 하위 작업 중 매칭 색상이 있으면 표시
            if (t.isGroup) {
                return allTasks.some(child =>
                    child.parentId === t.id && colorSet.has((child.color || '').toUpperCase())
                );
            }
            return false;
        });
    }

    // 기본: 가시성 필터 (접힌 그룹 하위 숨김)
    return tasks.filter(t => isTaskEffectivelyVisible(t.id, tasksMap));
}

/**
 * 간트 차트 전체를 렌더링하는 메인 함수 (파이프라인 패턴)
 */
export function renderGantt(): void {
    if (state.isRendering) {
        console.warn("renderGantt called while already rendering. Aborting.");
        return;
    }
    state.isRendering = true;
    state.renderCallCount++;

    // 첫 페인트 깜빡임 방지용 data-initial-view 속성 제거 (JS가 제어권 인수)
    const ganttContainer = document.getElementById('ganttContainer');
    if (ganttContainer) ganttContainer.removeAttribute('data-initial-view');

    try {
        // 1. 데이터 준비 파이프라인
        updatePinnedTaskDates();
        updateAllGroupDates(state.tasks);
        if (state.isTagGroupingActive) {
            state.allTasksReordered = reorderTasksForTagGrouping(state.tasks, state.selectedTagPath);
        } else {
            state.allTasksReordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
        }

        // 글로벌 우선순위 정렬 모드
        if (state.prioritySortMode === 'priority' && !state.isTagGroupingActive) {
            recomputeGlobalPriorities();
            const groups: Task[] = [];
            const nonGroups: Task[] = [];
            for (const t of state.allTasksReordered) {
                if (t.isGroup) groups.push(t);
                else nonGroups.push(t);
            }
            nonGroups.sort((a, b) => {
                const scoreA = state.globalPriorityCache.get(a.id) ?? 0;
                const scoreB = state.globalPriorityCache.get(b.id) ?? 0;
                return scoreB - scoreA;
            });
            state.allTasksReordered = [...nonGroups];
        }
        const tasksMap = new Map(state.allTasksReordered.map(t => [t.id, t]));

        // 2. 타임라인 범위 결정
        adjustMobileTimelineRange();
        state.datesInRange = buildDatesInRange();

        // 3. 헤더 렌더링
        const months = calculateMonthDayCounts(state.datesInRange);
        renderTimelineHeaders(state.datesInRange, months);

        // 4. 레이아웃 치수 설정
        const timelineWidth = state.datesInRange.length * DAY_WIDTH;
        timelineHeaderBottom.style.width = timelineWidth + 'px';
        timelineHeaderTop.style.width = timelineWidth + 'px';
        timelineContentWrapper.style.width = timelineWidth + 'px';

        // 5. 가시적 작업 캐시 (검색/색상 필터 적용)
        state.visibleTasksCache = buildFilteredTasksCache(state.allTasksReordered, tasksMap);
        const totalContentHeight = state.visibleTasksCache.length * getEffectiveRowHeight();
        timelineContentWrapper.style.height = `${totalContentHeight}px`;

        // 6. 뷰 모드에 따른 렌더링 분기
        const editorPanel = document.getElementById('editorPanel');
        const aiPanel = document.getElementById('aiPanel');

        if (state.viewMode === 'calendar') {
            // 캘린더 뷰: 작업 목록 숨기고 캘린더 렌더링

            // 기존 타임라인 요소 완전 제거
            timelineGrid.innerHTML = '';

            // 작업 목록 패널 숨기기 (내용은 유지)
            taskListPanel.style.display = 'none';
            timelinePanel.style.display = '';
            timelinePanel.style.width = '100%';

            // 에디터/AI 패널 숨기기
            if (editorPanel) editorPanel.style.display = 'none';
            if (aiPanel) aiPanel.style.display = 'none';
            document.body.classList.remove('editor-mode', 'panel-transitions');

            // 캘린더 뷰 렌더링
            renderCalendarView();
        } else if (state.viewMode === 'editor') {
            // 에디터 뷰: 작업 목록 + 에디터 + AI 패널

            // 타임라인 패널 숨기기
            timelinePanel.style.display = 'none';

            const hasNoTasks = state.tasks.length === 0;

            // 작업 0개 → 패널을 display: none 유지 (플래시 원천 차단)
            if (!hasNoTasks) {
                taskListPanel.style.display = 'flex';
                if (aiPanel) {
                    aiPanel.style.display = 'flex';
                    if (!aiPanel.classList.contains('collapsed')) {
                        document.body.classList.remove('ai-panel-collapsed');
                    }
                }
            } else {
                taskListPanel.style.display = 'none';
                if (aiPanel) aiPanel.style.display = 'none';
                document.body.classList.add('ai-panel-collapsed');
                const leftTrigger = document.getElementById('leftEdgeTrigger');
                const rightTrigger = document.getElementById('rightEdgeTrigger');
                if (leftTrigger) leftTrigger.style.display = 'block';
                if (rightTrigger) rightTrigger.style.display = 'block';
            }

            // 에디터 패널은 항상 표시
            if (editorPanel) editorPanel.style.display = 'flex';
            document.body.classList.add('editor-mode');

            // 첫 프레임 이후 transition 활성화
            requestAnimationFrame(() => {
                document.body.classList.add('panel-transitions');
            });

            // 저장된 AI 모델 라벨 즉시 복원 (동적 import 전)
            const savedModelLabel = localStorage.getItem('ai-selected-model-label');
            if (savedModelLabel) {
                const labelEl = document.getElementById('aiModelLabel');
                if (labelEl) labelEl.textContent = savedModelLabel;
            }

            // 작업 렌더링 (에디터 모드: 가상 스크롤 없이 전체 렌더링)
            renderTaskListItems(state.visibleTasksCache, 0, state.visibleTasksCache.length - 1, tasksMap);
            enableTaskSelection();
            addEventListenersToGroupItems();
            addEventListenersToTaskActions();
            addEventListenersToGroupToggleButtons();
            updateSelectionUI();

            // 리사이저
            if (!taskListPanel.querySelector('.task-list-resizer')) {
                taskListPanel.appendChild(createElement({ tag: 'div', className: 'task-list-resizer' }));
            }
            enableTaskListResizing();

            // AI 패널 리사이저
            if (aiPanel && !aiPanel.querySelector('.ai-panel-resizer')) {
                aiPanel.appendChild(createElement({ tag: 'div', className: 'ai-panel-resizer' }));
            }
            const savedAIWidth = localStorage.getItem('ai-panel-width');
            if (savedAIWidth && aiPanel) {
                aiPanel.style.width = savedAIWidth;
                document.documentElement.style.setProperty('--ai-panel-width', savedAIWidth);
            }
            enableAIPanelResizing();

            // 에디터 모드 초기화 (지연 로드)
            import('./editorMode').then(m => m.onEditorModeEnter());
        } else {
            // 타임라인 뷰: 기존 렌더링 방식

            // 작업 목록 패널이 숨겨진 경우 표시
            if (taskListPanel.style.display === 'none') {
                taskListPanel.style.display = 'flex';
            }
            timelinePanel.style.display = '';
            timelinePanel.style.width = '';

            // 에디터/AI 패널 숨기기
            if (editorPanel) editorPanel.style.display = 'none';
            if (aiPanel) aiPanel.style.display = 'none';
            document.body.classList.remove('editor-mode', 'panel-transitions');

            // 그리드 생성 및 렌더링
            createGridContainers();
            renderGridLines(totalContentHeight);

            // 작업 렌더링
            renderVisibleTasks();

            // 이벤트 및 리사이저
            setupScrollListeners();

            // 리사이저가 없으면 추가
            if (!taskListPanel.querySelector('.task-list-resizer')) {
                taskListPanel.appendChild(createElement({ tag: 'div', className: 'task-list-resizer' }));
            }
            enableTaskListResizing();
        }

        // 9. 모바일 에디터 갱신
        if (isMobile()) {
            refreshMobileEditor();
        }

        // 10. 데스크톱 편집 모달 갱신 (열려있는 경우)
        if (!isMobile()) {
            refreshEditTaskModal();
        }
    } finally {
        state.isRendering = false;
    }
}

// ========================================
// 그리드 및 타임라인 렌더링 함수
// ========================================

/**
 * 타임라인 그리드 라인과 주말 배경을 렌더링
 * @param totalHeight - 그리드의 전체 높이 (픽셀)
 */
function renderGridLines(totalHeight: number): void {
    if (!timelineGridBackground || !timelineGridLines) return;

    // 기존 내용 초기화
    timelineGridBackground!.innerHTML = '';
    timelineGridLines!.innerHTML = '';

    // 주말 배경 렌더링
    state.datesInRange.forEach((date, index) => {
        const dayOfWeek: number = date.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            const weekendBackground: HTMLElement = document.createElement('div');
            weekendBackground.className = 'timeline-grid-line weekend';
            weekendBackground.style.left = (index * DAY_WIDTH) + 'px';
            weekendBackground.style.width = DAY_WIDTH + 'px';
            weekendBackground.style.height = totalHeight ? totalHeight + 'px' : '100%';
            timelineGridBackground!.appendChild(weekendBackground);
        }
    });

    // 세로 그리드 라인 렌더링
    state.datesInRange.forEach((date, index) => {
        const line: HTMLElement = document.createElement('div');
        line.className = 'timeline-grid-line';
        line.style.left = (index * DAY_WIDTH) + 'px';
        line.style.height = totalHeight ? totalHeight + 'px' : '100%';
        timelineGridLines!.appendChild(line);
    });
}

// ========================================
// 스크롤 이벤트 처리 함수
// ========================================

/**
 * 스크롤 이벤트 리스너를 설정
 * 타임라인과 작업 목록의 스크롤을 동기화
 */
function setupScrollListeners(): void {
    // 기존 리스너 제거 (중복 방지)
    timelineScrollable.removeEventListener('scroll', handleTimelineScroll);
    taskListScrollable.removeEventListener('scroll', handleTaskListScroll);

    // 새 리스너 추가
    timelineScrollable.addEventListener('scroll', handleTimelineScroll);
    taskListScrollable.addEventListener('scroll', handleTaskListScroll);
}

/**
 * 타임라인 스크롤 이벤트 핸들러
 * 작업 목록의 수직 스크롤을 동기화하고 가시적인 작업을 다시 렌더링
 */
function handleTimelineScroll(): void {
    // 작업 목록의 수직 스크롤을 타임라인과 동기화
    taskListScrollable.scrollTop = timelineScrollable.scrollTop;

    // 가상 스크롤을 위해 가시적인 작업 다시 렌더링
    requestAnimationFrame(renderVisibleTasks);
}

/**
 * 작업 목록 스크롤 이벤트 핸들러
 * 타임라인의 수직 스크롤을 동기화하고 가시적인 작업을 다시 렌더링
 */
function handleTaskListScroll(): void {
    // 타임라인의 수직 스크롤을 작업 목록과 동기화
    timelineScrollable.scrollTop = taskListScrollable.scrollTop;

    // 가상 스크롤을 위해 가시적인 작업 다시 렌더링
    requestAnimationFrame(renderVisibleTasks);
}

// ========================================
// 가상 스크롤 및 가시적 작업 렌더링
// ========================================

/**
 * 현재 스크롤 위치에 따라 가시적인 작업만 렌더링 (가상 스크롤)
 * 성능 최적화를 위해 뷰포트에 보이는 작업과 버퍼 영역의 작업만 DOM에 추가
 */
/**
 * 뷰 전환 시 모든 작업을 렌더링 (가상 스크롤 없이)
 * 타임라인 뷰로 전환할 때 사용
 */
export function renderAllTasksForViewSwitch(): void {
    const tasksMap: Map<string, Task> = new Map(state.allTasksReordered.map(task => [task.id, task]));

    // 모든 작업 렌더링
    renderTaskListItems(state.visibleTasksCache, 0, state.visibleTasksCache.length - 1, tasksMap);
    renderTaskBars(state.visibleTasksCache, 0, state.visibleTasksCache.length - 1, tasksMap);

    // 이벤트 설정
    enableTaskSelection();
    addEventListenersToGroupItems();
    addEventListenersToTaskActions();
    addEventListenersToGroupToggleButtons();
    if (state.isTagGroupingActive) {
        enableTagGroupDragAndDrop();
    } else {
        enableTimeLineDragAndDrop();
        enableTaskListDragAndDrop();
    }
    enableTaskBarResizing();
    updateSelectionUI();
}

export function renderVisibleTasks(): void {
    // 캘린더 뷰에서는 타임라인 작업 렌더링 스킵
    if (state.viewMode === 'calendar') return;

    const tasksMap: Map<string, Task> = new Map(state.allTasksReordered.map(task => [task.id, task]));

    // 현재 스크롤 위치와 뷰포트 높이 계산
    // 모바일: taskListScrollable을 우선 사용, 데스크톱: timelineScrollable 사용
    const taskListScroll = taskListScrollable.scrollTop;
    const timelineScroll = timelineScrollable.scrollTop;
    const taskListHeight = taskListScrollable.clientHeight;
    const timelineHeight = timelineScrollable.clientHeight;

    // 둘 중 하나라도 보이는 것을 사용 (모바일 대응)
    const scrollTop: number = Math.max(taskListScroll, timelineScroll);
    const scrollHeight: number = Math.max(taskListHeight, timelineHeight);

    // 가시적인 작업의 인덱스 범위 계산 (버퍼 포함)
    const startIndex: number = Math.floor(scrollTop / getEffectiveRowHeight()) - BUFFER_SIZE;
    const endIndex: number = Math.ceil((scrollTop + scrollHeight) / getEffectiveRowHeight()) + BUFFER_SIZE;

    // 인덱스 범위를 유효한 범위로 제한
    state.visibleTasksStartIndex = Math.max(0, startIndex);
    state.visibleTasksEndIndex = Math.min(state.visibleTasksCache.length - 1, endIndex);

    // 작업 목록 항목 렌더링
    renderTaskListItems(state.visibleTasksCache, state.visibleTasksStartIndex, state.visibleTasksEndIndex, tasksMap);

    // 작업 바 렌더링
    renderTaskBars(state.visibleTasksCache, state.visibleTasksStartIndex, state.visibleTasksEndIndex, tasksMap);

    // 이벤트 설정
    // 이벤트 위임을 사용하는 함수는 한 번만 호출하면 됨 (내부에서 중복 방지)
    enableTaskSelection();               // 이벤트 위임 기반 (한 번만 초기화)

    // DOM 재생성 후 요소별 리스너가 필요한 기능들
    addEventListenersToGroupItems();     // 그룹 항목 클릭 이벤트
    addEventListenersToTaskActions();    // 작업 액션 버튼 이벤트
    addEventListenersToGroupToggleButtons(); // 그룹 토글 버튼 이벤트
    if (state.isTagGroupingActive) {
        enableTagGroupDragAndDrop();         // 태그 그룹 내 드래그앤드롭
    } else {
        enableTimeLineDragAndDrop();         // 타임라인 드래그앤드롭
        enableTaskListDragAndDrop();         // 작업 목록 드래그앤드롭
    }
    enableTaskBarResizing();             // 작업 바 리사이징
    updateSelectionUI();                 // DOM 재생성 후 선택 상태 복원
}

// ========================================
// 작업 목록 패널 렌더링 함수
// ========================================

/**
 * 작업 목록 패널에 가시적인 작업 항목들을 렌더링
 * @param visibleTasks - 렌더링할 작업 배열
 * @param startIndex - 렌더링 시작 인덱스
 * @param endIndex - 렌더링 종료 인덱스
 * @param tasksMap - 작업 ID로 작업을 찾기 위한 맵
 */
function renderTaskListItems(visibleTasks: Task[], startIndex: number, endIndex: number, tasksMap: Map<string, Task>): void {
    taskListScrollable.innerHTML = '';

    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
        const task = visibleTasks[i];
        const depth = getTaskDepth(task.id, tasksMap);

        const isVirtual = isVirtualTagGroup(task.id);

        // 액션 버튼 설정 (가상 태그 그룹은 액션 버튼 없음)
        const actionButtons: ElementConfig[] = isVirtual ? [] : [
            ...(task.isGroup ? [{
                tag: 'button', className: 'task-item-action-btn add-sub-group-btn',
                dataset: { parentId: task.id }, attrs: { title: 'Add Sub-Group' }, text: '+G',
            }] : []),
            {
                tag: 'button', className: 'task-item-action-btn add-sub-task-btn',
                dataset: { parentId: task.id }, attrs: { title: 'Add Sub-Task' }, text: '+T',
            },
        ];

        // 그룹 토글 + 이름 + 액션 버튼을 HTML로 구성
        const toggleHtml = task.isGroup ? `<span class="group-toggle">${task.isCollapsed ? '[+]' : '[-]'}</span>` : '';

        // description 매칭 스니펫 여부 사전 판단 (lineHeight 조건부 설정용)
        const hasSnippet = !!(state.searchQuery && task.description
            && task.description.toLowerCase().includes(state.searchQuery.toLowerCase()));

        const config: ElementConfig = {
            tag: 'div',
            className: [
                'task-item',
                task.isGroup ? 'task-group' : '',
                isVirtual ? 'tag-group-header' : '',
                state.selectedTaskIds.has(task.id) ? 'selected' : '',
                !canEditTask(task) && state.currentMember ? 'task-readonly' : '',
            ].filter(Boolean).join(' '),
            dataset: { taskId: task.id, taskIndex: i.toString() },
            style: {
                backgroundColor: task.isGroup ? task.color : '#fff',
                height: getEffectiveRowHeight() + 'px',
                lineHeight: hasSnippet ? 'normal' : getEffectiveRowHeight() + 'px',
                paddingLeft: (10 + depth * INDENT_WIDTH) + 'px',
                paddingTop: hasSnippet ? '4px' : '',
                position: 'absolute',
                top: (i * getEffectiveRowHeight()) + 'px',
                width: '100%',
            } as any,
            children: [
                { tag: 'div', className: 'task-item-actions', children: actionButtons },
            ],
        };

        const el = createElement(config);
        // toggleHtml + name + tags은 액션 버튼 앞에 삽입
        const tagsHtml = task.tags && task.tags.length > 0
            ? `<span class="task-item-tags">${renderMiniTagChips(task.tags)}</span>`
            : '';
        const nameHtml = state.searchQuery
            ? highlightMatch(task.name, state.searchQuery)
            : task.name;
        // 우선순위 점수 배지
        let priorityHtml = '';
        if (state.prioritySortMode === 'priority' && !task.isGroup) {
            const score = state.globalPriorityCache.get(task.id);
            if (score !== undefined && score > 0) {
                priorityHtml = `<span class="task-priority-badge" title="우선순위 점수: ${score.toFixed(1)}">★${score.toFixed(1)}</span>`;
            }
        }

        const assigneeHtml = renderAssigneeAvatar(task);
        const actionsDiv = el.querySelector('.task-item-actions');
        if (actionsDiv) {
            actionsDiv.insertAdjacentHTML('beforebegin', `${toggleHtml}${nameHtml}${tagsHtml}${priorityHtml}${assigneeHtml}`);
        }

        // 검색 시 description 매칭 스니펫
        if (hasSnippet) {
            const snippet = getDescriptionSnippet(task.description!, state.searchQuery);
            if (snippet && actionsDiv) {
                actionsDiv.insertAdjacentHTML('beforebegin',
                    `<div class="search-match-snippet">${snippet}</div>`);
            }
        }

        taskListScrollable.appendChild(el);
    }
}

// ========================================
// 작업 바 및 그룹 렌더링 함수
// ========================================

/**
 * 타임라인에 작업 바와 그룹 바를 렌더링
 * @param visibleTasks - 렌더링할 작업 배열
 * @param startIndex - 렌더링 시작 인덱스
 * @param endIndex - 렌더링 종료 인덱스
 * @param tasksMap - 작업 ID로 작업을 찾기 위한 맵
 */
/**
 * HEX 색상을 RGBA 문자열로 변환합니다.
 */
function hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 작업 바의 색상 스타일을 결정합니다.
 */
function getTaskBarStyle(task: Task, tasksMap: Map<string, Task>): Partial<CSSStyleDeclaration> {
    if (task.isGroup) {
        const groupColor = task.color || '#2196F3';
        return {
            backgroundColor: hexToRgba(groupColor, 0.3),
            borderColor: groupColor,
        };
    }

    // 하위 작업: 부모 그룹이 있으면 그 색상 기반
    if (task.parentId) {
        const parentTask = tasksMap.get(task.parentId);
        if (parentTask?.isGroup) {
            const parentColor = parentTask.color || '#2196F3';
            return {
                backgroundColor: state.useGroupColorForChildTasks
                    ? hexToRgba(parentColor, 0.1)
                    : (task.color || '#5cb85c'),
                borderLeft: `4px solid ${parentColor}`,
                borderRight: '1px solid #ddd',
                borderTop: '1px solid #ddd',
                borderBottom: '1px solid #ddd',
            };
        }
    }

    return { backgroundColor: task.color || '#5cb85c' };
}

/**
 * 그룹 토글 버튼 설정을 생성합니다.
 */
function buildGroupToggleConfig(task: Task, leftPx?: number): ElementConfig {
    const groupColor = task.color || '#2196F3';
    const style: Record<string, string> = {
        position: 'absolute',
        left: (leftPx !== undefined ? leftPx : 10) + 'px',
        top: '50%',
        transform: 'translateY(-50%)',
        width: '20px',
        height: '20px',
        backgroundColor: groupColor,
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        fontSize: '12px',
        fontWeight: 'bold',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: '1',
        zIndex: '10',
    };

    return {
        tag: 'div',
        className: 'group-toggle-button',
        text: task.isCollapsed ? '+' : '-',
        style: style as any,
        dataset: { taskId: task.id },
    };
}

/**
 * 작업 바의 위치/크기 정보를 계산합니다.
 */
function calculateBarDimensions(task: Task): { offsetDays: number; durationDays: number } | null {
    if (!task.start || !task.end) return null;

    const taskStart = new Date(task.start);
    const taskEnd = new Date(task.end);
    const visibleStart = taskStart < state.timelineStartDate ? state.timelineStartDate : taskStart;
    const visibleEnd = taskEnd > state.timelineEndDate ? state.timelineEndDate : taskEnd;

    if (visibleStart > visibleEnd) return null;

    return {
        offsetDays: dateDiffInDays(state.timelineStartDate, visibleStart),
        durationDays: dateDiffInDays(visibleStart, visibleEnd) + 1,
    };
}

/**
 * 타임라인에 작업 바와 그룹 바를 렌더링
 */
function renderTaskBars(visibleTasks: Task[], startIndex: number, endIndex: number, tasksMap: Map<string, Task>): void {
    // 기존 작업 바 컨테이너 제거
    timelineGrid.querySelectorAll('.task-bar-container').forEach(c => c.remove());

    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
        const task = visibleTasks[i];

        // 그룹 날짜 계산 (가상 태그 그룹은 이미 계산된 날짜 사용)
        if (task.isGroup && !isVirtualTagGroup(task.id)) {
            const groupDates = calculateGroupDates(task.id, state.tasks);
            task.start = groupDates.start;
            task.end = groupDates.end;
        }

        // 컨테이너 설정
        const isReadonly = !canEditTask(task) && state.currentMember;
        const containerConfig: ElementConfig = {
            tag: 'div',
            className: 'task-bar-container' + (isReadonly ? ' task-readonly' : ''),
            style: { top: `${i * getEffectiveRowHeight()}px`, height: getEffectiveRowHeight() + 'px' } as any,
            dataset: { taskId: task.id, taskIndex: i.toString() },
            children: [],
        };

        const dims = calculateBarDimensions(task);

        if (dims) {
            const { offsetDays, durationDays } = dims;

            // 바 요소 설정
            const barClassName = [
                'task-bar',
                task.isGroup ? 'task-bar-group' : '',
                isVirtualTagGroup(task.id) ? 'tag-group-bar' : '',
                (!task.isGroup && task.parentId && tasksMap.get(task.parentId)?.isGroup) ? 'task-bar-child' : '',
                state.selectedTaskIds.has(task.id) ? 'selected' : '',
            ].filter(Boolean).join(' ');

            const barStyle = {
                left: offsetDays * DAY_WIDTH + 'px',
                width: (durationDays * DAY_WIDTH - 2) + 'px',
                ...getTaskBarStyle(task, tasksMap),
            };

            const barChildren: ElementConfig[] = [];

            // 리사이저 (일반 작업만)
            if (!task.isGroup) {
                barChildren.push(
                    { tag: 'div', className: 'task-bar-resizer left', dataset: { taskId: task.id, type: 'left' } },
                    { tag: 'div', className: 'task-bar-resizer right', dataset: { taskId: task.id, type: 'right' } }
                );
            }

            const barConfig: ElementConfig = {
                tag: 'div',
                className: barClassName,
                style: barStyle as any,
                dataset: { taskId: task.id, taskIndex: i.toString() },
                text: state.taskNameOutsideBar ? undefined : task.name,
                children: barChildren,
            };

            containerConfig.children!.push(barConfig);

            // 그룹 토글 버튼
            if (task.isGroup) {
                containerConfig.children!.push(
                    buildGroupToggleConfig(task, offsetDays * DAY_WIDTH - 25)
                );
            }

            // 외부 라벨
            if (state.taskNameOutsideBar) {
                const labelLeft = offsetDays * DAY_WIDTH + (durationDays * DAY_WIDTH - 2) + 5;
                containerConfig.children!.push({
                    tag: 'div',
                    className: 'task-bar-label',
                    text: task.name,
                    style: { position: 'absolute', left: labelLeft + 'px', top: '50%' } as any,
                });
            }

            // 담당자 아바타 (바 안쪽 오른쪽)
            if (task.assigneeMemberId && !task.isGroup) {
                const member = state.projectMembers.find(m => m.id === task.assigneeMemberId);
                if (member) {
                    barChildren.push({
                        tag: 'span',
                        className: 'task-bar-assignee',
                        text: member.name.charAt(0).toUpperCase(),
                        style: { background: member.color } as any,
                        attrs: { title: member.name },
                    });
                }
            }
        } else if (task.isGroup) {
            // 날짜 없는 그룹: 토글 버튼만
            containerConfig.children!.push(buildGroupToggleConfig(task));
        }

        timelineGrid.appendChild(createElement(containerConfig));
    }

    renderBaselineIfExists();
}

/**
 * 베이스라인이 설정되어 있으면 렌더링
 * 베이스라인은 특정 작업의 상단에 수평선으로 표시됨
 */
function renderBaselineIfExists(): void {
    if (state.baselineTaskId === null && (state.baselinePosition === null || state.baselinePosition < 0)) return;

    const actualPosition = calculateBaselineVisualPosition(state.tasks);
    if (actualPosition === null || actualPosition < 0) return;

    timelineGrid.appendChild(createElement({
        tag: 'div',
        className: 'baseline',
        style: { top: `${actualPosition * getEffectiveRowHeight()}px` } as any,
    }));
}

// ========================================
// 리사이징 기능
// ========================================

// ========================================
// 캘린더 뷰 렌더링 함수
// ========================================

/**
 * 캘린더 뷰를 렌더링합니다.
 * 작업들을 날짜별로 그룹화하여 세로로 쌓는 형태로 표시합니다.
 */
function renderCalendarView(): void {
    // 타임라인 그리드 완전 초기화
    timelineGrid.innerHTML = '';

    // 기존 그리드 배경/라인 제거를 위해 클래스 확인
    timelineGrid.querySelectorAll('.timeline-grid-background, .timeline-grid-lines').forEach(el => {
        el.remove();
    });

    // 날짜별로 작업 그룹화
    const tasksByDate = groupTasksByDate(state.visibleTasksCache);

    // 캘린더 컨테이너 생성
    const calendarContainer = createElement({
        tag: 'div',
        className: 'calendar-view-container',
        style: {
            position: 'relative',
            width: (state.datesInRange.length * DAY_WIDTH) + 'px',
            minHeight: state.calendarViewSettings.columnMinHeight + 'px',
            display: 'flex',
            flexDirection: 'row'
        } as any
    });

    // 각 날짜별 컬럼 생성
    state.datesInRange.forEach((date, index) => {
        const dateStr = formatDate(date);
        const tasksForDate = tasksByDate[dateStr] || [];
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;

        // 날짜 컬럼 생성
        const dateColumn = createElement({
            tag: 'div',
            className: `calendar-date-column ${isWeekend ? 'weekend' : ''}`,
            dataset: { date: dateStr },
            style: {
                position: 'absolute',
                left: (index * DAY_WIDTH) + 'px',
                width: DAY_WIDTH + 'px',
                minHeight: state.calendarViewSettings.columnMinHeight + 'px',
                borderRight: '1px solid #ddd',
                backgroundColor: isWeekend ? 'rgba(200, 200, 200, 0.1)' : 'transparent',
                padding: '4px 2px',
                boxSizing: 'border-box'
            } as any
        });

        // 작업 카드들 렌더링
        tasksForDate.forEach((task, taskIndex) => {
            const taskCard = createTaskCard(task, taskIndex);
            dateColumn.appendChild(taskCard);
        });

        calendarContainer.appendChild(dateColumn);
    });

    timelineGrid.appendChild(calendarContainer);

    // 캘린더 뷰 높이 조정
    const taskCounts = Object.values(tasksByDate).map(tasks => tasks.length);
    const maxTasks = taskCounts.length > 0 ? Math.max(...taskCounts) : 0;
    const requiredHeight = Math.max(
        state.calendarViewSettings.columnMinHeight,
        maxTasks * (state.calendarViewSettings.cardHeight + state.calendarViewSettings.cardMargin) + 20
    );
    timelineContentWrapper.style.height = requiredHeight + 'px';

    // 스크롤 위치 초기화
    timelineScrollable.scrollTop = 0;

    // 캘린더 뷰에서도 이벤트 핸들러 설정
    setupCalendarViewEvents();
}

/**
 * 작업들을 날짜별로 그룹화합니다.
 * @param tasks - 그룹화할 작업 배열
 * @returns 날짜를 키로, 작업 배열을 값으로 하는 객체
 */
function groupTasksByDate(tasks: Task[]): Record<string, Task[]> {
    const grouped: Record<string, Task[]> = {};

    tasks.forEach(task => {
        if (!task.start || !task.end) return;

        const startDate = new Date(task.start);
        const endDate = new Date(task.end);

        // 작업이 걸쳐있는 모든 날짜에 추가
        const current = new Date(startDate);
        while (current <= endDate) {
            const dateStr = formatDate(current);
            if (!grouped[dateStr]) {
                grouped[dateStr] = [];
            }
            grouped[dateStr].push(task);
            current.setDate(current.getDate() + 1);
        }
    });

    return grouped;
}

/**
 * 작업 카드를 생성합니다.
 * @param task - 카드로 만들 작업
 * @param index - 카드의 인덱스 (위치 계산용)
 * @returns 생성된 카드 요소
 */
function createTaskCard(task: Task, index: number): HTMLElement {

    const cardStyle: Partial<CSSStyleDeclaration> = {
        position: 'relative',
        height: state.calendarViewSettings.cardHeight + 'px',
        marginBottom: state.calendarViewSettings.cardMargin + 'px',
        padding: '4px',
        borderRadius: '4px',
        fontSize: '11px',
        cursor: 'pointer',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
        lineHeight: (state.calendarViewSettings.cardHeight - 8) + 'px'
    };

    // 그룹인 경우와 일반 작업인 경우 스타일 구분
    if (task.isGroup) {
        cardStyle.backgroundColor = task.color || '#2196F3';
        cardStyle.color = 'white';
        cardStyle.fontWeight = 'bold';
        cardStyle.border = '1px solid ' + (task.color || '#2196F3');
    } else {
        cardStyle.backgroundColor = hexToRgba(task.color || '#5cb85c', 0.3);
        cardStyle.border = '1px solid ' + (task.color || '#5cb85c');
        cardStyle.color = '#333';
    }

    // 선택된 작업 강조
    const isSelected = state.selectedTaskIds.has(task.id);
    if (isSelected) {
        cardStyle.boxShadow = '0 0 4px rgba(0,0,0,0.5)';
        cardStyle.border = '2px solid #333';
    }

    const el = createElement({
        tag: 'div',
        className: `calendar-task-card ${task.isGroup ? 'group-card' : 'task-card'} ${isSelected ? 'selected' : ''}`,
        dataset: { taskId: task.id },
        style: cardStyle as any,
        text: task.name,
        attrs: { title: task.name + (task.description ? '\n\n' + task.description : '') }
    });

    // 캘린더 카드에 담당자 아바타 추가
    const avatarHtml = renderAssigneeAvatar(task);
    if (avatarHtml) {
        el.insertAdjacentHTML('beforeend', avatarHtml);
    }

    return el;
}

/**
 * 캘린더 뷰의 이벤트 핸들러를 설정합니다.
 */
function setupCalendarViewEvents(): void {
    // 카드 클릭 이벤트
    const taskCards = document.querySelectorAll('.calendar-task-card');
    taskCards.forEach(card => {
        card.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = (card as HTMLElement).dataset.taskId;
            if (taskId) {
                selectTask(taskId, e as MouseEvent);
            }
        });

        // 더블 클릭으로 편집
        card.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const taskId = (card as HTMLElement).dataset.taskId;
            if (taskId && !state.isEditLocked) {
                // 직접 모달 열기
                openEditTaskModal(taskId);
            }
        });
    });
}

// ========================================
// 이벤트 핸들러 설정 함수
// ========================================

/**
 * 그룹 토글 버튼에 이벤트 리스너 추가
 * 그룹을 접고 펼치는 기능을 제공
 */
function addEventListenersToGroupToggleButtons(): void {
    const toggleButtons = document.querySelectorAll('.group-toggle-button');
    toggleButtons.forEach(button => {
        // 중복 방지를 위해 기존 리스너 제거
        button.removeEventListener('click', groupToggleButtonClickHandler);
        button.addEventListener('click', groupToggleButtonClickHandler);
    });
}

/**
 * 그룹 토글 버튼 클릭 핸들러
 * 그룹의 접힘/펼침 상태를 토글하고 UI를 업데이트
 */
async function groupToggleButtonClickHandler(this: Element, e: Event): Promise<void> {
    const mouseEvent = e as MouseEvent;
    mouseEvent.stopPropagation();
    mouseEvent.preventDefault();

    const taskId = (this as HTMLElement).dataset.taskId || '';

    // 가상 태그 그룹 토글
    if (isVirtualTagGroup(taskId)) {
        const tagPath = taskId.replace('__tag_group_', '');
        state.tagTreeCollapsedState[tagPath] = !state.tagTreeCollapsedState[tagPath];
        renderGantt();
        return;
    }

    const groupTask = state.tasks.find(t => t.id === taskId);

    if (groupTask && groupTask.isGroup) {
        // 그룹 상태 토글
        groupTask.isCollapsed = !groupTask.isCollapsed;

        // 베이스라인 위치 업데이트
        updateBaselineAfterGroupToggle(state.tasks);

        // 변경사항 저장 및 다시 렌더링
        markDirtyTask(taskId);
        renderGantt();
    }
}
