import type { Task, DefaultValues } from './types';
import { state } from './config';
import { formatDate } from './utils';
import { isElectron } from './electronDetect';

import { renderGantt } from './render';
import { postgresApi } from './postgresApi';
import { validateAndCleanupTasks } from './validation';
import { TaskSearchEngine } from './searchEngine';
import {
    KEEP_ALIVE_INTERVAL_MS,
    BACKUP_INTERVAL_MS,
    BACKUP_CHECK_INTERVAL_MS,
    MOBILE_BREAKPOINT,
    LS_KEY_DEFAULT_VALUES,
    lsKeyTimelineStart,
    lsKeyTimelineEnd,
    API_FILES_TEMPLATE,
    SAVE_DEBOUNCE_MS,
    TAG_WEIGHT_SAVE_DEBOUNCE_MS,
} from './constants';
import { recomputeGlobalPriorities } from './priority';
import { initContextRecall, loadContextRecallData, buildCooccurrenceMatrix, updateTaskInIndex, removeTaskFromIndex, scheduleRecallSave } from './contextRecall';
import {
    isE2EEnabled,
    isInitialized as isCryptoInitialized,
    encryptTask,
    encryptPatchPayload,
    decryptTasks,
    encryptTagWeights,
    decryptTagWeights,
} from './crypto';

// ============================================================================
// 데이터 관리 모듈
//
// 이 모듈은 Gantt 차트 애플리케이션의 핵심 데이터 관리 기능을 담당합니다.
//
// 주요 기능:
// - API 통신 (데이터 로드/저장)
// - 더미 데이터 생성 (테스트용)
// - 데이터 검증 및 정리
// - 기본값 관리
// - 자동 백업 시스템
// - 외부 API 제공 (프로그래밍 방식 접근)
// - 실시간 동기화 (WebSocket 브로드캐스트)
// ============================================================================

// ============================================================================
// 상수 및 전역 변수
// ============================================================================

/**
 * 현재 프로젝트 ID를 기반으로 API URL을 가져옵니다.
 *
 * @returns 프로젝트 기반 API URL
 */
export function getApiBaseUrl(): string {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) {
        console.warn('No project selected. API calls will fail.');
        return ''; // 빈 문자열 반환하여 API 호출 방지
    }
    return API_FILES_TEMPLATE.replace('{projectId}', projectId);
}

// ============================================================================
// 검색 엔진 싱글턴
// ============================================================================

const searchEngine = new TaskSearchEngine();
(window as any).__searchEngine = searchEngine;

export function getSearchEngine(): TaskSearchEngine {
    return searchEngine;
}

// ============================================================================
// Dirty 추적 및 개별 저장
//
// 10만 개 규모 최적화: 변경된 항목만 개별 PATCH/PUT 전송
// ============================================================================

const dirtyTasks = new Set<string>();
let dirtyReorder = false;
let saveTaskTimer: ReturnType<typeof setTimeout> | null = null;
let reorderTimer: ReturnType<typeof setTimeout> | null = null;
let previousOrder: Map<string, { sortOrder: number; parentId: string | null }> = new Map();

// Context Recall 인덱스 업데이트 디바운스
let recallUpdateTimer: ReturnType<typeof setTimeout> | null = null;
const pendingRecallUpdates = new Set<string>();

// 자기 에코 방지: 최근 PATCH한 태스크 ID (TTL 기반)
const recentlySavedTaskIds = new Map<string, number>(); // taskId → expiry timestamp
const SELF_ECHO_GUARD_MS = 3000;

// 자기 에코 방지: reorder 전용 가드
let reorderEchoGuardUntil = 0;

/** 최근 이 클라이언트에서 reorder를 저장했는지 확인 (자기 에코 방지) */
export function isReorderRecentlySaved(): boolean {
    return Date.now() < reorderEchoGuardUntil;
}

/** 최근 이 클라이언트에서 저장했거나 저장 대기 중인 태스크인지 확인 (자기 에코 방지) */
export function isRecentlySaved(taskId: string): boolean {
    // 현재 dirty 상태 (저장 대기 중 — 로컬이 최신)
    if (dirtyTasks.has(taskId)) return true;

    // 최근 PATCH 완료 (에코 대기 중)
    const expiry = recentlySavedTaskIds.get(taskId);
    if (!expiry) return false;
    if (Date.now() > expiry) {
        recentlySavedTaskIds.delete(taskId);
        return false;
    }
    return true;
}

/** 현재 작업 순서의 스냅샷을 저장합니다. */
export function snapshotOrder(): void {
    previousOrder.clear();
    state.tasks.forEach((task, index) => {
        previousOrder.set(task.id, { sortOrder: index, parentId: task.parentId || null });
    });
}

