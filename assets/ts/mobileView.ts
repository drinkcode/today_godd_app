/**
 * 모바일 뷰 전환 관리 모듈
 *
 * 모바일에서 작업 목록과 타임라인 간 탭 전환을 관리합니다.
 */

/**
 * 모바일 뷰 전환 초기화
 */
function initMobileViewToggle(): void {
    const taskListTab = document.getElementById('taskListTab');
    const timelineTab = document.getElementById('timelineTab');
    const taskListPanel = document.getElementById('taskListPanel');
    const timelinePanel = document.getElementById('timelinePanel');

    if (!taskListTab || !timelineTab || !taskListPanel || !timelinePanel) {
        console.warn('[MobileView] 필수 요소를 찾을 수 없습니다');
        return;
    }

    // 작업 목록 탭 클릭
    taskListTab.addEventListener('click', () => {
        // 탭 활성화 상태 변경
        taskListTab.classList.add('active');
        timelineTab.classList.remove('active');

        // 패널 표시/숨김
        taskListPanel.classList.add('active');
        timelinePanel.classList.remove('active');

        console.log('[MobileView] 작업 목록 뷰 활성화');
    });

    // 타임라인 탭 클릭
    timelineTab.addEventListener('click', () => {
        // 탭 활성화 상태 변경
        timelineTab.classList.add('active');
        taskListTab.classList.remove('active');

        // 패널 표시/숨김
        timelinePanel.classList.add('active');
        taskListPanel.classList.remove('active');

        console.log('[MobileView] 타임라인 뷰 활성화');
    });

    console.log('[MobileView] 모바일 뷰 전환 초기화 완료');
}

// DOMContentLoaded 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    initMobileViewToggle();
});

// 전역 함수로 노출
(window as any).initMobileViewToggle = initMobileViewToggle;
