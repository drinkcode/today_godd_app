import type { AppState, ViewMode, PrioritySortMode, TagSortMode, CalendarViewSettings, Member } from './types';

/**
 * 간트 차트 애플리케이션의 전역 설정 및 상태 관리
 *
 * 모든 애플리케이션 상태를 중앙 집중적으로 관리합니다.
 */

/* ===== 레이아웃 상수 ===== */

/** 타임라인에서 하루를 나타내는 너비 (픽셀) */
export let DAY_WIDTH: number = 40;

/** DAY_WIDTH 값을 런타임에 변경 */
export function setDayWidth(width: number): void {
    DAY_WIDTH = Math.max(20, Math.min(200, width));
}

/** 작업 목록의 각 행 높이 (픽셀) */
export const ROW_HEIGHT: number = 40;

/** 하위 작업의 들여쓰기 너비 (픽셀) */
export const INDENT_WIDTH: number = 20;

/** 가상 스크롤 버퍼 크기 */
export const BUFFER_SIZE: number = 20;

/* ===== 캘린더 뷰 상수 ===== */

/** 캘린더 뷰 기본 설정 */
export const DEFAULT_CALENDAR_SETTINGS: CalendarViewSettings = {
    cardHeight: 30,
    cardMargin: 4,
    columnMinHeight: 400,
    maxTaskNameLength: 15
};

/* ===== 타임라인 기본 범위 계산 ===== */

/**
 * 현재 년도를 기준으로 기본 날짜 범위 계산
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

/* ===== 중앙 집중 상태 객체 ===== */

/**
 * 애플리케이션 전역 상태
 *
 * 모든 가변 상태를 하나의 객체에서 관리합니다.
 */
export const state: AppState = {
    // 렌더링
    renderCallCount: 0,
    isRendering: false,

    // 뷰 모드
    viewMode: 'timeline' as ViewMode,
    calendarViewSettings: { ...DEFAULT_CALENDAR_SETTINGS },

    // 타임라인 범위
    timelineStartDate: defaultDateRange.start,
    timelineEndDate: defaultDateRange.end,
    datesInRange: [],

    // 선택
    selectedTaskIds: new Set(),
    lastSelectedTaskId: null,

    // UI 표시
    taskNameOutsideBar: true,
    useGroupColorForChildTasks: true,

    // 베이스라인
    isBaselineMode: false,
    baselinePosition: null,
    baselineTaskId: null,

    // 편집 권한
    isEditLocked: true,

    // 데이터
    tasks: [],

    // 가상 스크롤
    allTasksReordered: [],
    visibleTasksCache: [],
    visibleTasksStartIndex: 0,
    visibleTasksEndIndex: 0,

    // 태그 사이드바
    isTagSidebarOpen: false,
    isTagGroupingActive: false,
    selectedTagPath: null,
    tagTreeCollapsedState: {},

    // 검색 및 필터
    searchQuery: '',
    isFilterBarOpen: false,
    colorFilter: new Set<string>(),
    tagSearchQuery: '',

    // 우선순위 시스템
    tagWeights: {},
    prioritySortMode: 'default' as PrioritySortMode,
    globalPriorityCache: new Map<string, number>(),
    tagSortMode: 'alpha' as TagSortMode,

    // 멤버 시스템
    projectMembers: [] as Member[],
    currentMember: null as Member | null,
};