/** 미처리 변경사항 존재 여부 */
export function hasPendingChanges(): boolean {
    return dirtyTasks.size > 0 || dirtyReorder;
}

/** 단일 작업을 dirty로 표시 — 300ms 디바운스 후 개별 PATCH 전송 */
export function markDirtyTask(taskId: string): void {
    dirtyTasks.add(taskId);
    if (saveTaskTimer) clearTimeout(saveTaskTimer);
    saveTaskTimer = setTimeout(() => { flushDirtyTasks(); }, SAVE_DEBOUNCE_MS);

    // Context Recall 인덱스 증분 업데이트 — 2초 디바운스 배치 처리
    pendingRecallUpdates.add(taskId);
    if (recallUpdateTimer) clearTimeout(recallUpdateTimer);
    recallUpdateTimer = setTimeout(() => {
        for (const id of pendingRecallUpdates) {
            const task = state.tasks.find(t => t.id === id);
            if (task) updateTaskInIndex(task);
        }
        pendingRecallUpdates.clear();
        scheduleRecallSave();
    }, 2000);
}

/** 리오더를 dirty로 표시 — 300ms 디바운스 후 변경된 항목만 PUT 전송 */
export function markDirtyReorder(): void {
    dirtyReorder = true;
    if (reorderTimer) clearTimeout(reorderTimer);
    reorderTimer = setTimeout(() => { flushReorder(); }, SAVE_DEBOUNCE_MS);
}

