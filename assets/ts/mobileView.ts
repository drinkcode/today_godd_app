/**
 * 모바일 뷰 전환 관리 모듈
 *
 * 모바일에서 작업 목록과 타임라인 간 탭 전환을 관리합니다.
 * (현재 타임라인은 모바일에서 숨김 처리되어 이 기능은 사용되지 않습니다)
 */

/**
 * 모바일 뷰 전환 초기화 (비활성화됨)
 */
function initMobileViewToggle(): void {
    // 타임라인이 모바일에서 숨겨졌으므로 탭 전환 기능이 필요하지 않습니다.
    console.log('[MobileView] 모바일 뷰 전환 기능이 비활성화되었습니다 (타임라인 숨김)');
}

// DOMContentLoaded 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    initMobileViewToggle();
});

// 전역 함수로 노출
(window as any).initMobileViewToggle = initMobileViewToggle;

