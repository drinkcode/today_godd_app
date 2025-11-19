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
         * 프로젝트 정보 업데이트
         */
        updateProject: async (projectId: string, name: string, description?: string, isPublic?: boolean): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}`, {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ name, description, is_public: isPublic })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || `HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                console.error('프로젝트 정보 업데이트 실패:', error);
                throw error;
            }
        },

        /**
         * 프로젝트 비밀번호 변경
         */
        updateProjectPassword: async (projectId: string, currentPassword: string, newPassword: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/password`, {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || `HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                console.error('비밀번호 변경 실패:', error);
                throw error;
            }
        },

        /**
         * 프로젝트 비밀번호 추가
         */
        addProjectPassword: async (projectId: string, newPassword: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/password`, {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ new_password: newPassword })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || `HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                console.error('비밀번호 추가 실패:', error);
                throw error;
            }
        },

        /**
         * 프로젝트 비밀번호 제거
         */
        removeProjectPassword: async (projectId: string, currentPassword: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/password`, {
                    method: 'DELETE',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ current_password: currentPassword })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || `HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                console.error('비밀번호 제거 실패:', error);
                throw error;
            }
        },

        /**
         * 프로젝트 삭제
         */
        deleteProject: async (projectId: string, password: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}`, {
                    method: 'DELETE',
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

                return await response.json();
            } catch (error) {
                console.error('프로젝트 삭제 실패:', error);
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