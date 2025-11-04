/// <reference path="types.ts" />
/**
 * 이벤트 핸들러 모듈
 *
 * 이 파일은 간트 차트 애플리케이션의 전역 이벤트 핸들러들을 관리합니다.
 * DOM 요소에 대한 이벤트 리스너 설정, 키보드 단축키, 버튼 클릭 핸들러 등을 포함합니다.
 */
/* ===== DOM 로드 후 초기화 ===== */
/**
 * DOM이 완전히 로드된 후 실행되는 초기화 함수
 */
document.addEventListener('DOMContentLoaded', function () {
    // 타임라인 수평 스크롤 동기화 설정
    setupHorizontalScrollSync();
    // 루트 그룹 추가 버튼 설정
    const addRootGroupButton = document.getElementById('addRootGroupButton');
    if (addRootGroupButton) {
        addRootGroupButton.onclick = async () => {
            const newGroupName = prompt("새 그룹의 이름을 입력하세요:", "새 그룹");
            if (newGroupName) {
                await addTask(null, 'group', newGroupName);
            }
        };
    }
    // 기본값 설정 버튼 설정
    const setDefaultValuesButton = document.getElementById('setDefaultValuesButton');
    if (setDefaultValuesButton) {
        setDefaultValuesButton.addEventListener('click', () => {
            openDefaultValueModal();
        });
    }
});
/* ===== 스크롤 동기화 관련 함수 ===== */
/**
 * 타임라인 헤더와 컨텐츠의 수평 스크롤을 동기화
 * @description 타임라인을 스크롤할 때 월/일 헤더도 함께 이동
 */
function setupHorizontalScrollSync() {
    const timelineScrollable = document.getElementById('timelineScrollable');
    const timelineHeaderBottom = document.getElementById('timelineHeaderBottom');
    const timelineHeaderTop = document.getElementById('timelineHeaderTop');
    if (timelineScrollable && timelineHeaderBottom && timelineHeaderTop) {
        timelineScrollable.addEventListener('scroll', function () {
            const scrollLeft = this.scrollLeft;
            // transform을 사용하여 GPU 가속을 활용한 부드러운 스크롤
            timelineHeaderBottom.style.transform = `translateX(-${scrollLeft}px)`;
            timelineHeaderTop.style.transform = `translateX(-${scrollLeft}px)`;
        });
    }
}
/* ===== 모달 상태 검사 함수 ===== */
/**
 * 현재 모달이 열려 있는지 확인
 * @returns {boolean} 모달이 열려 있으면 true, 아니면 false
 * @description 전역 단축키 충돌을 방지하기 위해 모달 상태를 확인
 */
function isModalOpen() {
    const taskEditModal = document.getElementById('taskEditModal');
    const defaultValueModal = document.getElementById('defaultValueModal');
    const fullscreenModal = document.getElementById('fullscreenModal');
    return (taskEditModal && taskEditModal.style.display === 'flex') ||
        (defaultValueModal && defaultValueModal.style.display === 'flex') ||
        (fullscreenModal && fullscreenModal.style.display === 'flex');
}
/* ===== 전역 키보드 단축키 핸들러 ===== */
/**
 * 전역 키보드 단축키 핸들러
 * @description
 * - Delete: 선택된 작업 삭제
 * - Ctrl+[: 모든 그룹 접기
 * - Ctrl+]: 모든 그룹 펼치기
 * - Shift+C: 그룹 색상 표시 모드 토글
 */
document.addEventListener('keydown', async function (e) {
    // 모달이 열려 있을 때는 전역 단축키 비활성화
    if (isModalOpen()) {
        return;
    }
    // Delete 키: 선택된 작업 삭제
    if (e.key === 'Delete' && selectedTaskId) {
        await deleteSelectedTask();
    }
    // Ctrl+[ : 모든 그룹 접기
    if (e.ctrlKey && e.key === '[') {
        e.preventDefault();
        collapseAllGroups();
    }
    // Ctrl+] : 모든 그룹 펼치기
    if (e.ctrlKey && e.key === ']') {
        e.preventDefault();
        expandAllGroups();
    }
    // Shift+C : 그룹 색상 표시 모드 토글
    if (e.shiftKey && e.key === 'C') {
        e.preventDefault();
        toggleGroupColorMode();
    }
});
/* ===== 날짜 범위 설정 관련 핸들러 ===== */
/**
 * 타임라인 날짜 범위 적용 버튼 핸들러
 * @description 사용자가 입력한 시작일과 종료일을 타임라인에 적용
 */
const applyDatesButton = document.getElementById('applyDatesButton');
if (applyDatesButton) {
    applyDatesButton.onclick = async () => {
        const newStartStr = document.getElementById('startDateInput').value;
        const newEndStr = document.getElementById('endDateInput').value;
        if (newStartStr && newEndStr) {
            const startDateObj = new Date(newStartStr);
            const endDateObj = new Date(newEndStr);
            // 날짜 유효성 검사
            if (!isNaN(startDateObj.getTime()) && !isNaN(endDateObj.getTime()) && startDateObj <= endDateObj) {
                currentTimelineStartDate = startDateObj;
                currentTimelineEndDate = endDateObj;
                // 스크롤 위치 초기화
                resetAllScrollPositions();
                // 변경사항 저장 및 렌더링
                await saveTasksOrder();
                renderGantt();
            }
            else {
                alert("유효한 시작일과 종료일을 입력해주세요 (시작일 <= 종료일).");
            }
        }
        else {
            alert("시작일과 종료일을 모두 입력해주세요.");
        }
    };
}
/**
 * 모든 스크롤 위치를 초기화
 * @description 타임라인 범위가 변경될 때 스크롤 위치를 초기화
 */
