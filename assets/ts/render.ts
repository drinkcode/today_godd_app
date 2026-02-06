/// <reference path="types.ts" />

// ========================================
// DOM 요소 참조
// ========================================

/** 작업 목록 패널 요소 */
const taskListPanel = document.getElementById('taskListPanel') as HTMLElement;

/** 타임라인 헤더 상단 (월 표시) */
const timelineHeaderTop = document.getElementById('timelineHeaderTop') as HTMLElement;

/** 타임라인 헤더 하단 (일 표시) */
const timelineHeaderBottom = document.getElementById('timelineHeaderBottom') as HTMLElement;

/** 타임라인 그리드 컨테이너 */
const timelineGrid = document.getElementById('timelineGrid') as HTMLElement;

/** 작업 목록 스크롤 가능 영역 */
const taskListScrollable = document.getElementById('taskListScrollable') as HTMLElement;

/** 타임라인 스크롤 가능 영역 */
const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;

/** 타임라인 콘텐츠 래퍼 */
const timelineContentWrapper = document.querySelector('.timeline-content-wrapper') as HTMLElement;

// ========================================
// 타임라인 그리드 요소
// ========================================

/** 타임라인 그리드 배경 (주말 표시용) */
let timelineGridBackground: HTMLElement | null = null;

/** 타임라인 그리드 선 */
let timelineGridLines: HTMLElement | null = null;

// ========================================
// 가상 스크롤 관련 변수
// ========================================

/** 현재 보이는 작업의 시작 인덱스 */
let visibleTasksStartIndex: number = 0;

/** 현재 보이는 작업의 끝 인덱스 */
let visibleTasksEndIndex: number = 0;

/** 가상 스크롤 버퍼 크기 (뷰포트 위아래에 추가로 렌더링할 항목 수) */
const BUFFER_SIZE: number = 20;

/** 계층 구조에 따라 재정렬된 모든 작업 */
let allTasksReordered: Task[] = [];