/** 개별 dirty 작업을 PATCH로 전송 (10개 이하), 초과 시 벌크 폴백 */
async function flushDirtyTasks(): Promise<void> {
    if (dirtyTasks.size === 0) return;

    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;

    const taskIds = Array.from(dirtyTasks);
    dirtyTasks.clear();

    // fetch 전에 가드 설정 (broadcast가 응답보다 먼저 올 수 있으므로)
    taskIds.forEach(id => recentlySavedTaskIds.set(id, Date.now() + SELF_ECHO_GUARD_MS));

    if (taskIds.length > 10) {
        await saveBulk();
        return;
    }

    const e2e = isE2EEnabled() && isCryptoInitialized();

    const promises = taskIds.map(async (taskId) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;

        try {
            let payload: Record<string, any> = {
                name: task.name,
                isGroup: task.isGroup,
                parentId: task.parentId,
                color: task.color,
                isCollapsed: task.isCollapsed,
                start: task.start,
                end: task.end,
                description: task.description,
                pinToToday: task.pinToToday,
                pinToTop: task.pinToTop,
                tags: task.tags || [],
                tagPriorities: task.tagPriorities || {},
                assigneeMemberId: task.assigneeMemberId ?? null,
            };

            if (e2e) {
                payload = await encryptPatchPayload(payload);
            }

            const response = await fetch(`${apiUrl}/items/${taskId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                console.error(`PATCH failed for ${taskId}: ${response.status}`);
                recentlySavedTaskIds.delete(taskId);
                dirtyTasks.add(taskId);
            }
        } catch (error) {
            console.error(`PATCH error for ${taskId}:`, error);
            dirtyTasks.add(taskId);
        }
    });

    await Promise.all(promises);
    if (shouldCreateBackup()) {
        createBackup();
    }
}

/** 리오더 diff를 PUT으로 전송 — 이전 스냅샷과 비교하여 변경된 항목만 전송 */
async function flushReorder(): Promise<void> {
    if (!dirtyReorder) return;
    dirtyReorder = false;

    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;

    const changedItems: Array<{ id: string; sort_order: number; parent_id: string | null }> = [];
    state.tasks.forEach((task, index) => {
        const prev = previousOrder.get(task.id);
        if (!prev || prev.sortOrder !== index || prev.parentId !== (task.parentId || null)) {
            changedItems.push({
                id: task.id,
                sort_order: index,
                parent_id: task.parentId || null,
            });
        }
    });

    if (changedItems.length === 0) return;

    // fetch 전에 가드 설정 (broadcast가 응답보다 먼저 올 수 있으므로)
    reorderEchoGuardUntil = Date.now() + SELF_ECHO_GUARD_MS;

    try {
        const response = await fetch(`${apiUrl}/items/reorder`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(changedItems),
        });

        if (response.ok) {
            snapshotOrder();
            reorderEchoGuardUntil = Date.now() + SELF_ECHO_GUARD_MS;
        } else {
            console.error(`Reorder failed: ${response.status}`);
            dirtyReorder = true;
        }
    } catch (error) {
        console.error('Reorder error:', error);
        dirtyReorder = true;
    }
}

/** 서버에 단일 작업을 생성합니다 (POST /items/create) */
export async function createTaskOnServer(task: Task, sortOrder: number): Promise<boolean> {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return false;

    try {
        let payload: Record<string, any> = {
            id: task.id,
            name: task.name,
            isGroup: task.isGroup || false,
            parentId: task.parentId || null,
            color: task.color,
            isCollapsed: task.isCollapsed || false,
            start: task.start,
            end: task.end,
            description: task.description || '',
            pinToToday: task.pinToToday || false,
            pinToTop: task.pinToTop || false,
            tags: task.tags || [],
            sortOrder: sortOrder,
            assigneeMemberId: task.assigneeMemberId ?? null,
        };

        if (isE2EEnabled() && isCryptoInitialized()) {
            const encrypted = await encryptTask(task);
            payload = { ...encrypted, sortOrder };
        }

        const response = await fetch(`${apiUrl}/items/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            console.error(`Create task failed: ${response.status}`);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Create task error:', error);
        return false;
    }
}

/** 페이지 언로드 시 dirty 데이터를 sendBeacon으로 전송 (안전망) */
export function flushDirtyOnUnload(): void {
    if (dirtyTasks.size === 0 && !dirtyReorder) return;

    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;

    navigator.sendBeacon && navigator.sendBeacon(
        `${apiUrl}/items`,
        JSON.stringify(state.tasks)
    );
}

// ============================================================================
// API 통신 함수들
//
// 서버와의 데이터 동기화를 담당하는 함수들입니다.
// ============================================================================

/**
 * 벌크 저장 — 전체 작업 목록을 서버에 POST. 백업/대량작업/폴백용.
 */
export async function saveBulk(): Promise<void> {
    try {
        const apiUrl = getApiBaseUrl();
        if (!apiUrl) {
            console.warn('No project selected. Cannot save tasks.');
            return;
        }
        let payload: any = state.tasks;
        if (isE2EEnabled() && isCryptoInitialized()) {
            payload = await Promise.all(state.tasks.map(t => encryptTask(t)));
        }

        const response: Response = await fetch(`${apiUrl}/items`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText: string = await response.text();
            console.error(`API Error: ${response.status} ${response.statusText}. Server response: ${errorText}`);
            throw new Error(`Failed to save tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }

        // 벌크 저장 성공 후 스냅샷 갱신 및 dirty 상태 클리어
        snapshotOrder();
        dirtyTasks.clear();
        dirtyReorder = false;

        // 타임라인 설정 로컬 저장 (프로젝트별로 저장)
        if (window.innerWidth > MOBILE_BREAKPOINT) {
            const projectId = postgresApi?.getCurrentProject();
            if (projectId) {
                localStorage.setItem(lsKeyTimelineStart(projectId), state.timelineStartDate.toISOString().split('T')[0]);
                localStorage.setItem(lsKeyTimelineEnd(projectId), state.timelineEndDate.toISOString().split('T')[0]);
            }
        }

        // 자동 백업 확인
        if (shouldCreateBackup()) {
            createBackup();
        }

    } catch (error) {
        console.error("Error saving tasks to API (in catch block):", error);
        throw error;
    }
}

/**
 * 하위 호환 래퍼 — saveTasksOrder() 호출자를 위해 유지.
 */
export async function saveTasksOrder(): Promise<void> {
    await saveBulk();
}

/**
 * 프로젝트 썸네일 URL을 업데이트합니다.
 *
 * @param projectId - 프로젝트 ID
 * @param thumbnailUrl - 썸네일 이미지 URL
 */
export async function updateProjectThumbnail(projectId: string, thumbnailUrl: string): Promise<void> {
    console.log('[Thumbnail] Updating thumbnail for project:', projectId);
    console.log('[Thumbnail] Thumbnail URL:', thumbnailUrl);

    try {
        const response = await fetch(`/api/projects/${projectId}/thumbnail`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ thumbnail_url: thumbnailUrl }),
        });

        const result = await response.json();
        console.log('[Thumbnail] Server response:', result);

        if (!response.ok) {
            console.error('[Thumbnail] Failed to update:', response.status, result);
        } else {
            console.log('[Thumbnail] Successfully updated!');
        }
    } catch (error) {
        console.error('[Thumbnail] Error:', error);
    }
}

/**
 * 세션 유지를 위한 주기적인 서버 핑 함수
 * 5분마다 API를 호출하여 세션 만료를 방지합니다.
 * 또한 브라우저가 온라인 상태로 복귀했을 때 즉시 핑을 보냅니다.
 */
export function startSessionKeepAlive(): void {
    const pingServer = async () => {
        const projectId = postgresApi?.getCurrentProject();
        if (!projectId) return;

        try {
            const apiUrl = getApiBaseUrl();
            if (apiUrl) {
                // 세션 갱신을 위해 가벼운 요청을 보냅니다 (GET)
                // 데이터는 사용하지 않으므로 무시합니다.
                const response = await fetch(`${apiUrl}/items`, { method: 'HEAD' });
                if (response.ok) {
                    console.log('[KeepAlive] 세션 유지 핑 성공');
                } else {
                    console.warn('[KeepAlive] 세션 유지 핑 실패 status:', response.status);
                }
            }
        } catch (error) {
            console.warn('[KeepAlive] 세션 유지 핑 에러:', error);
        }
    };

    console.log('[KeepAlive] 세션 유지 기능이 시작되었습니다.');

    // 1. 주기적 실행
    setInterval(pingServer, KEEP_ALIVE_INTERVAL_MS);

    // 2. 인터넷 재연결 시 즉시 실행
    window.addEventListener('online', () => {
        console.log('[KeepAlive] 인터넷 재연결 감지! 즉시 서버 핑을 보냅니다.');
        pingServer();
    });
}

/**
 * 서버에서 작업 목록을 로드합니다.
 *
 * @returns Promise<void>
 *
 * @description
 * - API에서 작업 데이터 로드
 * - 데이터 검증 및 오류 수정
 * - 수정된 데이터가 있으면 자동 저장
 * - 로컬 스토리지에서 타임라인 설정 복원
 */
export async function loadTasksOrder(): Promise<void> {
    try {
        const apiUrl = getApiBaseUrl();
        if (!apiUrl) {
            console.warn('No project selected. Cannot load tasks.');
            state.tasks = [];
            return;
        }
        const response: Response = await fetch(`${apiUrl}/items`, { cache: 'no-store' });
        if (!response.ok) {
            const errorText: string = await response.text();
            throw new Error(`Failed to load tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }
        let loadedTasks: Task[] = await response.json();

        // E2E 암호화된 프로젝트: 복호화
        if (isE2EEnabled() && isCryptoInitialized() && Array.isArray(loadedTasks) && loadedTasks.length > 0 && (loadedTasks[0] as any).encryptedName) {
            loadedTasks = await decryptTasks(loadedTasks);
        }

        if (Array.isArray(loadedTasks)) {
            // 데이터 검증 및 정리
            const originalLength = loadedTasks.length;
            state.tasks = validateAndCleanupTasks(loadedTasks);

            // 데이터가 수정되었다면 자동 저장
            if (state.tasks.length !== originalLength ||
                state.tasks.some((task, index) =>
                    loadedTasks[index] && task.parentId !== loadedTasks[index].parentId)) {
                console.log('데이터 오류가 감지되고 수정됨, 수정된 버전 저장 중...');
                setTimeout(() => saveBulk(), 1000); // 1초 후 저장 (렌더링 완료 후)
            }
        } else {
            console.warn("로드된 데이터가 배열이 아님. 빈 작업 목록 사용.", loadedTasks);
            state.tasks = [];
        }
    } catch (error) {
        console.error("API에서 작업 로드 오류:", error);

        // 401 Unauthorized 에러는 상위로 전파하여 인증 흐름을 트리거함
        if ((error as Error).message.includes('401') || (error as Error).message.includes('Unauthorized')) {
            throw error;
        }

        // 새 프로젝트일 경우 404 오류가 정상이므로 alert 표시하지 않음
        if (!(error as Error).message.includes('404')) {
            // alert(`작업 로드 오류: ${(error as Error).message}\n빈 목록 또는 이전에 로드된 데이터(있는 경우)로 대체합니다.`);
        }
        state.tasks = [];
    }

    // 로드 성공 후 순서 스냅샷 저장
    snapshotOrder();

    // 검색 엔진 인덱스 빌드 (유휴 시 실행)
    const idleBuild = () => searchEngine.build(state.tasks);
    if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(idleBuild);
    } else {
        setTimeout(idleBuild, 100);
    }

    // 타임라인 설정 복원 (프로젝트별)
    const projectId = postgresApi?.getCurrentProject() || 'gantt';
    const savedTimelineStart: string | null = localStorage.getItem(lsKeyTimelineStart(projectId));
    const savedTimelineEnd: string | null = localStorage.getItem(lsKeyTimelineEnd(projectId));
    if (savedTimelineStart) {
        state.timelineStartDate = new Date(savedTimelineStart);
        const startDateInput = document.getElementById('startDateInput') as HTMLInputElement;
        if (startDateInput) {
            startDateInput.value = savedTimelineStart;
        }
    }
    if (savedTimelineEnd) {
        state.timelineEndDate = new Date(savedTimelineEnd);
        const endDateInput = document.getElementById('endDateInput') as HTMLInputElement;
        if (endDateInput) {
            endDateInput.value = savedTimelineEnd;
        }
    }

    // 날짜 범위 칩 텍스트 동기화
    document.dispatchEvent(new CustomEvent('timeline-dates-restored'));

    // 태그 가중치 로드
    await loadTagWeights();

    // Context Recall 초기화 (유휴 시 실행)
    const initRecall = () => {
        const apiUrl = getApiBaseUrl();
        if (apiUrl) {
            loadContextRecallData(apiUrl).then(() => {
                initContextRecall(state.tasks);
                buildCooccurrenceMatrix();
            }).catch(err => {
                console.warn('[Data] Context recall load failed:', err);
                initContextRecall(state.tasks);
                buildCooccurrenceMatrix();
            });
        } else {
            initContextRecall(state.tasks);
            buildCooccurrenceMatrix();
        }
    };
    if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(initRecall);
    } else {
        setTimeout(initRecall, 200);
    }
}

/**
 * 모든 작업에 기본 속성을 설정합니다.
 *
 * @description
 * - 그룹의 isCollapsed 기본값 설정
 * - isGroup이 정의되지 않은 경우 날짜 유무로 판단
 */
export function setDefaultTaskProperties(): void {
    state.tasks = state.tasks.map(task => ({
        ...task,
        isCollapsed: task.isGroup ? (task.isCollapsed ?? false) : task.isCollapsed,
        isGroup: task.isGroup ?? !(task.start && task.end),
    }));
}

// ============================================================================
// 유틸리티 함수들
// ============================================================================

/**
 * 고유한 작업 ID를 생성합니다.
 *
 * @returns 고유한 ID 문자열
 *
 * @description
 * - 타임스탬프와 랜덤 문자열을 조합하여 생성
 * - 충돌 가능성이 극히 낮은 ID 생성
 */
export function generateUniqueId(): string {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ============================================================================
// 기본값 관리
//
// 새 작업/그룹 생성 시 사용되는 기본값을 관리합니다.
// ============================================================================

/** 초기 기본값 설정 */
const initialDefaultValues: DefaultValues = {
    taskDuration: 1,              // 기본 작업 기간 (1일)
    taskColor: '#C7C7C7',         // 작업 기본 색상 (녹색)
    groupColor: '#2196F3',        // 그룹 기본 색상 (파란색)
    useCurrentDateAsDefault: true, // 오늘 날짜를 기본값으로 사용
    dayWidth: 40,                 // 타임라인 날짜 칸 너비 (픽셀)
};

/**
 * 저장된 기본값을 가져옵니다.
 *
 * @returns 기본값 객체
 *
 * @description
 * - 로컬 스토리지에서 저장된 값 로드
 * - 없으면 초기 기본값 반환
 * - 하위 호환성을 위해 누락된 필드에 기본값 제공
 */
export function getDefaultValues(): DefaultValues {
    const storedValues: string | null = localStorage.getItem(LS_KEY_DEFAULT_VALUES);
    if (storedValues) {
        const parsed = JSON.parse(storedValues) as Partial<DefaultValues>;
        // 기존 데이터와의 호환성을 위해 새 필드에 기본값 제공
        return {
            taskDuration: parsed.taskDuration || 1,
            taskColor: parsed.taskColor || '#C7C7C7',
            groupColor: parsed.groupColor || '#2196F3',
            useCurrentDateAsDefault: parsed.useCurrentDateAsDefault !== undefined ? parsed.useCurrentDateAsDefault : true,
            defaultStartDate: parsed.defaultStartDate,
            dayWidth: parsed.dayWidth || 40,
        };
    }
    return initialDefaultValues;
}

/**
 * 기본값을 저장합니다.
 *
 * @param newValues - 새로운 기본값 객체
 */
export function setDefaultValues(newValues: DefaultValues): void {
    localStorage.setItem(LS_KEY_DEFAULT_VALUES, JSON.stringify(newValues));
}

// 초기 실행 시 기본값 설정
if (!localStorage.getItem(LS_KEY_DEFAULT_VALUES)) {
    setDefaultValues(initialDefaultValues);
}

// ============================================================================
// 자동 백업 시스템
//
// 데이터 손실을 방지하기 위한 주기적 백업 기능입니다.
// 8시간마다 자동으로 백업을 생성합니다.
// ============================================================================

/**
 * 현재 작업 데이터의 백업을 생성합니다.
 * 전용 project_backups 테이블에 JSONB로 저장됩니다.
 */
async function createBackup(): Promise<void> {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;

    try {
        const response = await fetch(`/api/projects/${projectId}/backups`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(state.tasks),
        });

        if (!response.ok) {
            throw new Error(`Backup failed: ${response.status} ${response.statusText}`);
        }

        console.log(`백업 생성 성공: ${projectId}`);
        localStorage.setItem(`lastBackupTime_${projectId}`, new Date().toISOString());
    } catch (error) {
        console.error('백업 생성 실패:', error);
    }
}

/**
 * 백업 생성이 필요한지 확인합니다.
 *
 * @returns 백업 필요 여부
 *
 * @description
 * - 마지막 백업으로부터 8시간 경과 여부 확인
 * - 처음 실행 시 항상 true 반환
 */
function shouldCreateBackup(): boolean {
    const projectId = postgresApi?.getCurrentProject() || 'gantt';
    const lastBackupTime = localStorage.getItem(`lastBackupTime_${projectId}`);
    if (!lastBackupTime) return true;

    const lastBackup = new Date(lastBackupTime);
    const now = new Date();

    return (now.getTime() - lastBackup.getTime()) >= BACKUP_INTERVAL_MS;
}

/**
 * 자동 백업 시스템을 시작합니다.
 *
 * @description
 * - 페이지 로드 시 초기 백업 확인
 * - 30분마다 주기적 확인
 */
export function startAutoBackup(): void {
    if (shouldCreateBackup()) {
        createBackup();
    }
    // Remove the window wrapping of saveTasksOrder entirely
    // Keep only the periodic check
    setInterval(() => {
        if (shouldCreateBackup()) {
            createBackup();
        }
    }, BACKUP_CHECK_INTERVAL_MS);
    console.log('자동 백업 시스템 시작 - 30분마다 확인하고 8시간이 지났으면 백업');
}

// 이전 세션에서 pending_discard 플래그가 남아있으면 정리 (bfcache 우회 대비)
(function cleanupPendingDiscards() {
    const currentUrl = window.location.pathname;
    for (const key of Object.keys(localStorage)) {
        if (!key.startsWith('pending_discard_')) continue;
        const projectId = key.replace('pending_discard_', '');
        // bfcache 복귀 시 현재 프로젝트 페이지면 건너뜀 (아직 사용 중)
        if (currentUrl === `/project/${projectId}`) continue;
        const token = localStorage.getItem(`quickstart_discard_token_${projectId}`);
        if (token) {
            fetch(`/api/projects/${projectId}/discard`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            }).catch(() => {});
        }
        localStorage.removeItem(`pending_discard_${projectId}`);
        localStorage.removeItem(`quickstart_project_${projectId}`);
        localStorage.removeItem(`quickstart_discard_token_${projectId}`);
    }
})();

