// ========================================================================
// Facade Registry
//
// 기존 전역 함수들을 도메인별 Facade 객체로 그룹화합니다.
// 브라우저 콘솔에서 `G.` 을 입력하면 전체 구조를 자동완성으로 파악할 수 있습니다.
// ========================================================================

import { state } from './config';
import {
    formatDate, dateDiffInDays, addDaysToDate, getTodayDate,
    isDateInRange, getClosestDateInRange, getTasksDateRange,
    getTaskDepth, isTaskEffectivelyVisible, reorderTasksForHierarchy,
    collectDescendantIds, getBlockToMove, getTaskMovementBoundaries,
    getActualIndexInTasksArray, calculateGroupDates, updateAllGroupDates,
    moveGroupAndChildren,
    saveBaselinePosition, loadBaselinePosition, setBaselinePosition,
    toggleBaselineMode, removeBaseline, calculateBaselineVisualPosition,
    updateBaselineAfterGroupToggle,
    scrollToDate,
} from './utils';
import {
    selectTask, selectTaskRange, clearSelection, isTaskSelected,
    getSelectedTaskIds, updateSelectionUI, getVisibleTasksInOrder,
    addTask, addSubTask, deleteSelectedTasks, countAllDescendants,
    isDescendantOf, filterIndependentItems,
    collapseAllGroups, expandAllGroups, setAllGroupsCollapsed,
    toggleGroupColorMode,
} from './tasks';
import { renderGantt, renderVisibleTasks } from './render';
import {
    loadTasksOrder, saveTasksOrder,
    setDefaultTaskProperties, generateUniqueId, getDefaultValues,
    setDefaultValues, getApiBaseUrl,
} from './data';
import { validateAndCleanupTasks } from './validation';
import { colorManager } from './colorManager';
import { postgresApi } from './postgresApi';
import { phoenixSocket } from './phoenix_socket';

// ========================================================================
// Facade 인터페이스 — 도메인별 함수 그룹화
// ========================================================================

/**
 * 날짜 유틸리티 Facade
 *
 * 날짜 관련 모든 기능을 제공합니다.
 */
interface DateUtilFacade {
    /** 날짜를 YYYY-MM-DD 형식 문자열로 변환 */
    formatDate: typeof formatDate;
    /** 두 날짜 사이의 일수 차이 계산 */
    dateDiffInDays: typeof dateDiffInDays;
    /** 날짜에 일수를 더한 새 날짜 반환 */
    addDaysToDate: typeof addDaysToDate;
    /** 오늘 날짜를 YYYY-MM-DD 형식으로 반환 */
    getTodayDate: typeof getTodayDate;
    /** 날짜가 범위 내에 있는지 확인 */
    isDateInRange: typeof isDateInRange;
    /** 범위 내에서 가장 가까운 날짜 찾기 */
    getClosestDateInRange: typeof getClosestDateInRange;
    /** 작업 배열의 전체 날짜 범위 계산 */
    getTasksDateRange: typeof getTasksDateRange;
}

/**
 * 계층 구조 관리 Facade
 *
 * 작업의 트리 구조, 깊이, 가시성, 이동 등을 관리합니다.
 */
interface HierarchyFacade {
    /** 작업의 계층 깊이 계산 (최상위는 0) */
    getTaskDepth: typeof getTaskDepth;
    /** 작업이 실제로 화면에 보이는지 확인 (부모가 접혀있으면 false) */
    isTaskEffectivelyVisible: typeof isTaskEffectivelyVisible;
    /** 작업 배열을 계층 구조 순서로 재정렬 */
    reorderTasksForHierarchy: typeof reorderTasksForHierarchy;
    /** 작업의 모든 하위 작업 ID 수집 */
    collectDescendantIds: typeof collectDescendantIds;
    /** 드래그 시 이동할 작업 블록 가져오기 */
    getBlockToMove: typeof getBlockToMove;
    /** 드래그 시 이동 가능한 경계 범위 계산 */
    getTaskMovementBoundaries: typeof getTaskMovementBoundaries;
    /** 가시적 인덱스를 전체 배열의 실제 인덱스로 변환 */
    getActualIndexInTasksArray: typeof getActualIndexInTasksArray;
    /** 그룹의 시작/종료 날짜를 하위 작업 기준으로 계산 */
    calculateGroupDates: typeof calculateGroupDates;
    /** 모든 그룹의 날짜를 일괄 업데이트 */
    updateAllGroupDates: typeof updateAllGroupDates;
    /** 그룹과 모든 하위 작업을 함께 이동 */
    moveGroupAndChildren: typeof moveGroupAndChildren;
}

