/**
 * PostgreSQL API Service
 * Frontend에서 PostgreSQL과 직접 통신하기 위한 서비스
 */

import { API_POSTGRES_BASE } from './constants';
import { fetchEncryptionMeta, initializeEncryption, persistDEKToSession } from './crypto';

/**
 * PostgreSQL API Service 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 DB API 기능 제공
 */
const createPostgresApiService = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    let currentProjectId: string | null = null;

    // Node.js 백엔드 서버 URL (PostgreSQL 프록시 역할)
    const baseUrl = window.location.origin + API_POSTGRES_BASE;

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
         * 파일 업로드 토큰 가져오기 (localStorage 캐시 → 백엔드 fetch)
         */
        fetchFileUploadToken: async (projectId: string): Promise<string | undefined> => {
            const cached = localStorage.getItem(`file_upload_token_${projectId}`);
            if (cached) return cached;

            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/file-upload-token`, {
                    method: 'GET',
                    credentials: 'include',
                });

                if (!response.ok) return undefined;

                const data = await response.json();
                if (data.file_upload_token) {
                    localStorage.setItem(`file_upload_token_${projectId}`, data.file_upload_token);
                    return data.file_upload_token;
                }
                return undefined;
            } catch (error) {
                console.error('파일 업로드 토큰 가져오기 실패:', error);
                return undefined;
            }
        },

        /**
         * 단일 프로젝트 정보 가져오기 (공개/비공개 무관)
         */
        getProjectInfo: async (projectId: string): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}/info`, {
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
                console.error('프로젝트 정보 가져오기 실패:', error);
                throw error;
            }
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
         * 내 프로젝트 목록 가져오기 (세션 기반)
         */
        getMyProjects: async (): Promise<any[]> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/mine`, {
                    method: 'GET',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                if (!response.ok) return [];
                return await response.json();
            } catch (error) {
                console.error('내 프로젝트 목록 가져오기 실패:', error);
                return [];
            }
        },
    
        /**
         * 프로젝트 생성
         */
        createProject: async (name: string, description?: string, password?: string, isPublic: boolean = true, isPremium: boolean = false, requirePasswordForAccess: boolean = false): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        name,
                        description,
                        password,
                        is_public: isPublic,
                        is_premium: isPremium,
                        require_password_for_access: requirePasswordForAccess
                    })
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                if (result.success && result.project) {
                    currentProjectId = result.project.id;
                    localStorage.setItem('currentProjectId', result.project.id);
                    if (result.file_upload_token) {
                        localStorage.setItem(`file_upload_token_${result.project.id}`, result.file_upload_token);
                    }
                    if (result.discard_token) {
                        localStorage.setItem(`quickstart_discard_token_${result.project.id}`, result.discard_token);
                    }
                }
                return result;
            } catch (error) {
                console.error('프로젝트 생성 실패:', error);
                throw error;
            }
        },

        /**
         * 비밀번호 없는 프로젝트에 최초 비밀번호 설정
         */
        setInitialPassword: async (projectId: string, password: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/set-password`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }
            return await response.json();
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
                    body: JSON.stringify(
                        password
                            ? { password }
                            : { token: localStorage.getItem(`project_token_${projectId}`) }
                    )
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    const err: any = new Error(errorData.error || `HTTP error! status: ${response.status}`);
                    err.attemptsRemaining = errorData.attemptsRemaining;
                    err.lockedUntilSeconds = errorData.lockedUntilSeconds;
                    err.requiresPassword = errorData.requiresPassword;
                    throw err;
                }

                const result = await response.json();
                if (result.success) {
                    currentProjectId = projectId;
                    localStorage.setItem('currentProjectId', projectId);
                    if (result.token) {
                        localStorage.setItem(`project_token_${projectId}`, result.token);
                    }
                    if (result.file_upload_token) {
                        localStorage.setItem(`file_upload_token_${projectId}`, result.file_upload_token);
                    }

                    // E2E 암호화 초기화: 인증 성공 후 비밀번호로 DEK 언래핑
                    if (password) {
                        try {
                            const meta = await fetchEncryptionMeta(projectId);
                            if (meta.e2eEnabled) {
                                await initializeEncryption(password, meta);
                                persistDEKToSession(projectId);
                                console.log('[PostgresAPI] E2E 암호화 초기화 완료');
                            }
                        } catch (e) {
                            console.error('[PostgresAPI] E2E 암호화 초기화 실패:', e);
                        }
                    }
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
        updateProject: async (projectId: string, name: string, description?: string, isPublic?: boolean, requirePasswordForAccess?: boolean, password?: string, requirePasswordEveryAccess?: boolean): Promise<any> => {
            try {
                const response = await fetch(`${window.location.origin}/api/projects/${projectId}`, {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        name,
                        description,
                        is_public: isPublic,
                        require_password_for_access: requirePasswordForAccess,
                        require_password_every_access: requirePasswordEveryAccess,
                        password
                    })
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

                const result = await response.json();

                // E2E 활성화된 프로젝트: 새 비밀번호로 DEK 재래핑
                const { isE2EEnabled, isInitialized, rewrapDEKForPasswordChange } = await import('./crypto');
                if (isE2EEnabled() && isInitialized()) {
                    try {
                        const newKeys = await rewrapDEKForPasswordChange(newPassword);
                        await fetch(`${window.location.origin}/api/projects/${projectId}/encryption-keys`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(newKeys),
                        });
                        console.log('[PostgresAPI] E2E 키 재래핑 완료');
                    } catch (e) {
                        console.error('[PostgresAPI] E2E 키 재래핑 실패:', e);
                    }
                }

                return result;
            } catch (error) {
                console.error('비밀번호 변경 실패:', error);
                throw error;
            }
        },

        /**
         * E2E 활성화
         */
        enableE2E: async (projectId: string, password: string): Promise<any> => {
            const { generateE2EKeys } = await import('./crypto');
            const keys = await generateE2EKeys(password);

            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/enable-e2e`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    encryptedDek: keys.encryptedDek,
                    dekIv: keys.dekIv,
                    kekSalt: keys.kekSalt,
                    kekIterations: keys.kekIterations,
                    recoveryEncryptedDek: keys.recoveryEncryptedDek,
                    recoveryDekIv: keys.recoveryDekIv,
                    recoveryKeyHash: keys.recoveryKeyHash,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `E2E 활성화 실패: ${response.status}`);
            }

            return { ...(await response.json()), recoveryKey: keys.recoveryKey };
        },

        /**
         * E2E 비활성화
         */
        disableE2E: async (projectId: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/disable-e2e`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `E2E 비활성화 실패: ${response.status}`);
            }

            // clearKeys는 호출자에서 처리 (saveBulk 완료 후)
            return response.json();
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
        },

        // ===== API Key Management =====

        getApiKeyInfo: async (projectId: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
                method: 'GET',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return response.json();
        },

        generateApiKey: async (projectId: string, password: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        revokeApiKey: async (projectId: string, password: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
                method: 'DELETE',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        updateApiKeyPermission: async (projectId: string, permission: string, password: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key/permission`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ permission, password }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        regenerateApiKey: async (projectId: string, password: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key/regenerate`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        // ===== Members =====

        listMembers: async (projectId: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members`, {
                credentials: 'include',
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return response.json();
        },

        createMember: async (projectId: string, name: string, color: string, role: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, color, role }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        updateMember: async (projectId: string, memberId: number, attrs: { name?: string; color?: string; role?: string }): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(attrs),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        deleteMember: async (projectId: string, memberId: number): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}`, {
                method: 'DELETE',
                credentials: 'include',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        regenerateMemberToken: async (projectId: string, memberId: number): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}/regenerate`, {
                method: 'POST',
                credentials: 'include',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        uploadMemberDEK: async (projectId: string, memberId: number, dekMeta: { memberEncryptedDek: string; memberDekIv: string; memberKekSalt: string }): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}/dek`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dekMeta),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        },

        authMember: async (projectId: string, token: string): Promise<any> => {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/auth/member`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return response.json();
        }
    };
};

/* ===== 싱글톤 인스턴스 ===== */

export const postgresApi = createPostgresApiService();