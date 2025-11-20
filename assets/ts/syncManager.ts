/// <reference path="types.ts" />
/// <reference path="phoenix_socket.ts" />
/// <reference path="data.ts" />

/**
 * Gantt 작업 간의 데이터 동기화를 관리하는 모듈
 * Phoenix WebSocket을 통한 실시간 동기화 지원
 */

// phoenixSocket은 phoenix_socket.ts에서 전역으로 노출됨

// 실시간 동기화 활성화 플래그
let realtimeSyncEnabled = false;

/**
 * Phoenix Socket을 통한 실시간 동기화 초기화
 */
async function initRealtimeSync(projectId: string, password?: string): Promise<void> {
    try {
        console.log('[SyncManager] 실시간 동기화 초기화 중...', projectId);
        console.log('[SyncManager] Password provided:', password ? '***' : '(empty)');

        // Socket 연결
        const phoenixSocket = (window as any).phoenixSocket;
        if (!phoenixSocket) {
            throw new Error('PhoenixSocket not initialized');
        }

        phoenixSocket.connect();

        // 프로젝트 채널 참여 및 이벤트 핸들러 설정
        await phoenixSocket.joinProject(projectId, {
            // 작업 생성 이벤트 수신
            onTaskCreated: async (payload) => {
                console.log('[SyncManager] 작업 생성 이벤트 수신:', payload);
                // json.godd.app에서 최신 데이터 가져오기
                await reloadTasksFromServer();
            },

            // 작업 수정 이벤트 수신
            onTaskUpdated: async (payload) => {
                console.log('[SyncManager] 작업 수정 이벤트 수신:', payload);
                // json.godd.app에서 최신 데이터 가져오기
                await reloadTasksFromServer();
            },

            // 작업 삭제 이벤트 수신
            onTaskDeleted: async (payload) => {
                console.log('[SyncManager] 작업 삭제 이벤트 수신:', payload);
                // json.godd.app에서 최신 데이터 가져오기
                await reloadTasksFromServer();
            },

            // 작업 순서 변경 이벤트 수신
            onTasksReordered: async (payload) => {
                console.log('[SyncManager] 작업 순서 변경 이벤트 수신:', payload);
                // json.godd.app에서 최신 데이터 가져오기
                await reloadTasksFromServer();
            }
        }, password);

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
 * json.godd.app에서 최신 작업 데이터 다시 로드
 */
async function reloadTasksFromServer(): Promise<void> {
    try {
        console.log('[SyncManager] 서버에서 최신 데이터 로드 중...');

        // loadTasksOrder 함수가 있다면 호출
        if (typeof loadTasksOrder === 'function') {
            await loadTasksOrder();
            console.log('[SyncManager] 데이터 로드 완료, tasks 개수:', (window as any).tasks?.length);

            // 무조건 렌더링
            if (typeof renderGantt === 'function') {
                console.log('[SyncManager] Gantt 차트 렌더링 중...');
                renderGantt();
            }
        }
    } catch (error) {
        console.error('[SyncManager] 서버 데이터 로드 실패:', error);
    }
}

/**
 * 작업 변경 시 WebSocket으로 브로드캐스트
 */
function broadcastTaskChange(eventType: 'created' | 'updated' | 'deleted' | 'reordered', data?: any): void {
    const phoenixSocket = (window as any).phoenixSocket;

    if (!realtimeSyncEnabled || !phoenixSocket || !phoenixSocket.isInChannel()) {
        console.log('[SyncManager] 실시간 동기화 비활성화 또는 채널 미연결 상태');
        return;
    }

    try {
        switch (eventType) {
            case 'created':
                phoenixSocket.broadcastTaskCreated(data);
                break;
            case 'updated':
                phoenixSocket.broadcastTaskUpdated(data);
                break;
            case 'deleted':
                phoenixSocket.broadcastTaskDeleted(data);
                break;
            case 'reordered':
                phoenixSocket.broadcastTasksReordered(data);
                break;
        }
    } catch (error) {
        console.error(`[SyncManager] ${eventType} 이벤트 브로드캐스트 실패:`, error);
    }
}

/**
 * 작업이 삭제될 때 처리
 */
async function handleTaskDeletion(taskId: string): Promise<void> {
    try {
        console.log('[SyncManager] 작업 삭제 처리:', taskId);
        // 필요한 경우 여기에 작업 삭제 시 추가 로직 작성
        // 예: 삭제된 작업과 관련된 데이터 정리 등
    } catch (error) {
        console.error('[SyncManager] 작업 삭제 처리 실패:', error);
    }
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
                    const tasksArray = (window as any).tasks;
                    if (tasksArray) {
                        tasksArray.length = 0;
                        tasksArray.push(...JSON.parse(savedData));
                    }
                }
            } catch (error) {
                console.error('[SyncManager] 작업 데이터 로드 실패:', error);
            }

            // 현재 뷰 다시 렌더링
            if (typeof renderGantt === 'function') {
                renderGantt();
            }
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

// 전역 함수로 노출 (다른 모듈에서 사용 가능)
if (typeof window !== 'undefined') {
    (window as any).initRealtimeSync = initRealtimeSync;
    (window as any).broadcastTaskChange = broadcastTaskChange;
    (window as any).handleTaskDeletion = handleTaskDeletion;
}
