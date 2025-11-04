/// <reference path="types.ts" />
/// <reference path="canvasStorage.ts" />
/// <reference path="phoenix_socket.ts" />
/// <reference path="data.ts" />

/**
 * Canvas와 Gantt 간의 데이터 동기화를 관리하는 모듈
 * Phoenix WebSocket을 통한 실시간 동기화 지원
 */

// phoenixSocket은 phoenix_socket.ts에서 전역으로 노출됨

// 실시간 동기화 활성화 플래그
let realtimeSyncEnabled = false;

/**
 * Phoenix Socket을 통한 실시간 동기화 초기화
 */
async function initRealtimeSync(projectId: string): Promise<void> {
    try {
        console.log('[SyncManager] 실시간 동기화 초기화 중...', projectId);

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
                // Canvas 노트 연결 해제
                if (payload.taskId) {
                    await handleTaskDeletion(payload.taskId);
                }
            },

            // 작업 순서 변경 이벤트 수신
            onTasksReordered: async (payload) => {
                console.log('[SyncManager] 작업 순서 변경 이벤트 수신:', payload);
                // json.godd.app에서 최신 데이터 가져오기
                await reloadTasksFromServer();
            },

            // Canvas 노트 수정 이벤트 수신
            onCanvasNoteUpdated: async (payload) => {
                console.log('[SyncManager] Canvas 노트 수정 이벤트 수신:', payload);
                // Canvas 데이터 다시 로드
                if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                    if (typeof canvasStorage !== 'undefined' && canvasStorage.invalidateCache) {
                        canvasStorage.invalidateCache();
                    }
                    renderCanvas();
                }
            },

            // Canvas 노트 삭제 이벤트 수신
            onCanvasNoteDeleted: async (payload) => {
                console.log('[SyncManager] Canvas 노트 삭제 이벤트 수신:', payload);
                // Canvas 데이터 다시 로드
                if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                    if (typeof canvasStorage !== 'undefined' && canvasStorage.invalidateCache) {
                        canvasStorage.invalidateCache();
                    }
                    renderCanvas();
                }
            }
        });

        realtimeSyncEnabled = true;
        console.log('[SyncManager] 실시간 동기화 활성화됨');
    } catch (error) {
        console.error('[SyncManager] 실시간 동기화 초기화 실패:', error);
        realtimeSyncEnabled = false;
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

            // 무조건 렌더링 (currentView 체크 제거)
            if (typeof renderGantt === 'function') {
                console.log('[SyncManager] Gantt 차트 렌더링 중...');
                renderGantt();
            }

            // Canvas도 렌더링이 필요한 경우
            if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                console.log('[SyncManager] Canvas 렌더링 중...');
                renderCanvas();
            }

            // Canvas와 데이터 동기화
            await validateDataSync();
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
 * Gantt 작업이 수정될 때 Canvas 노트를 업데이트
 */
async function syncTaskToCanvas(task: Task): Promise<void> {
    try {
        // 이 작업과 연결된 모든 Canvas 노트 찾기
        const allData = await canvasStorage.loadAllCanvasData();
        const canvasNotes = allData.notes;
        let notesUpdated = false;
        
        for (const note of canvasNotes) {
            if (note.taskId === task.id) {
                // 노트 업데이트
                note.title = task.name;
                note.content = task.description || '';
                notesUpdated = true;
            }
        }
        
        if (notesUpdated) {
            // 업데이트된 노트들 저장
            await canvasStorage.saveAllCanvasData(
                canvasNotes,
                allData.connections,
                allData.state || { zoom: 1, panX: 0, panY: 0 }
            );
            
            // Canvas가 현재 표시되고 있다면 다시 렌더링
            if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                renderCanvas();
            }
            
            console.log(`Canvas 노트 동기화 완료: ${task.name}`);
        }
    } catch (error) {
        console.error('Canvas 노트 동기화 실패:', error);
    }
}

/**
 * Canvas 노트가 수정될 때 Gantt 작업을 업데이트
 */
function syncCanvasToTask(note: CanvasNote): void {
    if (!note.taskId) return;
    
    const task = (window as any).tasks?.find((t: Task) => t.id === note.taskId);
    if (task) {
        // 작업 업데이트
        task.name = note.title;
        task.description = note.content;
        
        // 작업 목록 저장
        if (typeof saveTasksOrder === 'function') {
            saveTasksOrder();
        }
        
        // Gantt가 현재 표시되고 있다면 다시 렌더링
        if (typeof renderGantt === 'function' && (window as any).currentView === 'gantt') {
            renderGantt();
        }
        
        console.log(`Gantt 작업 동기화 완료: ${task.name}`);
    }
}

/**
 * 작업이 삭제될 때 Canvas 노트의 연결을 해제
 */