/**
 * 베이스라인 관리 Facade
 *
 * 기준선(Baseline) 설정, 저장, 로드 등의 기능을 제공합니다.
 */
interface BaselineFacade {
    /** 현재 베이스라인 위치를 저장 */
    save: typeof saveBaselinePosition;
    /** 저장된 베이스라인 위치를 불러오기 */
    load: typeof loadBaselinePosition;
    /** 베이스라인 위치 설정 및 렌더링 */
    setPosition: typeof setBaselinePosition;
    /** 베이스라인 모드 토글 (활성화/비활성화) */
    toggleMode: typeof toggleBaselineMode;
    /** 베이스라인 제거 */
    remove: typeof removeBaseline;
    /** 베이스라인의 시각적 위치(픽셀) 계산 */
    calculateVisualPosition: typeof calculateBaselineVisualPosition;
    /** 그룹 접기/펼치기 후 베이스라인 위치 업데이트 */
    updateAfterGroupToggle: typeof updateBaselineAfterGroupToggle;
}

/**
 * 작업 선택 관리 Facade
 *
 * 작업 선택, 다중 선택, 범위 선택 등을 처리합니다.
 */
interface SelectionFacade {
    /** 작업을 선택 (Ctrl/Shift 키 조합 지원) */
    select: typeof selectTask;
    /** 두 작업 사이의 범위를 선택 */
    selectRange: typeof selectTaskRange;
    /** 모든 선택 해제 */
    clear: typeof clearSelection;
    /** 특정 작업이 선택되었는지 확인 */
    isSelected: typeof isTaskSelected;
    /** 선택된 작업 ID 배열 반환 */
    getSelectedIds: typeof getSelectedTaskIds;
    /** 선택 상태를 UI에 반영 */
    updateUI: typeof updateSelectionUI;
    /** 화면에 보이는 작업들을 순서대로 반환 */
    getVisibleInOrder: typeof getVisibleTasksInOrder;
}

/**
 * 작업 CRUD 작업 Facade
 *
 * 작업 추가, 삭제, 관계 확인 등의 기능을 제공합니다.
 */
interface TaskOpsFacade {
    /** 새 작업 추가 */
    add: typeof addTask;
    /** 하위 작업 추가 */
    addSub: typeof addSubTask;
    /** 선택된 작업들 삭제 */
    deleteSelected: typeof deleteSelectedTasks;
    /** 작업의 모든 하위 작업 개수 계산 */
    countDescendants: typeof countAllDescendants;
    /** 한 작업이 다른 작업의 하위인지 확인 */
    isDescendantOf: typeof isDescendantOf;
    /** 독립적인 항목만 필터링 (부모-자식 관계 제거) */
    filterIndependent: typeof filterIndependentItems;
}

/**
 * 그룹 작업 Facade
 *
 * 그룹 접기/펼치기, 색상 모드 등의 기능을 제공합니다.
 */
interface GroupOpsFacade {
    /** 모든 그룹 접기 */
    collapseAll: typeof collapseAllGroups;
    /** 모든 그룹 펼치기 */
    expandAll: typeof expandAllGroups;
    /** 모든 그룹의 접힘 상태를 일괄 설정 */
    setAllCollapsed: typeof setAllGroupsCollapsed;
    /** 그룹 색상 모드 토글 (하위 작업에 색상 적용 여부) */
    toggleColorMode: typeof toggleGroupColorMode;
}

/**
 * 렌더링 Facade
 *
 * 간트 차트 렌더링 및 스크롤 관련 기능을 제공합니다.
 */
interface RenderingFacade {
    /** 간트 차트 전체 렌더링 */
    renderGantt: typeof renderGantt;
    /** 가시적인 작업만 렌더링 (가상 스크롤) */
    renderVisibleTasks: typeof renderVisibleTasks;
    /** 특정 날짜로 스크롤 이동 */
    scrollToDate: typeof scrollToDate;
}

/**
 * 데이터 API Facade
 *
 * 작업 데이터 로드/저장, 검증, 기본값 관리 등의 기능을 제공합니다.
 */
