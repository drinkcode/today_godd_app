import { phoenixSocket } from './phoenix_socket';
import { loadTasksOrder, isRecentlySaved, isReorderRecentlySaved, getSearchEngine } from './data';
import { renderGantt } from './render';
import { state } from './config';
import { isE2EEnabled, isInitialized as isCryptoInitialized, decryptTask } from './crypto';

/**
 * Gantt 작업 간의 데이터 동기화를 관리하는 모듈
 * Phoenix WebSocket을 통한 실시간 동기화 지원
 *
 * 브로드캐스트는 서버 사이드에서 처리 (REST API 컨트롤러 → Endpoint.broadcast)
 * 클라이언트는 이벤트 수신 시 delta payload로 state를 직접 갱신 (GET 라운드트립 제거)
 */

// 실시간 동기화 활성화 플래그
let realtimeSyncEnabled = false;

// 리로드 디바운스 (서버에서 빠르게 연속 브로드캐스트가 올 때 한 번만 리로드)
let reloadTimer: ReturnType<typeof setTimeout> | null = null;
const RELOAD_DEBOUNCE_MS = 200;

/**
 * Phoenix Socket을 통한 실시간 동기화 초기화
 */
export async function initRealtimeSync(projectId: string, password?: string, token?: string): Promise<void> {
    try {
        console.log('[SyncManager] 실시간 동기화 초기화 중...', projectId);
        console.log('[SyncManager] Password provided:', password ? '***' : '(empty)');

        // Socket 연결
        if (!phoenixSocket) {
            throw new Error('PhoenixSocket not initialized');
        }

        phoenixSocket.connect();

        // 프로젝트 채널 참여 및 이벤트 핸들러 설정
        await phoenixSocket.joinProject(projectId, {
            // 작업 생성 이벤트 수신
            onTaskCreated: async (payload) => {
                console.log('[SyncManager] 작업 생성 이벤트 수신:', payload);
                if (payload.task) {
                    applyTaskDelta('created', payload);
                } else {
                    reloadTasksFromServer();
                }
            },

            // 작업 수정 이벤트 수신
            onTaskUpdated: async (payload) => {
                console.log('[SyncManager] 작업 수정 이벤트 수신:', payload);
                if (payload.task) {
                    applyTaskDelta('updated', payload);
                } else {
                    reloadTasksFromServer();
                }
            },

            // 작업 삭제 이벤트 수신
            onTaskDeleted: async (payload) => {
                console.log('[SyncManager] 작업 삭제 이벤트 수신:', payload);
                if (payload.taskId) {
                    applyTaskDelta('deleted', payload);
                } else {
                    reloadTasksFromServer();
                }
            },

            // 작업 순서 변경 이벤트 수신 (전체 리로드 필요)
            onTasksReordered: async (payload) => {
                if (isReorderRecentlySaved()) {
                    console.log('[SyncManager] reorder 자기 에코 건너뜀');
                    return;
                }
                console.log('[SyncManager] 작업 순서 변경 이벤트 수신:', payload);
                reloadTasksFromServer();
            }
        }, password, token);

        realtimeSyncEnabled = true;
        console.log('[SyncManager] 실시간 동기화 활성화됨');
    } catch (error) {
        // unauthorized 에러는 비밀번호 보호된 프로젝트에서 초기 접속 시 발생할 수 있는 정상이므로 경고 수준으로 로그
        if ((error as Error).message.includes('unauthorized')) {
            console.warn('[SyncManager] 실시간 동기화 인증 필요 (비밀번호 입력 대기 중)');
        } else {
            console.error('[SyncManager] 실시간 동기화 초기화 실패:', error);
        }
        realtimeSyncEnabled = false;
        throw error;
    }
}

/**
 * 서버에서 최신 작업 데이터 다시 로드 (500ms 디바운스)
 *
 * 서버에서 빠르게 연속으로 브로드캐스트가 올 때 (예: 개별 PATCH 10개)
 * 한 번만 리로드하여 불필요한 API 호출을 방지합니다.
 */
