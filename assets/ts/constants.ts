/**
 * 애플리케이션 전역 상수 정의
 *
 * 매직 넘버와 문자열을 한 곳에 모아 유지보수성을 높입니다.
 */

// ===== 타이밍 상수 =====
export const SAVE_DEBOUNCE_MS = 300;             // dirty 작업 디바운스 (data.ts)
export const FRAME_THROTTLE_MS = 16;           // 60fps (dragdrop.ts:139)
export const DOUBLE_TAP_DELAY_MS = 300;        // tasks.ts:338
export const KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;    // data.ts:322
export const BACKUP_INTERVAL_MS = 8 * 60 * 60 * 1000;   // data.ts:750
export const BACKUP_CHECK_INTERVAL_MS = 30 * 60 * 1000;  // data.ts:772
export const SESSION_CHECK_INTERVAL_MS = 60 * 60 * 1000;  // main.ts:385
export const MS_PER_DAY = 24 * 60 * 60 * 1000;           // data.ts 5곳

// ===== UI 상수 =====
export const MOBILE_BREAKPOINT = 768;          // data.ts:262, modal.ts
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // imageUpload.ts (10MB)
export const MAX_VIDEO_FILE_SIZE = 1000 * 1024 * 1024; // imageUpload.ts (1000MB)
export const MIN_DRAG_DISTANCE = 5;            // dragdrop.ts:63
export const HEADER_HEIGHT_BASELINE = 180;     // tasks.ts:446

// ===== 기본 색상 =====
export const DEFAULT_TASK_COLOR = '#C7C7C7';
export const DEFAULT_GROUP_COLOR = '#2196F3';

// ===== localStorage 키 =====
export const LS_KEY_DEFAULT_VALUES = 'ganttDefaultValues';
export const LS_KEY_TASK_LIST_WIDTH = 'ganttTaskListWidth';
export const lsKeyTimelineStart = (pid: string) => `ganttTimelineStart_${pid}`;
export const lsKeyTimelineEnd = (pid: string) => `ganttTimelineEnd_${pid}`;
export const lsKeyBaselineData = (pid: string) => `ganttBaselineData_${pid}`;
export const lsKeyEditUnlocked = (pid: string) => `ganttEditUnlocked_${pid}`;
export const getProjectToken = (pid: string): string | undefined =>
    localStorage.getItem(`project_token_${pid}`) || undefined;
export const getFileUploadToken = (pid: string): string | undefined =>
    localStorage.getItem(`file_upload_token_${pid}`) || undefined;

// ===== 태그 사이드바 localStorage 키 =====
export const LS_KEY_TAG_SIDEBAR_OPEN = 'ganttTagSidebarOpen';
export const LS_KEY_TAG_GROUPING_ACTIVE = 'ganttTagGroupingActive';
export const LS_KEY_SELECTED_TAG_PATH = 'ganttSelectedTagPath';
export const LS_KEY_TAG_TREE_COLLAPSED = 'ganttTagTreeCollapsed';

// ===== 우선순위 시스템 =====
export const LS_KEY_PRIORITY_SORT_MODE = 'ganttPrioritySortMode';
export const LS_KEY_TAG_SORT_MODE = 'ganttTagSortMode';
export const TAG_WEIGHT_SAVE_DEBOUNCE_MS = 500;

// ===== Context Recall =====
export const CONTEXT_RECALL_DEBOUNCE_MS = 300;
export const CONTEXT_RECALL_SAVE_DEBOUNCE_MS = 5000;
export const CONTEXT_RECALL_MAX_RESULTS = 5;
export const CONTEXT_RECALL_MIN_SCORE = 0.15;

// ===== API 경로 =====
export const API_FILES_TEMPLATE = '/api/files/{projectId}';
export const API_POSTGRES_BASE = '/api/postgres';
