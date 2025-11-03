/// <reference path="types.ts" />
/// <reference path="canvasStorage.ts" />

/**
 * Canvas와 Gantt 간의 데이터 동기화를 관리하는 모듈
 */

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
            if (typeof renderCanvas === 'function' && currentView === 'canvas') {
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
    
    const task = tasks.find(t => t.id === note.taskId);
    if (task) {
        // 작업 업데이트
        task.name = note.title;
        task.description = note.content;
        
        // 작업 목록 저장
        if (typeof saveTasksOrder === 'function') {
            saveTasksOrder();
        }
        
        // Gantt가 현재 표시되고 있다면 다시 렌더링
        if (typeof renderGantt === 'function' && currentView === 'gantt') {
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
            if (typeof renderCanvas === 'function' && currentView === 'canvas') {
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
                const task = tasks.find(t => t.id === note.taskId);
                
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
                    tasks.length = 0;
                    tasks.push(...JSON.parse(savedData));
                }
            } catch (error) {
                console.error('작업 데이터 로드 실패:', error);
            }
            
            // Canvas 노트 동기화
            validateDataSync();
            
            // 현재 뷰 다시 렌더링
            if (currentView === 'gantt' && typeof renderGantt === 'function') {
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
                if (currentView === 'canvas' && typeof renderCanvas === 'function') {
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