/// <reference path="types.ts" />

/**
 * 간트 차트 애플리케이션의 전역 설정 및 상태 관리
 * 
 * 이 파일은 애플리케이션 전체에서 사용되는 설정값과 상태 변수들을 관리합니다.
 */

/* ===== 레이아웃 상수 ===== */

/** 타임라인에서 하루를 나타내는 너비 (픽셀) */
const DAY_WIDTH: number = 40;

/** 작업 목록의 각 행 높이 (픽셀) */
const ROW_HEIGHT: number = 40;

/** 하위 작업의 들여쓰기 너비 (픽셀) */
const INDENT_WIDTH: number = 20;

/* ===== 렌더링 상태 관리 ===== */

/** 렌더링 함수 호출 횟수 (디버깅 및 성능 모니터링용) */
let renderGanttCallCount: number = 0;

/** 현재 렌더링 진행 중 여부 (중복 렌더링 방지) */
let isRenderingGantt: boolean = false;

/* ===== 타임라인 범위 설정 ===== */

/**
 * 현재 년도를 기준으로 기본 날짜 범위 계산
 * - 시작일: 현재 년도 1월 1일
 * - 종료일: 다음 년도 12월 31일
 */
const getCurrentYearRange = (): { start: Date; end: Date } => {
    const today: Date = new Date();
    const currentYear: number = today.getFullYear();
    return {
        start: new Date(`${currentYear}-01-01`),
        end: new Date(`${currentYear + 1}-12-31`)
    };
};

const defaultDateRange = getCurrentYearRange();

/** 타임라인에 표시되는 시작 날짜 */
let currentTimelineStartDate: Date = defaultDateRange.start;

/** 타임라인에 표시되는 종료 날짜 */
let currentTimelineEndDate: Date = defaultDateRange.end;

/* ===== 선택 상태 관리 ===== */

/** 현재 선택된 작업들의 ID 집합 (다중 선택 지원) */
let selectedTaskIds: Set<string> = new Set();

/** 마지막으로 선택된 작업 ID (Shift 범위 선택 기준점) */
let lastSelectedTaskId: string | null = null;

/** 하위 호환성을 위한 getter: 첫 번째 선택된 항목 반환 */
Object.defineProperty(window, 'selectedTaskId', {
    get: () => selectedTaskIds.size > 0 ? Array.from(selectedTaskIds)[0] : null,
    configurable: true
});

/* ===== 날짜 범위 캐시 ===== */

/** 현재 타임라인 범위 내의 모든 날짜 배열 (캐싱용) */
let datesInRange: Date[] = [];

/* ===== UI 표시 설정 ===== */

/** 작업 이름을 막대 외부에 표시할지 여부 */
let taskNameOutsideBar: boolean = true;

/** 그룹 색상을 하위 작업에도 적용할지 여부 */
let useGroupColorForChildTasks: boolean = true;

/* ===== 베이스라인 기능 설정 ===== */

/** 베이스라인 모드 활성화 여부 */
let isBaselineMode: boolean = false;

/** 베이스라인의 X축 위치 (픽셀) */
let baselinePosition: number | null = null;

/** 베이스라인이 설정된 작업의 ID */
let baselineTaskId: string | null = null;

/* ===== 편집 권한 관리 ===== */

/** 편집 잠금 상태 (true: 잠금, false: 해제) */
let isEditLocked: boolean = true;