function resetAllScrollPositions() {
    const taskListScrollable = document.getElementById('taskListScrollable');
    const timelineScrollable = document.getElementById('timelineScrollable');
    const timelineHeaderBottom = document.getElementById('timelineHeaderBottom');
    const timelineHeaderTop = document.getElementById('timelineHeaderTop');
    // 작업 목록 스크롤 초기화
    if (taskListScrollable)
        taskListScrollable.scrollTop = 0;
    // 타임라인 스크롤 초기화
    if (timelineScrollable) {
        timelineScrollable.scrollTop = 0;
        timelineScrollable.scrollLeft = 0;
    }
    // 헤더 transform 초기화
    if (timelineHeaderBottom)
        timelineHeaderBottom.style.transform = '';
    if (timelineHeaderTop)
        timelineHeaderTop.style.transform = '';
}
/* ===== 오늘 날짜로 이동 버튼 핸들러 ===== */
/**
 * '오늘' 버튼 클릭 핸들러
 * @description 타임라인을 오늘 날짜를 중심으로 스크롤
 */
const todayButton = document.getElementById('todayButton');
if (todayButton) {
    todayButton.addEventListener('click', () => {
        const today = getTodayDate();
        const timelineScrollable = document.getElementById('timelineScrollable');
        if (!timelineScrollable)
            return;
        // 오늘 날짜가 현재 타임라인 범위 내에 있는지 확인
        if (isDateInRange(today, currentTimelineStartDate, currentTimelineEndDate)) {
            const daysFromStart = dateDiffInDays(currentTimelineStartDate, today);
            const scrollPosition = daysFromStart * DAY_WIDTH;
            const timelinePanelWidth = document.getElementById('timelinePanel').clientWidth;
            // 화면 중앙에 오늘 날짜가 위치하도록 스크롤
            const centeredScrollPosition = Math.max(0, scrollPosition - (timelinePanelWidth / 2));
            timelineScrollable.scrollLeft = centeredScrollPosition;
        }
        else {
            // 오늘 날짜가 범위 밖이면 가장 가까운 날짜로 이동
            const closestDate = getClosestDateInRange(today, currentTimelineStartDate, currentTimelineEndDate);
            const daysFromStart = dateDiffInDays(currentTimelineStartDate, closestDate);
            const scrollPosition = daysFromStart * DAY_WIDTH;
            const timelinePanelWidth = document.getElementById('timelinePanel').clientWidth;
            const centeredScrollPosition = Math.max(0, scrollPosition - (timelinePanelWidth / 2));
            timelineScrollable.scrollLeft = centeredScrollPosition;
        }
    });
}
/* ===== 작업 및 그룹 추가 버튼 핸들러 ===== */
/**
 * 루트 작업 추가 버튼 핸들러
 * @description 최상위 레벨에 새 작업 추가
 */
const addRootTaskButton = document.getElementById('addRootTaskButton');
if (addRootTaskButton) {
    addRootTaskButton.onclick = async () => {
        const newTaskName = prompt("새 작업의 이름을 입력하세요:", "새 작업");
        if (newTaskName) {
            await addTask(null, 'task', newTaskName);
        }
    };
}
/**
 * 루트 그룹 추가 버튼 핸들러 (DOMContentLoaded 외부)
 * @description 중복 방지를 위해 onclick이 설정되지 않은 경우에만 할당
 */
const rootGroupBtn = document.getElementById('addRootGroupButton');
if (rootGroupBtn && !rootGroupBtn.onclick) {
    rootGroupBtn.onclick = async () => {
        const newGroupName = prompt("새 그룹의 이름을 입력하세요:", "새 그룹");
        if (newGroupName) {
            await addTask(null, 'group', newGroupName);
        }
    };
}
/* ===== UI 토글 버튼 핸들러 ===== */
/**
 * 작업명 표시 위치 토글 버튼 핸들러
 * @description 작업명을 막대 내부/외부에 표시하는 옵션 토글
 */
const toggleTaskNameBtn = document.getElementById('toggleTaskNameBtn');
if (toggleTaskNameBtn) {
    toggleTaskNameBtn.addEventListener('click', () => {
        taskNameOutsideBar = !taskNameOutsideBar;
        const toggleBtn = document.getElementById('toggleTaskNameBtn');
        toggleBtn.textContent = taskNameOutsideBar ? '작업명 내부로' : '작업명 위치 변경';
        renderVisibleTasks();
    });
}
/* ===== 기준선(베이스라인) 관련 핸들러 ===== */
/**
 * 기준선 설정 토글 버튼 핸들러
 * @description 기준선 설정 모드를 활성화/비활성화
 */
const baselineToggleButton = document.getElementById('baselineToggleButton');
if (baselineToggleButton) {
    baselineToggleButton.addEventListener('click', () => {
        toggleBaselineMode();
    });
}
/**
 * 기준선 제거 버튼 핸들러
 * @description 설정된 기준선을 제거
 */
const baselineRemoveButton = document.getElementById('baselineRemoveButton');
if (baselineRemoveButton) {
    baselineRemoveButton.addEventListener('click', () => {
        removeBaseline();
    });
}
/* ===== 초기화 ===== */
// localStorage에서 기준선 위치 불러오기
loadBaselinePosition();
//# sourceMappingURL=eventHandlers.js.map