// 페이지 언로드 시 백업 (브라우저 닫을 때)
window.addEventListener('beforeunload', (e) => {
    // Dirty 작업 flush (데이터 유실 방지)
    flushDirtyOnUnload();

    if (shouldCreateBackup()) {
        const projectId = postgresApi?.getCurrentProject();
        if (projectId && navigator.sendBeacon) {
            navigator.sendBeacon(
                `/api/projects/${projectId}/backups`,
                new Blob([JSON.stringify(state.tasks)], { type: 'application/json' })
            );
        }
    }

    // 퀵스타트 프로젝트 이탈: 삭제 예약 + (태스크 있으면) Stay/Leave 경고
    // Electron에서는 X = 트레이 숨기기이므로 경고 불필요
    const qsProjectId = postgresApi?.getCurrentProject();
    if (qsProjectId && localStorage.getItem(`quickstart_project_${qsProjectId}`) === 'true' && !isElectron()) {
        localStorage.setItem(`pending_discard_${qsProjectId}`, 'true');
        if (state.tasks.length > 0) {
            beforeUnloadTriggered = true;
            e.preventDefault();
            e.returnValue = ''; // Chrome/Edge에서 beforeunload 대화상자 표시에 필수
        }
    }
});

// beforeunload 후 "머무르기" 선택 시 프로젝트 설정 모달 표시
let beforeUnloadTriggered = false;

