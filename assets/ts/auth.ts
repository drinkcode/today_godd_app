/**
 * 인증 및 편집 잠금 관리 모듈
 *
 * 이 파일은 프로젝트 비밀번호 인증과 편집 모드 잠금/해제 기능을 제공합니다.
 */

import { state } from './config';
import { loadTasksOrder } from './data';
import { renderGantt } from './render';
import { postgresApi } from './postgresApi';
import { initRealtimeSync } from './syncManager';
import { lsKeyEditUnlocked, getProjectToken } from './constants';
import { isMobile, updateMobileSidebarButtonStates, updateMobileLockIcon, refreshMobileEditor } from './mobileEditor';
import { fetchEncryptionMeta, initializeEncryption, isInitialized as isCryptoInitialized, persistDEK, persistDEKToSession, restoreDEK } from './crypto';
import { canCreateTask } from './permissions';

/* ===== 비밀번호 입력 모달 기능 ===== */

/**
 * 비밀번호 입력 모달을 표시하고 사용자 입력을 받습니다
 * @param title 모달 제목 (선택사항)
 * @param label 입력 필드 라벨 (선택사항)
 * @returns Promise<string | null> 입력된 비밀번호 또는 null (취소 시)
 */
export function showPasswordModal(title?: string, label?: string): Promise<string | null> {
    return new Promise((resolve) => {
        const modal = document.getElementById('passwordInputModal') as HTMLElement;
        const modalTitle = document.getElementById('passwordModalTitle') as HTMLElement;
        const modalLabel = document.getElementById('passwordModalLabel') as HTMLElement;
        const input = document.getElementById('passwordModalInput') as HTMLInputElement;
        const confirmBtn = document.getElementById('passwordModalConfirmBtn') as HTMLButtonElement;
        const cancelBtn = document.getElementById('passwordModalCancelBtn') as HTMLButtonElement;
        const closeBtn = document.getElementById('passwordModalCloseBtn') as HTMLButtonElement;

        // 모달 텍스트 설정
        if (title) modalTitle.textContent = title;
        if (label) modalLabel.textContent = label;

        // 입력 필드 초기화 및 포커스
        input.value = '';
        modal.style.display = 'flex';
        setTimeout(() => input.focus(), 100);

        // 확인 버튼 핸들러
        const handleConfirm = () => {
            const password = input.value.trim();
            if (password) {
                cleanup();
                resolve(password);
            } else {
                alert('비밀번호를 입력해주세요.');
                input.focus();
            }
        };

        // 취소 버튼 핸들러
        const handleCancel = () => {
            cleanup();
            resolve(null);
        };

        // Enter 키 핸들러
        const handleKeyPress = (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirm();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                handleCancel();
            }
        };

        // 이벤트 리스너 등록
        confirmBtn.addEventListener('click', handleConfirm);
        cancelBtn.addEventListener('click', handleCancel);
        closeBtn.addEventListener('click', handleCancel);
        input.addEventListener('keypress', handleKeyPress);

        // 정리 함수
        function cleanup() {
            modal.style.display = 'none';
            input.value = '';
            confirmBtn.removeEventListener('click', handleConfirm);
            cancelBtn.removeEventListener('click', handleCancel);
            closeBtn.removeEventListener('click', handleCancel);
            input.removeEventListener('keypress', handleKeyPress);
        }
    });
}

/* ===== 편집 잠금/해제 기능 ===== */

/**
 * 편집 버튼들의 활성화/비활성화 상태 업데이트
 * @description 잠금 상태에 따라 편집 관련 버튼들을 활성화/비활성화합니다
 */
