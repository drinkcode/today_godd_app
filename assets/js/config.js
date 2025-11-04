/// <reference path="types.ts" />
/**
 * 간트 차트 애플리케이션의 전역 설정 및 상태 관리
 *
 * 이 파일은 애플리케이션 전체에서 사용되는 설정값과 상태 변수들을 관리합니다.
 */
/* ===== 레이아웃 상수 ===== */
/** 타임라인에서 하루를 나타내는 너비 (픽셀) */
const DAY_WIDTH = 40;
/** 작업 목록의 각 행 높이 (픽셀) */
const ROW_HEIGHT = 40;
/** 하위 작업의 들여쓰기 너비 (픽셀) */
const INDENT_WIDTH = 20;
/* ===== 렌더링 상태 관리 ===== */
/** 렌더링 함수 호출 횟수 (디버깅 및 성능 모니터링용) */
let renderGanttCallCount = 0;
/** 현재 렌더링 진행 중 여부 (중복 렌더링 방지) */
let isRenderingGantt = false;
/* ===== 타임라인 범위 설정 ===== */
/** 타임라인에 표시되는 시작 날짜 */
let currentTimelineStartDate = new Date('2025-03-01');
/** 타임라인에 표시되는 종료 날짜 */
let currentTimelineEndDate = new Date('2025-04-30');
/* ===== 선택 상태 관리 ===== */
/** 현재 선택된 작업의 ID */
let selectedTaskId = null;
/* ===== 날짜 범위 캐시 ===== */
/** 현재 타임라인 범위 내의 모든 날짜 배열 (캐싱용) */
let datesInRange = [];
/* ===== UI 표시 설정 ===== */
/** 작업 이름을 막대 외부에 표시할지 여부 */
let taskNameOutsideBar = true;
/** 그룹 색상을 하위 작업에도 적용할지 여부 */
let useGroupColorForChildTasks = true;
/* ===== 베이스라인 기능 설정 ===== */
/** 베이스라인 모드 활성화 여부 */
let isBaselineMode = false;
/** 베이스라인의 X축 위치 (픽셀) */
let baselinePosition = null;
/** 베이스라인이 설정된 작업의 ID */
let baselineTaskId = null;
//# sourceMappingURL=config.js.map