/// <reference path="types.ts" />

/**
 * Canvas 저장소 관리 모듈
 * 
 * PostgreSQL을 사용하여 Canvas 노트 데이터를 영구 저장합니다.
 */

/**
 * Canvas 뷰 상태 인터페이스
 */
interface CanvasViewState {
    zoom: number;
    panX: number;
    panY: number;
    lastModified?: string;
}

/**
 * Canvas 저장소 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 Canvas 저장소 기능 제공
 */
const createCanvasStorage = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    const baseUrl: string = '/api/postgres';
    let initialized: boolean = false;

    // 캐싱 메커니즘
    let cache: {
        notes?: { data: CanvasNote[], timestamp: number };
        connections?: { data: CanvasConnection[], timestamp: number };
        state?: { data: CanvasViewState | null, timestamp: number };
        allData?: { data: any, timestamp: number };
    } = {};
    const cacheTimeout = 5000; // 5초 캐시 유효 기간

    // 디바운스를 위한 속성
    let pendingSaves: {
        notes?: CanvasNote[];
        connections?: CanvasConnection[];
        state?: CanvasViewState;
    } = {};
    let saveDebounceTimer: number | null = null;
    let apiCallCount = 0; // API 호출 횟수 추적

    /* ===== Private 함수들 ===== */

    /**
     * 디바운스된 저장 실행
     */
    const debouncedSave = (): void => {
        // 이전 타이머 취소
        if (saveDebounceTimer !== null) {
            clearTimeout(saveDebounceTimer);
        }

        console.log('[Save] 저장 작업 대기 중... (300ms 디바운스)');

        // 300ms 후 저장 실행
        saveDebounceTimer = window.setTimeout(async () => {
            try {
                await canvasStorageInstance.initDB();

                const { notes, connections, state } = pendingSaves;

                if (!notes || !connections || !state) {
                    console.warn('[Save] 저장할 데이터가 없습니다.');
                    return;
                }

                apiCallCount += 3; // 3개의 API 호출 예정
                console.log(`[API Batch Save #${apiCallCount-2}, #${apiCallCount-1}, #${apiCallCount}] 병렬 저장 시작`);

                // 노트 준비
                const notesPayload = notes.map(note => ({
                    id: note.id,
                    task_id: note.taskId || note.id,
                    title: note.title,
                    content: note.content,
                    color: note.color,
                    bg_color: note.bgColor,
                    x: note.x,
                    y: note.y,
                    width: note.width,
                    height: note.height,
                    z_index: note.zIndex,
                    font_size: note.fontSize || 1,
                    scroll_offset: note.scrollOffset || 0,
                    is_markdown: note.isMarkdown || false,
                    tags: note.tags || [],
                    created_at: note.createdAt || new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }));

                // 연결선 준비
                const connectionsPayload = connections.map(conn => ({
                    source_id: conn.sourceId,
                    target_id: conn.targetId,
                    type: conn.type || 'relation',
                    label: conn.label || null,
                    created_at: conn.createdAt || new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }));

                // 상태 준비
                const statePayload = {
                    id: 'default',
                    zoom: state.zoom,
                    pan_x: state.panX,
                    pan_y: state.panY,
                    last_modified: new Date().toISOString()
                };

                // 병렬로 모든 데이터 저장
                await Promise.all([
                    fetch(`${baseUrl}/notes/batch`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(notesPayload)
                    }),
                    fetch(`${baseUrl}/connections/batch`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(connectionsPayload)
                    }),
                    fetch(`${baseUrl}/canvas-state`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(statePayload)
                    })
                ]);

                console.log('[Save] Canvas 데이터 저장 완료');

                // 저장 완료 후 대기 중인 저장 작업 초기화
                pendingSaves = {};

                // 다른 탭에 변경사항 알림
                if (typeof notifyCanvasUpdate === 'function') {
                    notifyCanvasUpdate();
                }
            } catch (error) {
                console.error('[Save] Canvas 데이터 저장 실패:', error);
                // 저장 실패 시 캐시 무효화
                canvasStorageInstance.invalidateCache();
                throw error;
            }
        }, 300);
    };

    /* ===== Public API (반환할 메서드들) ===== */

    const canvasStorageInstance = {
        /**
         * 데이터베이스 초기화
         */
        initDB: async (): Promise<void> => {
            if (initialized) {
                return;
            }

            try {
                const response = await fetch(`${baseUrl}/initialize`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                console.log('PostgreSQL 테이블 초기화:', result.message);
                initialized = true;
            } catch (error) {
                console.error('데이터베이스 초기화 실패:', error);
                throw error;
            }
        },

        /**
         * 노트 저장
         */
        saveNote: async (note: CanvasNote): Promise<void> => {
            try {
                await canvasStorageInstance.initDB();

                const dbNote = {
                    id: note.id,
                    task_id: note.taskId || note.id,
                    title: note.title,
                    content: note.content,
                    color: note.color,
                    bg_color: note.bgColor,
                    x: note.x,
                    y: note.y,
                    width: note.width,
                    height: note.height,
                    z_index: note.zIndex,
                    font_size: note.fontSize || 1,
                    scroll_offset: note.scrollOffset || 0,
                    is_markdown: note.isMarkdown || false,
                    tags: note.tags || [],
                    created_at: note.createdAt || new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                const response = await fetch(`${baseUrl}/notes`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(dbNote)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('노트 저장 실패:', error);
                throw error;
            }
        },

        /**
         * 노트 삭제
         */
        deleteNote: async (id: string): Promise<void> => {
            try {
                await canvasStorageInstance.initDB();

                const response = await fetch(`${baseUrl}/notes/${id}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('노트 삭제 실패:', error);
                throw error;
            }
        },

        /**
         * 모든 노트 가져오기
         */
        getAllNotes: async (): Promise<CanvasNote[]> => {
            // 캐시 확인
            if (cache.notes && Date.now() - cache.notes.timestamp < cacheTimeout) {
                console.log('[Cache] 노트 데이터 캐시에서 반환');
                return cache.notes.data;
            }

            try {
                await canvasStorageInstance.initDB();

                apiCallCount++;
                console.log(`[API Call #${apiCallCount}] GET /api/postgres/notes`);

                const response = await fetch(`${baseUrl}/notes`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                const notes = data.map((dbNote: any) => ({
                    id: dbNote.id,
                    taskId: dbNote.task_id,
                    title: dbNote.title,
                    content: dbNote.content,
                    color: dbNote.color,
                    bgColor: dbNote.bg_color,
                    x: dbNote.x,
                    y: dbNote.y,
                    width: dbNote.width,
                    height: dbNote.height,
                    zIndex: dbNote.z_index,
                    fontSize: dbNote.font_size,
                    scrollOffset: dbNote.scroll_offset,
                    isMarkdown: dbNote.is_markdown,
                    tags: dbNote.tags || [],
                    createdAt: dbNote.created_at,
                    updatedAt: dbNote.updated_at
                }));

                // 캐시 업데이트
                cache.notes = { data: notes, timestamp: Date.now() };

                return notes;
            } catch (error) {
                console.error('노트 가져오기 실패:', error);
                return [];
            }
        },

        /**
         * 연결선 저장
         */
        saveConnection: async (connection: CanvasConnection): Promise<void> => {
            try {
                await canvasStorageInstance.initDB();

                const dbConnection = {
                    source_id: connection.sourceId,
                    target_id: connection.targetId,
                    type: connection.type || 'relation',
                    label: connection.label || null,
                    created_at: connection.createdAt || new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                const response = await fetch(`${baseUrl}/connections`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(dbConnection)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('연결선 저장 실패:', error);
                throw error;
            }
        },

        /**
         * 연결선 삭제
         */
        deleteConnection: async (sourceId: string, targetId: string): Promise<void> => {
            try {
                await canvasStorageInstance.initDB();

                const response = await fetch(`${baseUrl}/connections/${sourceId}/${targetId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('연결선 삭제 실패:', error);
                throw error;
            }
        },

        /**
         * 모든 연결선 가져오기
         */
        getAllConnections: async (): Promise<CanvasConnection[]> => {
            // 캐시 확인
            if (cache.connections && Date.now() - cache.connections.timestamp < cacheTimeout) {
                console.log('[Cache] 연결선 데이터 캐시에서 반환');
                return cache.connections.data;
            }

            try {
                await canvasStorageInstance.initDB();

                apiCallCount++;
                console.log(`[API Call #${apiCallCount}] GET /api/postgres/connections`);

                const response = await fetch(`${baseUrl}/connections`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                const connections = data.map((dbConn: any) => ({
                    id: dbConn.id,
                    sourceId: dbConn.source_id,
                    targetId: dbConn.target_id,
                    type: dbConn.type,
                    label: dbConn.label,
                    createdAt: dbConn.created_at,
                    updatedAt: dbConn.updated_at
                }));

                // 캐시 업데이트
                cache.connections = { data: connections, timestamp: Date.now() };

                return connections;
            } catch (error) {
                console.error('연결선 가져오기 실패:', error);
                return [];
            }
        },

        /**
         * Canvas 상태 저장
         */
        saveCanvasState: async (state: CanvasViewState): Promise<void> => {
            try {
                await canvasStorageInstance.initDB();

                const dbState = {
                    id: 'default',
                    zoom: state.zoom,
                    pan_x: state.panX,
                    pan_y: state.panY,
                    last_modified: new Date().toISOString()
                };

                const response = await fetch(`${baseUrl}/canvas-state`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(dbState)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('Canvas 상태 저장 실패:', error);
                throw error;
            }
        },

        /**
         * Canvas 상태 로드
         */
        loadCanvasState: async (): Promise<CanvasViewState | null> => {
            // 캐시 확인
            if (cache.state && Date.now() - cache.state.timestamp < cacheTimeout) {
                console.log('[Cache] Canvas 상태 캐시에서 반환');
                return cache.state.data;
            }

            try {
                await canvasStorageInstance.initDB();

                apiCallCount++;
                console.log(`[API Call #${apiCallCount}] GET /api/postgres/canvas-state/default`);

                const response = await fetch(`${baseUrl}/canvas-state/default`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    if (response.status === 404) {
                        // 캐시에도 null 저장
                        cache.state = { data: null, timestamp: Date.now() };
                        return null;
                    }
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                const state = {
                    zoom: data.zoom,
                    panX: data.pan_x,
                    panY: data.pan_y,
                    lastModified: data.last_modified
                };

                // 캐시 업데이트
                cache.state = { data: state, timestamp: Date.now() };

                return state;
            } catch (error) {
                console.error('Canvas 상태 로드 실패:', error);
                return null;
            }
        },

        /**
         * 전체 Canvas 데이터 저장 (디바운스 적용)
         */
        saveAllCanvasData: async (
            notes: CanvasNote[],
            connections: CanvasConnection[],
            state: { zoom: number; panX: number; panY: number }
        ): Promise<void> => {
            // 대기 중인 저장 작업 업데이트
            pendingSaves.notes = notes;
            pendingSaves.connections = connections;
            pendingSaves.state = state;

            // 캐시 즉시 업데이트 (낙관적 업데이트)
            cache.notes = { data: notes, timestamp: Date.now() };
            cache.connections = { data: connections, timestamp: Date.now() };
            cache.state = { data: state, timestamp: Date.now() };

            // 디바운스된 저장 실행
            debouncedSave();
        },

        /**
         * 전체 Canvas 데이터 로드
         */
        loadAllCanvasData: async (): Promise<{
            notes: CanvasNote[];
            connections: CanvasConnection[];
            state: CanvasViewState | null;
        }> => {
            // 전체 데이터 캐시 확인
            if (cache.allData && Date.now() - cache.allData.timestamp < cacheTimeout) {
                console.log('[Cache] 전체 Canvas 데이터 캐시에서 반환');
                return cache.allData.data;
            }

            try {
                await canvasStorageInstance.initDB();

                console.log('[Load] Canvas 데이터 로드 시작');

                // 병렬로 데이터 로드
                const [notes, connections, state] = await Promise.all([
                    canvasStorageInstance.getAllNotes(),
                    canvasStorageInstance.getAllConnections(),
                    canvasStorageInstance.loadCanvasState()
                ]);

                const result = { notes, connections, state };

                console.log('[Load] Canvas 데이터 로드 완료:', {
                    notesCount: notes.length,
                    connectionsCount: connections.length,
                    hasState: !!state,
                    totalApiCalls: apiCallCount
                });

                // 전체 데이터 캐시 업데이트
                cache.allData = { data: result, timestamp: Date.now() };

                return result;
            } catch (error) {
                console.error('[Load] Canvas 데이터 로드 실패:', error);
                // 오류 시 빈 데이터 반환
                return { notes: [], connections: [], state: null };
            }
        },

        /**
         * JSON으로 내보내기
         */
        exportToJSON: async (): Promise<string> => {
            const data = await canvasStorageInstance.loadAllCanvasData();
            return JSON.stringify(data, null, 2);
        },

        /**
         * JSON에서 가져오기
         */
        importFromJSON: async (json: string): Promise<void> => {
            try {
                const data = JSON.parse(json);

                // 데이터 검증
                if (!data.notes || !Array.isArray(data.notes)) {
                    throw new Error('Invalid JSON: notes array missing');
                }

                if (!data.connections || !Array.isArray(data.connections)) {
                    throw new Error('Invalid JSON: connections array missing');
                }

                // 기존 데이터 모두 삭제
                const existingNotes = await canvasStorageInstance.getAllNotes();
                for (const note of existingNotes) {
                    await canvasStorageInstance.deleteNote(note.id);
                }

                const existingConnections = await canvasStorageInstance.getAllConnections();
                for (const conn of existingConnections) {
                    await canvasStorageInstance.deleteConnection(conn.sourceId, conn.targetId);
                }

                // 새 데이터 저장
                await canvasStorageInstance.saveAllCanvasData(
                    data.notes,
                    data.connections,
                    data.state || { zoom: 1, panX: 0, panY: 0 }
                );

                console.log('JSON 가져오기 완료');
            } catch (error) {
                console.error('JSON 가져오기 실패:', error);
                throw error;
            }
        },

        /**
         * 캐시 무효화
         */
        invalidateCache: (): void => {
            console.log('[Cache] 캐시 무효화');
            cache = {};
        },

        /**
         * 캐시 강제 새로고침
         */
        refreshCache: async (): Promise<void> => {
            console.log('[Cache] 캐시 강제 새로고침');
            canvasStorageInstance.invalidateCache();
            await canvasStorageInstance.loadAllCanvasData();
        },

        /**
         * API 호출 통계 초기화
         */
        resetApiCallCount: (): void => {
            console.log(`[Stats] 총 API 호출 횟수: ${apiCallCount}`);
            apiCallCount = 0;
        }
    };

    return canvasStorageInstance;
};

/* ===== 싱글톤 인스턴스 ===== */

const canvasStorage = createCanvasStorage();

/* ===== 전역 스코프에 노출 (디버깅 및 API 접근용) ===== */

if (typeof window !== 'undefined') {
    (window as any).canvasStorage = canvasStorage;
}