export function updateEditButtonStates(): void {
    const canCreate = canCreateTask();

    // 추가/삭제 버튼: 권한 없으면 숨기고, 있으면 disabled도 제거
    const addDeleteButtons = [
        document.getElementById('addRootTaskButton'),
        document.getElementById('deleteSelectedButton')
    ];
    addDeleteButtons.forEach(button => {
        if (button) {
            if (!canCreate) {
                button.style.display = 'none';
            } else {
                button.style.display = '';
                button.removeAttribute('disabled');
            }
        }
    });

    // 나머지 편집 전용 버튼: 권한 없으면 숨기기
    const hideButtons = [
        document.getElementById('toggleTaskNameBtn'),
        document.getElementById('setDefaultValuesButton'),
        document.getElementById('baselineToggleButton'),
        document.getElementById('baselineRemoveButton')
    ];
    hideButtons.forEach(button => {
        if (button) {
            button.style.display = !canCreate ? 'none' : '';
        }
    });
}

/**
 * 잠금 버튼 UI 업데이트
 * @description 잠금 상태에 따라 버튼의 아이콘과 텍스트를 변경
 */
export function updateLockButtonUI(): void {
    const lockButton = document.getElementById('editLockToggleButton');
    if (!lockButton) return;

    const lockIcon = lockButton.querySelector('.lock-icon');
    const lockText = lockButton.querySelector('.lock-text');

    if (state.isEditLocked) {
        lockButton.classList.add('locked');
        lockButton.classList.remove('unlocked');
        if (lockIcon) lockIcon.textContent = '🔒';
        if (lockText) lockText.textContent = '편집';
        lockButton.title = '클릭하여 편집 모드 활성화';
    } else {
        lockButton.classList.remove('locked');
        lockButton.classList.add('unlocked');
        if (lockIcon) lockIcon.textContent = '🔓';
        if (lockText) lockText.textContent = '해제됨';
        lockButton.title = '클릭하여 편집 모드 비활성화';
    }
}

/**
 * 편집 잠금
 * @description 편집 모드를 잠금 상태로 변경
 */
export function lockEditing(removeFlag = true): void {
    state.isEditLocked = true;
    document.body.classList.remove('edit-unlocked');
    if (removeFlag) {
        const projectId = postgresApi?.getCurrentProject();
        if (projectId) {
            localStorage.removeItem(lsKeyEditUnlocked(projectId));
            // 토큰 제거 → 새로고침/재시작 시 토큰 기반 자동 인증 방지
            localStorage.removeItem(`project_token_${projectId}`);
            // E2E DEK 제거 → 새로고침 시 비밀번호 재입력 필요
            localStorage.removeItem(`e2e_dek_${projectId}`);
        }
    }
    updateLockButtonUI();
    updateEditButtonStates();
    if (isMobile()) {
        updateMobileLockIcon();
        updateMobileSidebarButtonStates();
        refreshMobileEditor();
    }
}

/**
 * 편집 잠금 해제 (비밀번호 검증 없이)
 * @description 이미 비밀번호로 인증된 경우 바로 잠금 해제
 */
export function unlockEditing(): void {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;
    state.isEditLocked = false;
    document.body.classList.add('edit-unlocked');
    localStorage.setItem(lsKeyEditUnlocked(projectId), 'true');
    updateLockButtonUI();
    updateEditButtonStates();
    if (isMobile()) {
        updateMobileLockIcon();
        updateMobileSidebarButtonStates();
        refreshMobileEditor();
    }
}

/**
 * 잠금 해제 시도
 * @description 비밀번호를 입력받아 프로젝트 인증 후 잠금 해제
 */
async function attemptUnlock(): Promise<void> {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) {
        alert('프로젝트가 선택되지 않았습니다.');
        return;
    }

    const password = await showPasswordModal('편집 잠금 해제', '프로젝트 비밀번호를 입력하세요:');
    if (!password) {
        return; // 취소됨
    }

    try {
        const authResult = await postgresApi.authenticateProject(projectId, password);
        // 비밀번호 인증 성공 = 관리자 → 멤버 상태 제거
        state.currentMember = null;
        // E2E 프로젝트면 DEK를 저장 (프로젝트 설정에 따라 storage 선택)
        const requireEveryAccess = authResult?.project?.require_password_every_access ?? false;
        persistDEK(projectId, requireEveryAccess);
        state.isEditLocked = false;
        document.body.classList.add('edit-unlocked');
        localStorage.setItem(lsKeyEditUnlocked(projectId), 'true');
        updateLockButtonUI();
        updateEditButtonStates();
        if (isMobile()) {
            updateMobileLockIcon();
            updateMobileSidebarButtonStates();
            refreshMobileEditor();
        }

        // 실시간 동기화 재연결 (비밀번호 + 토큰)
        const token = getProjectToken(projectId);
        console.log('[Main] Re-initializing realtime sync with password + token');
        initRealtimeSync(projectId, password, token).catch((error) => {
            console.error('[Main] Failed to re-initialize realtime sync:', error);
        });

        // 멤버 상태 제거 후 readonly 스타일 갱신
        renderGantt();
        alert('편집 모드가 활성화되었습니다.');
    } catch (error: any) {
        alert(`잠금 해제 실패: ${error.message}`);
    }
}