window.addEventListener('focus', async () => {
    if (beforeUnloadTriggered) {
        beforeUnloadTriggered = false;
        // 사용자가 머무르기 선택 → 삭제 예약 취소
        const qsProjectId = postgresApi?.getCurrentProject();
        if (qsProjectId) {
            localStorage.removeItem(`pending_discard_${qsProjectId}`);
        }
        // 동적 import로 순환 의존성 방지
        const { projectManager } = await import('./projectManager');
        projectManager.showProjectSetupModal();
    }
});

// pagehide: 페이지가 실제 종료될 때 즉시 beacon 전송 (fast path)
// e.persisted = true면 bfcache 진입 → beacon 생략, pending_discard 플래그가 다음 페이지에서 처리함
window.addEventListener('pagehide', (e) => {
    if (!e.persisted) {
        const qsProjectId = postgresApi?.getCurrentProject();
        if (qsProjectId && localStorage.getItem(`quickstart_project_${qsProjectId}`) === 'true') {
            const token = localStorage.getItem(`quickstart_discard_token_${qsProjectId}`);
            if (navigator.sendBeacon && token) {
                navigator.sendBeacon(
                    `/api/projects/${qsProjectId}/discard`,
                    new Blob([JSON.stringify({ token })], { type: 'application/json' })
                );
            }
            localStorage.removeItem(`pending_discard_${qsProjectId}`);
            localStorage.removeItem(`quickstart_project_${qsProjectId}`);
            localStorage.removeItem(`quickstart_discard_token_${qsProjectId}`);
            localStorage.removeItem('currentProjectId');
        }
    }
    // e.persisted = true: pending_discard 플래그 유지 → 다음 페이지 init에서 cleanup 처리
});