/** 필터링된 가시적인 작업 캐시 */
let visibleTasksCache: Task[] = [];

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
function renderGantt(): void {
    // 렌더링 중복 방지
    if (isRenderingGantt) {
        console.warn("renderGantt called while already rendering. Aborting to prevent loop. Call count:", renderGanttCallCount);
        return;
    }
    isRenderingGantt = true;
    renderGanttCallCount++;

    try {
        // pinToToday가 활성화된 작업/그룹의 날짜를 오늘로 업데이트
        const today = formatDate(new Date());
        tasks.forEach(task => {
            if (task.pinToToday) {
                const defaultValues = getDefaultValues();
                const duration = defaultValues.taskDuration || 1;
                const endDate = addDaysToDate(new Date(), duration - 1);
                task.start = today;
                task.end = formatDate(endDate);
            }
        });

        // 렌더링 전에 모든 그룹의 날짜를 업데이트
        updateAllGroupDates(tasks);

        // 작업을 계층 구조에 따라 재정렬
        allTasksReordered = reorderTasksForHierarchy(tasks); 
        const tasksMap: Map<string, Task> = new Map(allTasksReordered.map(task => [task.id, task]));

        // 모바일 환경 체크 (768px 이하)
        if (window.innerWidth <= 768 && tasks.length > 0) {
            const range = getTasksDateRange(tasks);
            if (range) {
                // 모든 작업이 보이도록 타임라인 범위 확장 (앞뒤로 2일 버퍼)
                const newStart = new Date(range.start);
                newStart.setDate(newStart.getDate() - 2);
                const newEnd = new Date(range.end);
                newEnd.setDate(newEnd.getDate() + 2);
                
                // 전역 날짜 설정 업데이트
                currentTimelineStartDate = newStart;
                currentTimelineEndDate = newEnd;
            }
        }

        // 타임라인 범위 내의 날짜 배열 생성
        datesInRange = [];
        const start: Date = new Date(currentTimelineStartDate);
        const end: Date = new Date(currentTimelineEndDate);
        
        // 시간을 0으로 설정하여 날짜만 비교
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);
        
        // 시작일부터 종료일까지의 모든 날짜를 배열에 추가
        let currentDateIterator: Date = new Date(start);
        while (currentDateIterator <= end) {
            datesInRange.push(new Date(currentDateIterator));
            currentDateIterator.setDate(currentDateIterator.getDate() + 1);
        }

        // 월별 일수 계산
        const months: { [key: string]: number } = {}; 
        datesInRange.forEach(date => { 
            const monthYear: string = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; 
            if (!months[monthYear]) months[monthYear] = 0; 
            months[monthYear]++; 
        });
        
        // 월 헤더 HTML 생성
        let monthHtml: string = ''; 
        for (const month in months) { 
            const monthWidth: number = months[month] * DAY_WIDTH;
            monthHtml += `<div class="timeline-month" style="min-width: ${monthWidth}px; width: ${monthWidth}px; border-right: 1px solid #ccc;">${month}</div>`; 
        }
        timelineHeaderTop.innerHTML = monthHtml;
        
        // 일 헤더 HTML 생성 (주말 표시 포함)
        let daysHtml: string = ''; 
        datesInRange.forEach(date => { 
            const dayOfWeek: number = date.getDay();
            const weekendClass: string = (dayOfWeek === 0 || dayOfWeek === 6) ? ' weekend' : '';
            daysHtml += `<div class="timeline-day${weekendClass}" style="min-width: ${DAY_WIDTH}px; width: ${DAY_WIDTH}px;">${date.getDate()}</div>`; 
        });
        timelineHeaderBottom.innerHTML = daysHtml; 
        
        // 타임라인 전체 너비 설정
        const timelineWidth: number = datesInRange.length * DAY_WIDTH;
        timelineHeaderBottom.style.width = timelineWidth + 'px';
        timelineHeaderTop.style.width = timelineWidth + 'px';
        timelineContentWrapper.style.width = timelineWidth + 'px';

        // 가시적인 작업만 필터링하여 캐싱
        visibleTasksCache = allTasksReordered.filter(task => isTaskEffectivelyVisible(task.id, tasksMap));
        const totalContentHeight: number = visibleTasksCache.length * ROW_HEIGHT;
        timelineContentWrapper.style.height = `${totalContentHeight}px`;
        
        // 타임라인 그리드 초기화
        timelineGrid.innerHTML = '';
        
        // 그리드 배경 요소 생성 (주말 표시용)
        timelineGridBackground = document.createElement('div');
        timelineGridBackground.className = 'timeline-grid-background';
        timelineGridBackground.style.position = 'absolute';
        timelineGridBackground.style.top = '0';
        timelineGridBackground.style.left = '0';
        timelineGridBackground.style.width = '100%';
        timelineGridBackground.style.height = '100%';
        timelineGridBackground.style.zIndex = '-1';
        
        // 그리드 선 요소 생성
        timelineGridLines = document.createElement('div');
        timelineGridLines.className = 'timeline-grid-lines';
        timelineGridLines.style.position = 'absolute';
        timelineGridLines.style.top = '0';
        timelineGridLines.style.left = '0';
        timelineGridLines.style.width = '100%';
        timelineGridLines.style.height = '100%';
        timelineGridLines.style.zIndex = '0';
        
        timelineGrid.appendChild(timelineGridBackground);
        timelineGrid.appendChild(timelineGridLines);
        
        // 그리드 라인 렌더링
        renderGridLines(totalContentHeight);
        
        // 가시적인 작업 렌더링
        renderVisibleTasks();
        
        // 스크롤 이벤트 리스너 설정
        setupScrollListeners();
        
        // 작업 목록 리사이저 추가
        const resizer: HTMLElement = document.createElement('div');
        resizer.className = 'task-list-resizer';
        taskListPanel.appendChild(resizer);
        
        // 작업 목록 리사이징 기능 활성화
        enableTaskListResizing();
    } finally {
        isRenderingGantt = false;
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
    datesInRange.forEach((date, index) => {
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
    datesInRange.forEach((date, index) => {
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
function renderVisibleTasks(): void {
    const tasksMap: Map<string, Task> = new Map(allTasksReordered.map(task => [task.id, task]));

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
    const startIndex: number = Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE;
    const endIndex: number = Math.ceil((scrollTop + scrollHeight) / ROW_HEIGHT) + BUFFER_SIZE;

    // 인덱스 범위를 유효한 범위로 제한
    visibleTasksStartIndex = Math.max(0, startIndex);
    visibleTasksEndIndex = Math.min(visibleTasksCache.length - 1, endIndex);

    // 작업 목록 항목 렌더링
    renderTaskListItems(visibleTasksCache, visibleTasksStartIndex, visibleTasksEndIndex, tasksMap);

    // 작업 바 렌더링
    renderTaskBars(visibleTasksCache, visibleTasksStartIndex, visibleTasksEndIndex, tasksMap);

    // 이벤트 리스너 재설정 (새로 렌더링된 요소들에 대해)
    // 외부 파일(tasks.ts, dragdrop.ts)에서 정의된 함수들
    addEventListenersToGroupItems();      // 그룹 항목 클릭 이벤트
    addEventListenersToTaskActions();     // 작업 액션 버튼 이벤트
    addEventListenersToGroupToggleButtons(); // 그룹 토글 버튼 이벤트
    enableTimeLineDragAndDrop();          // 타임라인 드래그앤드롭
    enableTaskListDragAndDrop();          // 작업 목록 드래그앤드롭
    enableTaskBarResizing();              // 작업 바 리사이징
    enableTaskSelection();                // 작업 선택 기능
    updateSelectionUI();                   // DOM 재생성 후 선택 상태 복원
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
    // 기존 내용 초기화
    taskListScrollable.innerHTML = '';
    
    // 가시적인 범위의 작업들만 렌더링
    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
        const task: Task = visibleTasks[i];
        const depth: number = getTaskDepth(task.id, tasksMap);
        const taskItemClass: string = task.isGroup ? 'task-item task-group' : 'task-item';
        const itemBackgroundColor: string = task.isGroup ? task.color : '#fff';
        
        // 그룹 토글 표시기 생성
        let groupToggleIndicator: string = '';
        if (task.isGroup) {
            groupToggleIndicator = `<span class="group-toggle">${task.isCollapsed ? '[+]' : '[-]'}</span>`;
        }
        
        // 계층 깊이에 따른 들여쓰기 스타일
        const indentStyle: string = `padding-left: ${10 + depth * INDENT_WIDTH}px;`;
        const taskItemStyle: string = `background-color: ${itemBackgroundColor}; height: ${ROW_HEIGHT}px; line-height: ${ROW_HEIGHT}px; ${indentStyle}`;
        const selectedClass: string = (task.id === selectedTaskId) ? ' selected' : '';
        
        // 작업 액션 버튼 HTML 생성
        let taskActionsHtml: string = '<div class="task-item-actions">';
        if (task.isGroup) {
            taskActionsHtml += `<button class="task-item-action-btn add-sub-group-btn" data-parent-id="${task.id}" title="Add Sub-Group">+G</button>`;
        }
        taskActionsHtml += `<button class="task-item-action-btn add-sub-task-btn" data-parent-id="${task.id}" title="Add Sub-Task">+T</button>`;
        taskActionsHtml += '</div>';
        
        // 절대 위치 계산
        const topPosition: number = i * ROW_HEIGHT;
        
        // 작업 항목 요소 생성 및 추가
        const taskItemElement: HTMLElement = document.createElement('div');
        taskItemElement.className = `${taskItemClass}${selectedClass}`;
        taskItemElement.dataset.taskId = task.id;
        taskItemElement.dataset.taskIndex = i.toString();
        taskItemElement.style.cssText = `${taskItemStyle}; position: absolute; top: ${topPosition}px; width: 100%;`;
        taskItemElement.innerHTML = `${groupToggleIndicator}${task.name}${taskActionsHtml}`;
        
        taskListScrollable.appendChild(taskItemElement);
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
function renderTaskBars(visibleTasks: Task[], startIndex: number, endIndex: number, tasksMap: Map<string, Task>): void {
    // 기존 작업 바 컨테이너 제거
    const taskBarContainers: NodeListOf<Element> = timelineGrid.querySelectorAll('.task-bar-container');
    taskBarContainers.forEach(container => container.remove());
    
    // 가시적인 범위의 작업 바 렌더링
    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
        const task: Task = visibleTasks[i];
        
        // 작업 바 컨테이너의 수직 위치 계산
        const topPosition: number = i * ROW_HEIGHT;
        
        // 작업 바 컨테이너 생성
        const taskBarContainer: HTMLElement = document.createElement('div');
        taskBarContainer.className = 'task-bar-container';
        taskBarContainer.style.top = `${topPosition}px`;
        taskBarContainer.style.height = ROW_HEIGHT + 'px';
        taskBarContainer.dataset.taskId = task.id;
        taskBarContainer.dataset.taskIndex = i.toString();

        
        // 그룹인 경우 하위 작업들의 날짜를 기반으로 날짜 계산
        if (task.isGroup) {
            const groupDates = calculateGroupDates(task.id, tasks);
            task.start = groupDates.start;
            task.end = groupDates.end;
        }
        
        // 날짜가 있는 작업과 그룹 모두 렌더링
        if (task.start && task.end) {
            // 작업의 시작일과 종료일을 Date 객체로 변환
            const taskStart: Date = new Date(task.start); 
            const taskEnd: Date = new Date(task.end);
            
            // 타임라인 범위 내에서 보이는 부분만 계산
            const visibleTaskStart: Date = taskStart < currentTimelineStartDate ? currentTimelineStartDate : taskStart;
            const visibleTaskEnd: Date = taskEnd > currentTimelineEndDate ? currentTimelineEndDate : taskEnd;
            
            // 가시적인 기간이 있는 경우에만 렌더링
            if (visibleTaskStart <= visibleTaskEnd) {
                // 작업 바의 위치와 너비 계산
                const offsetDays: number = dateDiffInDays(currentTimelineStartDate, visibleTaskStart);
                const durationDays: number = dateDiffInDays(visibleTaskStart, visibleTaskEnd) + 1;
                
                // 작업 바 요소 생성
                const bar: HTMLElement = document.createElement('div');
                const selectedBarClass: string = (task.id === selectedTaskId) ? ' selected' : '';
                bar.className = 'task-bar' + selectedBarClass; 
                bar.dataset.taskId = task.id;
                bar.dataset.taskIndex = i.toString();
                bar.style.left = offsetDays * DAY_WIDTH + 'px';
                bar.style.width = durationDays * DAY_WIDTH - 2 + 'px';
                
                // 작업 유형에 따른 색상 설정
                if (task.isGroup) {
                    // 그룹 바 스타일 설정
                    bar.classList.add('task-bar-group');
                    const groupColor = task.color || '#2196F3';
                    
                    // 16진수 색상을 RGBA로 변환 (투명도 포함)
                    const r = parseInt(groupColor.slice(1, 3), 16);
                    const g = parseInt(groupColor.slice(3, 5), 16);
                    const b = parseInt(groupColor.slice(5, 7), 16);
                    bar.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.3)`;
                    bar.style.borderColor = groupColor;
                    
                    // 그룹 바의 왼쪽에 토글 버튼 추가
                    const toggleButtonLeft = offsetDays * DAY_WIDTH - 25;
                    
                    const toggleButton = document.createElement('div');
                    toggleButton.className = 'group-toggle-button';
                    toggleButton.textContent = task.isCollapsed ? '+' : '-';
                    toggleButton.style.position = 'absolute';
                    toggleButton.style.left = toggleButtonLeft + 'px';
                    toggleButton.style.top = '50%';
                    toggleButton.style.transform = 'translateY(-50%)';
                    toggleButton.style.width = '20px';
                    toggleButton.style.height = '20px';
                    toggleButton.style.backgroundColor = groupColor;
                    toggleButton.style.color = 'white';
                    toggleButton.style.border = 'none';
                    toggleButton.style.borderRadius = '4px';
                    toggleButton.style.fontSize = '12px';
                    toggleButton.style.fontWeight = 'bold';
                    toggleButton.style.cursor = 'pointer';
                    toggleButton.style.display = 'flex';
                    toggleButton.style.alignItems = 'center';
                    toggleButton.style.justifyContent = 'center';
                    toggleButton.style.lineHeight = '1';
                    toggleButton.style.zIndex = '10';
                    toggleButton.dataset.taskId = task.id;
                    
                    taskBarContainer.appendChild(toggleButton);
                } else {
                    // 일반 작업인 경우 상위 그룹 확인
                    if (task.parentId) {
                        const parentTask = tasksMap.get(task.parentId);
                        if (parentTask && parentTask.isGroup) {
                            // 그룹에 속한 하위 작업 스타일 적용
                            bar.classList.add('task-bar-child');
                            const parentColor = parentTask.color || '#2196F3';
                            
                            // 상위 그룹 색상을 연한 배경색으로 변환
                            const r = parseInt(parentColor.slice(1, 3), 16);
                            const g = parseInt(parentColor.slice(3, 5), 16);
                            const b = parseInt(parentColor.slice(5, 7), 16);
                            
                            // 설정에 따라 배경색 적용
                            if (useGroupColorForChildTasks) {
                                bar.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.1)`;
                            } else {
                                bar.style.backgroundColor = task.color || '#5cb85c';
                            }
                            
                            // 왼쪽 테두리에 상위 그룹 색상 표시
                            bar.style.borderLeft = `4px solid ${parentColor}`;
                            bar.style.borderRight = '1px solid #ddd';
                            bar.style.borderTop = '1px solid #ddd';
                            bar.style.borderBottom = '1px solid #ddd';
                        } else {
                            // 그룹에 속하지 않은 작업
                            bar.style.backgroundColor = task.color || '#5cb85c';
                        }
                    } else {
                        // 최상위 레벨 작업
                        bar.style.backgroundColor = task.color || '#5cb85c';
                    }
                }
                
                // 작업명 표시 위치 설정
                if (taskNameOutsideBar) {
                    // 작업명을 바 외부에 표시
                    bar.classList.add('name-outside');
                    bar.innerHTML = '';
                    
                    const labelWidth: number = durationDays * DAY_WIDTH - 2;
                    const labelLeft: number = offsetDays * DAY_WIDTH + labelWidth + 5;
                    
                    const label: HTMLElement = document.createElement('div');
                    label.className = 'task-bar-label';
                    label.textContent = task.name;
                    label.style.position = 'absolute';
                    label.style.left = labelLeft + 'px';
                    label.style.top = '50%';
                    taskBarContainer.appendChild(label);
                } else {
                    // 작업명을 바 내부에 표시
                    bar.classList.remove('name-outside');
                    bar.textContent = task.name;
                }

                // 일반 작업에만 리사이저 추가 (그룹 제외)
                if (!task.isGroup) {
                    // 왼쪽 리사이저
                    const leftResizer: HTMLElement = document.createElement('div');
                    leftResizer.className = 'task-bar-resizer left';
                    leftResizer.dataset.taskId = task.id;
                    leftResizer.dataset.type = 'left';
                    bar.appendChild(leftResizer);

                    // 오른쪽 리사이저
                    const rightResizer: HTMLElement = document.createElement('div');
                    rightResizer.className = 'task-bar-resizer right';
                    rightResizer.dataset.taskId = task.id;
                    rightResizer.dataset.type = 'right';
                    bar.appendChild(rightResizer);
                }

                taskBarContainer.appendChild(bar);
            }
        } else if (task.isGroup) {
            // 날짜가 없는 그룹에도 토글 버튼 추가
            const toggleButton = document.createElement('button');
            toggleButton.className = 'group-toggle-button';
            toggleButton.textContent = task.isCollapsed ? '+' : '-';
            const groupColor = task.color || '#2196F3';
            
            // 인라인 스타일로 중요도 설정 (CSS 우선순위 보장)
            toggleButton.setAttribute('style', `
                position: absolute !important;
                left: 10px !important;
                top: 50% !important;
                transform: translateY(-50%) !important;
                width: 20px !important;
                height: 20px !important;
                background: ${groupColor} !important;
                color: white !important;
                border: none !important;
                border-radius: 4px !important;
                font-size: 12px !important;
                font-weight: bold !important;
                cursor: pointer !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                line-height: 1 !important;
                z-index: 1000 !important;
                margin: 0 !important;
                padding: 0 !important;
                box-sizing: border-box !important;
            `);
            toggleButton.dataset.taskId = task.id;
            
            taskBarContainer.appendChild(toggleButton);
        }
        timelineGrid.appendChild(taskBarContainer);
    }
    
    // 베이스라인 렌더링 (존재하는 경우)
    renderBaselineIfExists();
}

/**
 * 베이스라인이 설정되어 있으면 렌더링
 * 베이스라인은 특정 작업의 상단에 수평선으로 표시됨
 */
function renderBaselineIfExists(): void {
    if (baselineTaskId !== null || (baselinePosition !== null && baselinePosition >= 0)) {
        const actualBaselinePosition = calculateBaselineVisualPosition(tasks);
        
        if (actualBaselinePosition !== null && actualBaselinePosition >= 0) {
            const baseline = document.createElement('div');
            baseline.className = 'baseline';
            // 베이스라인은 해당 행의 상단 가장자리에 표시
            baseline.style.top = `${actualBaselinePosition * ROW_HEIGHT}px`;
            timelineGrid.appendChild(baseline);
        }
    }
}

// ========================================
// 리사이징 기능
// ========================================

/**
 * 작업 목록 패널의 너비 조절 기능을 활성화
 * 사용자가 패널 가장자리를 드래그하여 너비를 조절할 수 있음
 */
function enableTaskListResizing(): void {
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
        localStorage.setItem('ganttTaskListWidth', taskListPanel.style.width);
    }
}