interface DataApiFacade {
    /** 서버에서 작업 데이터 로드 */
    load: typeof loadTasksOrder;
    /** 작업 데이터를 서버에 저장 */
    save: typeof saveTasksOrder;
    /** 작업 데이터 유효성 검증 및 정리 */
    validate: typeof validateAndCleanupTasks;
    /** 모든 작업에 기본 속성 설정 */
    setDefaults: typeof setDefaultTaskProperties;
    /** 고유한 작업 ID 생성 */
    generateId: typeof generateUniqueId;
    /** 저장된 기본값 가져오기 */
    getDefaultValues: typeof getDefaultValues;
    /** 기본값 저장 */
    setDefaultValues: typeof setDefaultValues;
    /** 현재 프로젝트의 API URL 가져오기 */
    getApiBaseUrl: typeof getApiBaseUrl;
}

/**
 * Gantt 애플리케이션 전역 인터페이스
 *
 * 모든 기능을 도메인별로 그룹화한 통합 네임스페이스입니다.
 * 브라우저 콘솔에서 `G.`로 접근 가능합니다.
 */
interface GanttApp {
    /** 전역 애플리케이션 상태 */
    state: typeof state;
    /** 날짜 유틸리티 */
    dateUtil: DateUtilFacade;
    /** 계층 구조 관리 */
    hierarchy: HierarchyFacade;
    /** 베이스라인 관리 */
    baseline: BaselineFacade;
    /** 작업 선택 관리 */
    selection: SelectionFacade;
    /** 작업 CRUD 작업 */
    taskOps: TaskOpsFacade;
    /** 그룹 작업 */
    groupOps: GroupOpsFacade;
    /** 렌더링 */
    rendering: RenderingFacade;
    /** 데이터 API */
    dataApi: DataApiFacade;
    /** 색상 관리자 */
    colorManager: typeof colorManager;
    /** PostgreSQL API */
    postgresApi: typeof postgresApi;
    /** Phoenix WebSocket */
    phoenixSocket: typeof phoenixSocket;
}

// ========================================================================
// Facade 객체 생성
// ========================================================================

const dateUtil: DateUtilFacade = {
    formatDate,
    dateDiffInDays,
    addDaysToDate,
    getTodayDate,
    isDateInRange,
    getClosestDateInRange,
    getTasksDateRange,
};

const hierarchy: HierarchyFacade = {
    getTaskDepth,
    isTaskEffectivelyVisible,
    reorderTasksForHierarchy,
    collectDescendantIds,
    getBlockToMove,
    getTaskMovementBoundaries,
    getActualIndexInTasksArray,
    calculateGroupDates,
    updateAllGroupDates,
    moveGroupAndChildren,
};

const baseline: BaselineFacade = {
    save: saveBaselinePosition,
    load: loadBaselinePosition,
    setPosition: setBaselinePosition,
    toggleMode: toggleBaselineMode,
    remove: removeBaseline,
    calculateVisualPosition: calculateBaselineVisualPosition,
    updateAfterGroupToggle: updateBaselineAfterGroupToggle,
};

const selection: SelectionFacade = {
    select: selectTask,
    selectRange: selectTaskRange,
    clear: clearSelection,
    isSelected: isTaskSelected,
    getSelectedIds: getSelectedTaskIds,
    updateUI: updateSelectionUI,
    getVisibleInOrder: getVisibleTasksInOrder,
};

const taskOps: TaskOpsFacade = {
    add: addTask,
    addSub: addSubTask,
    deleteSelected: deleteSelectedTasks,
    countDescendants: countAllDescendants,
    isDescendantOf,
    filterIndependent: filterIndependentItems,
};

const groupOps: GroupOpsFacade = {
    collapseAll: collapseAllGroups,
    expandAll: expandAllGroups,
    setAllCollapsed: setAllGroupsCollapsed,
    toggleColorMode: toggleGroupColorMode,
};

const rendering: RenderingFacade = {
    renderGantt,
    renderVisibleTasks,
    scrollToDate,
};

const dataApi: DataApiFacade = {
    load: loadTasksOrder,
    save: saveTasksOrder,
    validate: validateAndCleanupTasks,
    setDefaults: setDefaultTaskProperties,
    generateId: generateUniqueId,
    getDefaultValues,
    setDefaultValues,
    getApiBaseUrl,
};

// 통합 네임스페이스
export const G: GanttApp = {
    state,
    dateUtil,
    hierarchy,
    baseline,
    selection,
    taskOps,
    groupOps,
    rendering,
    dataApi,
    colorManager,
    postgresApi,
    phoenixSocket,
};

// 브라우저 콘솔 접근용
(window as any).G = G;

// 외부 호환용 window 속성
(window as any).postgresApi = postgresApi;
(window as any).phoenixSocket = phoenixSocket;
(window as any).renderGantt = renderGantt;