// ============================================================================
// 외부 API 제공
//
// 프로그래밍 방식으로 Gantt 차트를 제어할 수 있는 API를 제공합니다.
// window.ganttAPI를 통해 접근 가능합니다.
// ============================================================================

/**
 * 외부 API를 통해 새 작업 또는 그룹을 추가합니다.
 *
 * @param taskData - 추가할 작업 데이터 (부분 객체 허용)
 * @returns 성공 여부, 메시지, 생성된 작업 ID
 *
 * @example
 * // 새 작업 추가
 * await ganttAPI.addTask({
 *   name: '새 작업',
 *   start: '2025-03-01',
 *   end: '2025-03-05',
 *   color: '#FF5722'
 * });
 *
 * // 새 그룹 추가
 * await ganttAPI.addTask({
 *   name: '새 그룹',
 *   isGroup: true,
 *   color: '#2196F3'
 * });
 */
export async function addTaskFromAPI(taskData: Partial<Task>): Promise<{ success: boolean; message: string; taskId?: string }> {
    try {
        // 기본값 로드
        const defaultValues = getDefaultValues();

        // 필수 필드 검증
        if (!taskData.name || !taskData.name.trim()) {
            return { success: false, message: '작업 이름은 필수입니다' };
        }

        // 새 작업/그룹 생성
        const newTask: Task = {
            id: taskData.id || generateUniqueId(),
            name: taskData.name.trim(),
            isGroup: taskData.isGroup || false,
            parentId: taskData.parentId || null,
            color: taskData.color || (taskData.isGroup ? defaultValues.groupColor : defaultValues.taskColor),
            description: taskData.description || '',
            tags: taskData.tags || [],
        };

        // 그룹이 아닌 경우 날짜 처리
        if (!newTask.isGroup) {
            if (taskData.start && taskData.end) {
                newTask.start = taskData.start;
                newTask.end = taskData.end;
            } else {
                // 기본 날짜 설정
                const startDate = defaultValues.useCurrentDateAsDefault
                    ? new Date()
                    : new Date(defaultValues.defaultStartDate || new Date());
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + (defaultValues.taskDuration - 1));

                newTask.start = formatDate(startDate);
                newTask.end = formatDate(endDate);
            }

            // 날짜 검증
            const startDate = new Date(newTask.start!);
            const endDate = new Date(newTask.end!);
            if (startDate > endDate) {
                return { success: false, message: '종료일은 시작일 이후여야 합니다' };
            }
        } else {
            // 그룹인 경우 collapse 상태 설정
            newTask.isCollapsed = taskData.isCollapsed !== undefined ? taskData.isCollapsed : false;
        }

        // 부모 검증
        if (newTask.parentId) {
            const parent = state.tasks.find(t => t.id === newTask.parentId);
            if (!parent) {
                return { success: false, message: `ID '${newTask.parentId}'인 부모 작업을 찾을 수 없음` };
            }
            if (!parent.isGroup) {
                return { success: false, message: '부모는 그룹이어야 합니다' };
            }
        }

        // ID 중복 검증
        if (state.tasks.find(t => t.id === newTask.id)) {
            return { success: false, message: `ID '${newTask.id}'인 작업이 이미 존재합니다` };
        }

        // 작업 추가 (최상단)
        state.tasks.unshift(newTask);
        searchEngine.updateTask(newTask);

        // 서버에 개별 생성 + 리오더
        await createTaskOnServer(newTask, 0);
        markDirtyReorder();
        renderGantt();

        return {
            success: true,
            message: `${newTask.isGroup ? '그룹' : '작업'} '${newTask.name}' 추가 성공`,
            taskId: newTask.id
        };

    } catch (error) {
        console.error('API를 통한 작업 추가 오류:', error);
        return {
            success: false,
            message: `작업 추가 오류: ${(error as Error).message}`
        };
    }
}