function reloadTasksFromServer(): void {
    if (reloadTimer) clearTimeout(reloadTimer);

    reloadTimer = setTimeout(async () => {
        reloadTimer = null;
        try {
            console.log('[SyncManager] 서버에서 최신 데이터 로드 중...');
            await loadTasksOrder();
            console.log('[SyncManager] 데이터 로드 완료, tasks 개수:', state.tasks?.length);
            renderGantt();
        } catch (error) {
            console.error('[SyncManager] 서버 데이터 로드 실패:', error);
        }
    }, RELOAD_DEBOUNCE_MS);
}

/**
 * 서버에서 받은 delta payload를 state.tasks에 직접 반영
 * GET 라운드트립 없이 즉시 UI 갱신
 */
async function applyTaskDelta(type: 'created' | 'updated' | 'deleted', payload: any): Promise<void> {
    if (!state.tasks) return;

    const e2e = isE2EEnabled() && isCryptoInitialized();

    switch (type) {
        case 'created': {
            let task = payload.task;
            if (e2e && task.encryptedName) {
                task = await decryptTask(task);
            }
            if (!state.tasks.find(t => t.id === task.id)) {
                state.tasks.push(task);
            }
            getSearchEngine().updateTask(task);
            break;
        }
        case 'updated': {
            let task = payload.task;
            // 자기 에코 방지: 최근 이 클라이언트에서 저장한 태스크는 건너뜀
            if (isRecentlySaved(task.id)) {
                console.log('[SyncManager] 자기 에코 건너뜀:', task.id);
                return;
            }
            if (e2e && task.encryptedName) {
                task = await decryptTask(task);
            }
            const idx = state.tasks.findIndex(t => t.id === task.id);
            if (idx !== -1) {
                state.tasks[idx] = { ...state.tasks[idx], ...task };
                getSearchEngine().updateTask(state.tasks[idx]);
            } else {
                state.tasks.push(task);
                getSearchEngine().updateTask(task);
            }
            break;
        }
        case 'deleted': {
            const taskId = payload.taskId;
            state.tasks = state.tasks.filter(t => t.id !== taskId);
            getSearchEngine().removeTask(taskId);
            break;
        }
    }

    console.log(`[SyncManager] Delta 적용: ${type}, tasks 개수:`, state.tasks.length);
    debouncedRender();
}

// Delta 적용 후 렌더링 디바운스 (빠른 연속 이벤트 대응)
let renderTimer: ReturnType<typeof setTimeout> | null = null;
const RENDER_DEBOUNCE_MS = 50;

function debouncedRender(): void {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
        renderTimer = null;
        renderGantt();
    }, RENDER_DEBOUNCE_MS);
}

/**
 * 다른 탭에서의 변경사항을 감지하고 동기화
 */
function initCrossTabSync(): void {
    // LocalStorage 변경 감지 (Gantt 데이터)
    window.addEventListener('storage', (e) => {
        if (e.key === 'ganttTasks' && e.newValue) {
            // 다른 탭에서 작업이 변경됨
            console.log('[SyncManager] 다른 탭에서 Gantt 데이터 변경 감지');

            // 데이터 다시 로드
            try {
                const savedData = localStorage.getItem('ganttTasks');
                if (savedData) {
                    const tasksArray = state.tasks;
                    if (tasksArray) {
                        tasksArray.length = 0;
                        tasksArray.push(...JSON.parse(savedData));
                    }
                }
            } catch (error) {
                console.error('[SyncManager] 작업 데이터 로드 실패:', error);
            }

            // 현재 뷰 다시 렌더링
            renderGantt();
        }
    });
}

// 초기화 시 실행
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        // 크로스 탭 동기화 초기화
        initCrossTabSync();
    });
}