async function handleTaskDeletion(taskId: string): Promise<void> {
    try {
        const allData = await canvasStorage.loadAllCanvasData();
        const canvasNotes = allData.notes;
        let notesUpdated = false;
        
        for (const note of canvasNotes) {
            if (note.taskId === taskId) {
                // 노트는 유지하되 작업 연결만 해제
                note.taskId = undefined;
                notesUpdated = true;
            }
        }
        
        if (notesUpdated) {
            await canvasStorage.saveAllCanvasData(
                canvasNotes,
                allData.connections,
                allData.state || { zoom: 1, panX: 0, panY: 0 }
            );
            
            // Canvas가 현재 표시되고 있다면 다시 렌더링
            if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                renderCanvas();
            }
            
            console.log(`작업 삭제로 인한 Canvas 노트 연결 해제: ${taskId}`);
        }
    } catch (error) {
        console.error('Canvas 노트 연결 해제 실패:', error);
    }
}

/**
 * 전체 데이터 동기화 검증 및 수정
 */
async function validateDataSync(): Promise<void> {
    try {
        const allData = await canvasStorage.loadAllCanvasData();
        const canvasNotes = allData.notes;
        let notesUpdated = false;
        
        for (const note of canvasNotes) {
            if (note.taskId) {
                const task = (window as any).tasks?.find((t: Task) => t.id === note.taskId);
                
                if (!task) {
                    // 작업이 삭제된 경우 노트의 taskId 제거
                    note.taskId = undefined;
                    notesUpdated = true;
                } else if (note.title !== task.name || note.content !== (task.description || '')) {
                    // 데이터가 일치하지 않는 경우 작업 데이터로 동기화
                    note.title = task.name;
                    note.content = task.description || '';
                    notesUpdated = true;
                }
            }
        }
        
        if (notesUpdated) {
            console.log('데이터 동기화 필요:', canvasNotes.filter(n => n.taskId).length, '개 노트');
            await canvasStorage.saveAllCanvasData(
                canvasNotes,
                allData.connections,
                allData.state || { zoom: 1, panX: 0, panY: 0 }
            );
            console.log('데이터 동기화 검증 및 수정 완료');
        } else {
            console.log('데이터 동기화 필요 없음 - 모든 데이터가 일치함');
        }
    } catch (error) {
        console.error('데이터 동기화 검증 실패:', error);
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
            console.log('다른 탭에서 Gantt 데이터 변경 감지');
            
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
                console.error('작업 데이터 로드 실패:', error);
            }
            
            // Canvas 노트 동기화
            validateDataSync();
            
            // 현재 뷰 다시 렌더링
            if ((window as any).currentView === 'gantt' && typeof renderGantt === 'function') {
                renderGantt();
            }
        }
    });
    
    // BroadcastChannel을 사용한 IndexedDB 변경 알림
    if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel('canvas-sync');
        const currentTabId = window.performance.now(); // 현재 탭 ID
        
        channel.addEventListener('message', (event) => {
            if (event.data.type === 'canvas-updated') {
                // 자기 자신이 보낸 메시지는 무시
                if (event.data.tabId === currentTabId) {
                    return;
                }
                
                console.log('다른 탭에서 Canvas 데이터 변경 감지');
                
                // Canvas가 현재 표시되고 있다면 캐시 무효화 후 다시 렌더링
                if ((window as any).currentView === 'canvas' && typeof renderCanvas === 'function') {
                    // 캐시 무효화
                    if (typeof canvasStorage !== 'undefined' && canvasStorage.invalidateCache) {
                        canvasStorage.invalidateCache();
                    }
                    renderCanvas();
                }
            }
        });
    }
}

// 현재 탭 ID (고정값)
const CURRENT_TAB_ID = window.performance.now();

/**
 * Canvas 데이터 변경 시 다른 탭에 알림
 */
function notifyCanvasUpdate(): void {
    if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel('canvas-sync');
        channel.postMessage({ 
            type: 'canvas-updated',
            timestamp: Date.now(),
            tabId: CURRENT_TAB_ID // 현재 탭 ID 사용
        });
    }
}

// 초기화 시 실행
document.addEventListener('DOMContentLoaded', () => {
    // 크로스 탭 동기화 초기화
    initCrossTabSync();

    // 초기 데이터 동기화 검증 - 한 번만 실행
    setTimeout(() => {
        // Canvas가 로드된 경우에만 동기화 검증
        if (typeof canvasStorage !== 'undefined') {
            validateDataSync();
        }
    }, 2000); // 2초 후 실행
});

// 전역 함수로 노출 (다른 모듈에서 사용 가능)
(window as any).initRealtimeSync = initRealtimeSync;
(window as any).broadcastTaskChange = broadcastTaskChange;
(window as any).handleTaskDeletion = handleTaskDeletion;
(window as any).syncTaskToCanvas = syncTaskToCanvas;
(window as any).notifyCanvasUpdate = notifyCanvasUpdate;
(window as any).validateDataSync = validateDataSync;