/**
 * 여러 개의 작업을 한 번에 추가합니다.
 *
 * @param tasksData - 추가할 작업 데이터 배열
 * @returns 전체 성공 여부, 요약 메시지, 각 작업별 결과
 *
 * @example
 * const result = await ganttAPI.addMultipleTasks([
 *   { name: '작업 1', start: '2025-03-01', end: '2025-03-02' },
 *   { name: '작업 2', start: '2025-03-03', end: '2025-03-04' },
 *   { name: '그룹 1', isGroup: true }
 * ]);
 */
export async function addMultipleTasksFromAPI(tasksData: Partial<Task>[]): Promise<{ success: boolean; message: string; results: Array<{ taskId?: string; success: boolean; message: string }> }> {
    const results: Array<{ taskId?: string; success: boolean; message: string }> = [];
    let successCount = 0;

    for (const taskData of tasksData) {
        const result = await addTaskFromAPI(taskData);
        results.push(result);
        if (result.success) successCount++;
    }

    return {
        success: successCount === tasksData.length,
        message: `${successCount}/${tasksData.length}개 작업 추가 성공`,
        results
    };
}

// 전역 API 노출
if (typeof window !== 'undefined') {
    /**
     * Gantt 차트 외부 API
     *
     * @global
     * @namespace ganttAPI
     *
     * @property {Function} addTask - 단일 작업 추가
     * @property {Function} addMultipleTasks - 여러 작업 한 번에 추가
     * @property {Function} getTasks - 모든 작업 조회
     * @property {Function} getTask - 특정 ID의 작업 조회
     * @property {Function} refresh - 화면 갱신
     */
    (window as any).ganttAPI = {
        addTask: addTaskFromAPI,
        addMultipleTasks: addMultipleTasksFromAPI,
        getTasks: () => state.tasks,
        getTask: (id: string) => state.tasks.find(t => t.id === id),
        refresh: () => renderGantt()
    };
}