/**
 * 편집 잠금/해제 버튼 초기화
 * @description 잠금/해제 버튼의 이벤트 리스너를 설정하고 초기 상태를 표시합니다
 */
export function initializeEditLockButton(): void {
    const lockButton = document.getElementById('editLockToggleButton');
    if (!lockButton) {
        console.warn('편집 잠금 버튼을 찾을 수 없습니다.');
        return;
    }

    lockButton.addEventListener('click', async () => {
        if (state.isEditLocked) {
            // 잠금 해제 시도
            await attemptUnlock();
        } else {
            // 잠금
            lockEditing();
        }
    });

    // 초기 버튼 상태 업데이트
    updateLockButtonUI();
    updateEditButtonStates();
}

/**
 * 페이지 로드 시 잠금해제 상태 복원 시도
 * @description localStorage 플래그와 백엔드 세션을 확인하여 이전 잠금해제 상태를 복원합니다
 */
export async function tryRestoreUnlockState(): Promise<void> {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;

    const key = lsKeyEditUnlocked(projectId);
    if (localStorage.getItem(key) !== 'true') return;

    try {
        // 비밀번호 없이 세션 유효성 확인
        await postgresApi.authenticateProject(projectId);
        // 세션 유효 → 자동 잠금해제
        state.isEditLocked = false;
        updateLockButtonUI();
        updateEditButtonStates();
        if (isMobile()) {
            updateMobileLockIcon();
            updateMobileSidebarButtonStates();
            refreshMobileEditor();
        }
        console.log('[Auth] 이전 잠금해제 상태 복원됨');

        // E2E 프로젝트: crypto 초기화 (sessionStorage 우선, 실패 시 비밀번호 입력)
        try {
            const meta = await fetchEncryptionMeta(projectId);
            if (meta.e2eEnabled && !isCryptoInitialized()) {
                // 1. localStorage/sessionStorage에서 DEK 복원 시도
                const restored = await restoreDEK(projectId, meta);
                if (restored) {
                    console.log('[Auth] E2E DEK 복원됨');
                    await loadTasksOrder();
                    renderGantt();
                } else {
                    // 2. 복원 실패 시에만 비밀번호 모달 표시
                    console.log('[Auth] E2E 프로젝트 - crypto 초기화 필요');
                    const password = await showPasswordModal(
                        '데이터 복호화',
                        '완전 암호화(E2E) 프로젝트입니다. 비밀번호를 입력하세요:'
                    );
                    if (password) {
                        const result = await postgresApi.authenticateProject(projectId, password);
                        const reqEvery = result?.project?.require_password_every_access ?? false;
                        persistDEK(projectId, reqEvery);
                        await loadTasksOrder();
                        renderGantt();
                    }
                }
            }
        } catch (e) {
            console.warn('[Auth] E2E meta 확인 실패:', e);
        }

        // 세션 유효 확인 후 토큰이 갱신되었으므로 WebSocket 재연결
        const token = getProjectToken(projectId);
        initRealtimeSync(projectId, undefined, token).catch((err) => {
            console.warn('[Auth] 실시간 동기화 재연결 실패:', err);
        });
    } catch {
        // 세션 만료 → 플래그 제거, 잠금 유지
        localStorage.removeItem(key);
        console.log('[Auth] 세션 만료로 잠금해제 복원 실패');
    }
}
