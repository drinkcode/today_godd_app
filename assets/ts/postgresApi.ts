/**
 * PostgreSQL API Service
 * Frontend에서 PostgreSQL과 직접 통신하기 위한 서비스
 */

interface PostgresConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
}

/**
 * PostgreSQL API Service 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 DB API 기능 제공
 */
const createPostgresApiService = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    let currentProjectId: string | null = null;

    // PostgreSQL 접속 정보
    const config: PostgresConfig = {
        host: '192.168.0.4',
        port: 30432,
        database: 'gantt',
        user: 'drinkcode',
        password: 'Q!t7mXp^Lw29#Ks@@@'
    };

    // Node.js 백엔드 서버 URL (PostgreSQL 프록시 역할)
    const baseUrl = window.location.origin + '/api/postgres';

    /* ===== Private 함수들 ===== */

    /**
     * DB 노트를 Canvas 노트로 변환
     */
    const convertFromDbNote = (dbNote: any): CanvasNote => {
        return {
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
        };
    };

    /**
     * Canvas 노트를 DB 노트로 변환
     */
    const convertToDbNote = (note: CanvasNote): any => {
        return {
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
    };

    /**
     * DB Element를 Canvas Element로 변환
     */
    const convertFromDbElement = (dbElement: any): CanvasElement => {
        return {
            id: dbElement.id,
            type: dbElement.type,
            x: dbElement.x,
            y: dbElement.y,
            width: dbElement.width,
            height: dbElement.height,
            radius: dbElement.radius,
            text: dbElement.text,
            fontSize: dbElement.font_size,
            fontWeight: dbElement.font_weight,
            fontStyle: dbElement.font_style,
            textDecoration: dbElement.text_decoration,
            fill: dbElement.fill,
            stroke: dbElement.stroke,
            strokeWidth: dbElement.stroke_width,
            zIndex: dbElement.z_index,
            createdAt: dbElement.created_at,
            updatedAt: dbElement.updated_at
        };
    };

    /**
     * Canvas Element를 DB Element로 변환
     */
    const convertToDbElement = (element: CanvasElement): any => {
        return {
            id: element.id,
            type: element.type,
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
            radius: element.radius,
            text: element.text,
            font_size: element.fontSize || 14,
            font_weight: element.fontWeight || 'normal',
            font_style: element.fontStyle || 'normal',
            text_decoration: element.textDecoration || 'none',
            fill: element.fill || '#000000',
            stroke: element.stroke,
            stroke_width: element.strokeWidth || 2,
            z_index: element.zIndex || 0,
            created_at: element.createdAt || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    };

    /**
     * DB 연결선을 Canvas 연결선으로 변환
     */
    const convertFromDbConnection = (dbConn: any): CanvasConnection => {
        return {
            id: dbConn.id,
            sourceId: dbConn.source_id,
            targetId: dbConn.target_id,
            type: dbConn.type,
            label: dbConn.label,
            createdAt: dbConn.created_at,
            updatedAt: dbConn.updated_at
        };
    };

    /**
     * Canvas 연결선을 DB 연결선으로 변환
     */
    const convertToDbConnection = (conn: CanvasConnection): any => {
        return {
            source_id: conn.sourceId,
            target_id: conn.targetId,
            type: conn.type || 'relation',
            label: conn.label || null,
            created_at: conn.createdAt || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    };

    /* ===== 초기화 ===== */

    // localStorage에서 마지막 사용한 프로젝트 ID 불러오기
    const savedProjectId = localStorage.getItem('currentProjectId');
    if (savedProjectId) {
        currentProjectId = savedProjectId;
    }

    /* ===== Public API (반환할 메서드들) ===== */

    return {
        /**
         * 현재 프로젝트 ID 설정
         */
        setCurrentProject: (projectId: string): void => {
            currentProjectId = projectId;
            localStorage.setItem('currentProjectId', projectId);
        },

        /**
         * 현재 프로젝트 ID 가져오기
         */
        getCurrentProject: (): string | null => {
            return currentProjectId;
        },

        /**
         * 프로젝트 목록 가져오기
         */
        getProjects: async (): Promise<any[]> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects`, {
                    method: 'GET',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                console.error('프로젝트 목록 가져오기 실패:', error);
                throw error;
            }
        },
    
        /**
         * 프로젝트 생성
         */
        createProject: async (name: string, description?: string, password?: string, isPrivate: boolean = false): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ name, description, password, isPrivate })
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                if (result.success && result.project) {
                    currentProjectId = result.project.id;
                    localStorage.setItem('currentProjectId', result.project.id);
                }
                return result;
            } catch (error) {
                console.error('프로젝트 생성 실패:', error);
                throw error;
            }
        },

        /**
         * 프로젝트 인증
         */
        authenticateProject: async (projectId: string, password?: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/auth`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ password })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || `HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                if (result.success) {
                    currentProjectId = projectId;
                    localStorage.setItem('currentProjectId', projectId);
                }
                return result;
            } catch (error) {
                console.error('프로젝트 인증 실패:', error);
                throw error;
            }
        },

        /**
         * Canvas Notes 테이블에서 모든 노트 가져오기
         */
        getAllNotes: async (): Promise<CanvasNote[]> => {
            if (!currentProjectId) {
                console.warn('프로젝트가 선택되지 않았습니다.');
                return [];
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/notes`, {
                    credentials: 'include',
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                return data.map(convertFromDbNote);
            } catch (error) {
                console.error('노트 가져오기 실패:', error);
                throw error;
            }
        },

        /**
         * 노트 저장 또는 업데이트
         */
        saveNote: async (note: CanvasNote): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const dbNote = convertToDbNote(note);
                const response = await fetch(`${baseUrl}/${currentProjectId}/notes`, {
                    credentials: 'include',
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
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/notes/${id}`, {
                    credentials: 'include',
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
         * 모든 연결선 가져오기
         */
        getAllConnections: async (): Promise<CanvasConnection[]> => {
            if (!currentProjectId) {
                console.warn('프로젝트가 선택되지 않았습니다.');
                return [];
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/connections`, {
                    credentials: 'include',
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                return data.map(convertFromDbConnection);
            } catch (error) {
                console.error('연결선 가져오기 실패:', error);
                throw error;
            }
        },

        /**
         * 연결선 저장
         */
        saveConnection: async (connection: CanvasConnection): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const dbConnection = convertToDbConnection(connection);
                const response = await fetch(`${baseUrl}/${currentProjectId}/connections`, {
                    credentials: 'include',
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
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/connections/${sourceId}/${targetId}`, {
                    credentials: 'include',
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
         * Canvas 상태 저장
         */
        saveCanvasState: async (state: any): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-state`, {
                    credentials: 'include',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        id: 'default',
                        zoom: state.zoom,
                        pan_x: state.panX,
                        pan_y: state.panY,
                        last_modified: new Date().toISOString()
                    })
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
        loadCanvasState: async (): Promise<any> => {
            if (!currentProjectId) {
                console.warn('프로젝트가 선택되지 않았습니다.');
                return null;
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-state/default`, {
                    credentials: 'include',
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    if (response.status === 404) {
                        return null;
                    }
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                return {
                    zoom: data.zoom,
                    panX: data.pan_x,
                    panY: data.pan_y,
                    lastModified: data.last_modified
                };
            } catch (error) {
                console.error('Canvas 상태 로드 실패:', error);
                return null;
            }
        },

        /**
         * 데이터베이스 초기화 (테이블 생성)
         */
        initializeDatabase: async (): Promise<void> => {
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

                console.log('PostgreSQL 테이블 초기화 완료');
            } catch (error) {
                console.error('데이터베이스 초기화 실패:', error);
                throw error;
            }
        },

        /**
         * 모든 Canvas 요소 가져오기
         */
        getAllCanvasElements: async (): Promise<CanvasElement[]> => {
            if (!currentProjectId) {
                console.warn('프로젝트가 선택되지 않았습니다.');
                return [];
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements`, {
                    credentials: 'include',
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                return data.map((element: any) => convertFromDbElement(element));
            } catch (error) {
                console.error('Canvas 요소 로드 실패:', error);
                return [];
            }
        },

        /**
         * Canvas 요소 저장
         */
        saveCanvasElement: async (element: CanvasElement): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const dbElement = convertToDbElement(element);
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements`, {
                    credentials: 'include',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(dbElement)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('Canvas 요소 저장 실패:', error);
                throw error;
            }
        },

        /**
         * Canvas 요소 업데이트
         */
        updateCanvasElement: async (element: CanvasElement): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const dbElement = convertToDbElement(element);
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements/${element.id}`, {
                    credentials: 'include',
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(dbElement)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('Canvas 요소 업데이트 실패:', error);
                throw error;
            }
        },

        /**
         * Canvas 요소 삭제
         */
        deleteCanvasElement: async (elementId: string): Promise<void> => {
            if (!currentProjectId) {
                throw new Error('프로젝트가 선택되지 않았습니다.');
            }

            try {
                const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements/${elementId}`, {
                    credentials: 'include',
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            } catch (error) {
                console.error('Canvas 요소 삭제 실패:', error);
                throw error;
            }
        }
    };
};

/* ===== 싱글톤 인스턴스 ===== */

const postgresApi = createPostgresApiService();

/* ===== 전역 스코프에 노출 ===== */

if (typeof window !== 'undefined') {
    (window as any).postgresApi = postgresApi;
}