// ============================================================================
// 태그 가중치 API
// ============================================================================

/** 서버에서 태그 가중치 로드 */
export async function loadTagWeights(): Promise<void> {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;

    try {
        const response = await fetch(`${apiUrl}/tag-weights`);
        if (response.ok) {
            const data = await response.json();

            if (data.encrypted && isE2EEnabled() && isCryptoInitialized()) {
                // E2E: 암호화된 블롭 복호화
                state.tagWeights = await decryptTagWeights(data.encrypted);
            } else if (Array.isArray(data)) {
                // 비E2E: 기존 배열 형식
                state.tagWeights = {};
                for (const w of data) {
                    state.tagWeights[w.tagPath] = w.weight;
                }
            } else {
                state.tagWeights = {};
            }
            recomputeGlobalPriorities();
        }
    } catch (error) {
        console.error('Failed to load tag weights:', error);
    }
}

/** 태그 가중치 디바운스 저장 */
let tagWeightSaveTimer: ReturnType<typeof setTimeout> | null = null;

export function saveTagWeightsDebounced(): void {
    if (tagWeightSaveTimer) clearTimeout(tagWeightSaveTimer);
    tagWeightSaveTimer = setTimeout(async () => {
        const apiUrl = getApiBaseUrl();
        if (!apiUrl) return;

        const e2e = isE2EEnabled() && isCryptoInitialized();

        try {
            if (e2e) {
                // E2E: 암호화된 블롭으로 전송
                const encrypted = await encryptTagWeights(state.tagWeights);
                await fetch(`${apiUrl}/tag-weights`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ encrypted }),
                });
            } else {
                // 비E2E: 기존 배열 형식
                const payload = Object.entries(state.tagWeights).map(([tagPath, weight]) => ({
                    tagPath,
                    weight,
                }));
                await fetch(`${apiUrl}/tag-weights`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
            }
        } catch (error) {
            console.error('Failed to save tag weights:', error);
        }
    }, TAG_WEIGHT_SAVE_DEBOUNCE_MS);
}

/** 태그 그룹 내 작업 순서 저장 */
export async function saveTagGroupReorder(tagPath: string, orderedTaskIds: string[]): Promise<void> {
    // Optimistic local update
    orderedTaskIds.forEach((taskId, index) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            if (!task.tagPriorities) task.tagPriorities = {};
            task.tagPriorities[tagPath] = index;
        }
    });

    recomputeGlobalPriorities();

    // E2E: 서버에서 tag_priorities 직접 수정 불가 → dirty task로 PATCH
    if (isE2EEnabled() && isCryptoInitialized()) {
        orderedTaskIds.forEach(taskId => markDirtyTask(taskId));
        return;
    }

    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;

    try {
        await fetch(`${apiUrl}/items/reorder-tag-group`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tagPath, orderedTaskIds }),
        });
    } catch (error) {
        console.error('Tag group reorder failed:', error);
    }
}

// ============================================================================
// 초기화
// ============================================================================

// 페이지 로드 시 자동 백업 시스템 시작
if (typeof window !== 'undefined') {
    // DOM이 로드된 후 백업 시작
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startAutoBackup);
    } else {
        startAutoBackup();
    }
}