/**
 * 작업 바의 양쪽 끝을 드래그하여 기간을 조절하는 기능을 활성화
 * 일반 작업에만 적용되며 그룹에는 적용되지 않음
 */
function enableTaskBarResizing(): void {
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
            originalTaskDataRef = tasks.find(t => t.id === taskId) || null;
            
            // 그룹은 리사이징 불가
            if (!originalTaskDataRef || originalTaskDataRef.isGroup) return;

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
        if (newStartDate < currentTimelineStartDate) newStartDate = new Date(currentTimelineStartDate);
        if (newEndDate > currentTimelineEndDate) newEndDate = new Date(currentTimelineEndDate);
        if (newStartDate > newEndDate) { 
            if(resizeType === 'left') newStartDate = new Date(newEndDate);
            else newEndDate = new Date(newStartDate);
        }

        // 작업 바의 시각적 위치와 크기 업데이트
        const visibleTaskStart: Date = newStartDate < currentTimelineStartDate ? currentTimelineStartDate : newStartDate;
        const visibleTaskEnd: Date = newEndDate > currentTimelineEndDate ? currentTimelineEndDate : newEndDate;
        
        if (visibleTaskStart <= visibleTaskEnd) {
            const offsetDays: number = dateDiffInDays(currentTimelineStartDate, visibleTaskStart);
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
        if (newStartDate < currentTimelineStartDate) newStartDate = new Date(currentTimelineStartDate);
        if (newEndDate > currentTimelineEndDate) newEndDate = new Date(currentTimelineEndDate);
        if (newStartDate > newEndDate) { 
            if(resizeType === 'left') newStartDate = new Date(newEndDate);
            else newEndDate = new Date(newStartDate);
        }

        // 작업 데이터 업데이트 및 저장
        const taskIndex: number = tasks.findIndex(t => t.id === currentResizingTask);
        if (taskIndex !== -1) {
            tasks[taskIndex].start = formatDate(newStartDate);
            tasks[taskIndex].end = formatDate(newEndDate);
            saveTasksOrder();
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
    const groupTask = tasks.find(t => t.id === taskId);
    
    if (groupTask && groupTask.isGroup) {
        // 그룹 상태 토글
        groupTask.isCollapsed = !groupTask.isCollapsed;

        // 베이스라인 위치 업데이트
        updateBaselineAfterGroupToggle(tasks);

        // 변경사항 저장 및 다시 렌더링
        await saveTasksOrder();
        renderGantt();
    }
}

// 전역 노출 (다른 모듈에서 접근 가능)
if (typeof window !== 'undefined') {
    (window as any).renderGantt = renderGantt;
}