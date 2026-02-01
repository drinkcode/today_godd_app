/// <reference path="types.ts" />
/// <reference path="projectManager.ts" />
/// <reference path="syncManager.ts" />

/**
 * 메인 진입점 모듈
 * 
 * 이 파일은 간트 차트 애플리케이션의 진입점입니다.
 * 애플리케이션 초기화와 개발 도구를 제공합니다.
 */

/* ===== 애플리케이션 초기화 함수 ===== */

/**
 * 애플리케이션 초기화
 * @description 앱 시작 시 필요한 모든 초기화 작업 수행
 */
async function initializeApp(): Promise<void> {
    // 작업 기본 속성 설정
    if (typeof setDefaultTaskProperties === 'function') {
        setDefaultTaskProperties();
    }

    let password = '';

    // 저장된 작업 데이터 로드
    try {
        await loadTasksOrder();
    } catch (error) {
        console.error("Initial load error:", error);
        if ((error as Error).message.includes('401') || (error as Error).message.includes('Unauthorized')) {
            console.log('[Main] Authentication required for initial load');
            // 비밀번호 모달 표시
            password = await showPasswordModal('프로젝트 잠금 해제', '이 프로젝트는 비밀번호로 보호되어 있습니다.');

            if (password) {
                try {
                    const projectId = (window as any).postgresApi?.getCurrentProject();
                    if (projectId) {
                        await (window as any).postgresApi.authenticateProject(projectId, password);
                        // 인증 성공 후 다시 로드 시도
                        await loadTasksOrder();
                    }
                } catch (authError) {
                    alert(`인증 실패: ${(authError as Error).message}`);
                }
            }
        }
    }

    // 저장된 작업 목록 너비 복원
    const savedTaskListWidth: string | null = localStorage.getItem('ganttTaskListWidth');
    if (savedTaskListWidth) {
        (taskListPanel as HTMLElement).style.width = savedTaskListWidth;
    }

    // 현재 프로젝트 ID 가져오기 및 실시간 동기화 초기화
    const projectId = (window as any).postgresApi?.getCurrentProject();
    if (projectId && typeof initRealtimeSync === 'function') {
        console.log('[Main] Initializing realtime sync for project:', projectId);

        try {
            // 비밀번호가 있으면 함께 전달
            console.log('[Main] Calling initRealtimeSync with password:', password ? '***' : '(empty)');
            await initRealtimeSync(projectId, password);
        } catch (error) {
            // 실시간 동기화 실패 시 에러 로그만 출력 (프로젝트 잠금 해제 시 입력한 비밀번호 사용)
            console.error('[Main] Failed to initialize realtime sync:', error);
        }
    }

    // PWA Service Worker 등록
    // registerServiceWorker();

    // 개발용 대량 데이터 버튼 (필요시 주석 해제)
    // addMassiveDummyDataButton();

    // 편집 잠금/해제 버튼 초기화
    initializeEditLockButton();

    // 키보드 단축키 도움말 초기화
    initializeKeyboardShortcuts();

    // 비밀번호 모달 함수를 전역으로 노출
    (window as any).showPasswordModal = showPasswordModal;
    (window as any).lockEditing = lockEditing;

    // 세션 유지 기능 시작
    if (typeof (window as any).startSessionKeepAlive === 'function') {
        (window as any).startSessionKeepAlive();
    }

    // 간트 차트 렌더링
    renderGantt();
}

/* ===== 편집 잠금/해제 기능 ===== */

/**
 * 편집 버튼들의 활성화/비활성화 상태 업데이트
 * @description 잠금 상태에 따라 편집 관련 버튼들을 활성화/비활성화합니다
 */
function updateEditButtonStates(): void {
    const editButtons = [
        document.getElementById('addRootTaskButton'),
        document.getElementById('addRootGroupButton'),
        document.getElementById('deleteSelectedButton')
    ];

    editButtons.forEach(button => {
        if (button) {
            if (isEditLocked) {
                button.setAttribute('disabled', 'disabled');
                button.style.opacity = '0.5';
                button.style.cursor = 'not-allowed';
            } else {
                button.removeAttribute('disabled');
                button.style.opacity = '1';
                button.style.cursor = 'pointer';
            }
        }
    });
}

/**
 * 편집 잠금/해제 버튼 초기화
 * @description 잠금/해제 버튼의 이벤트 리스너를 설정하고 초기 상태를 표시합니다
 */
function initializeEditLockButton(): void {
    const lockButton = document.getElementById('editLockToggleButton');
    if (!lockButton) {
        console.warn('편집 잠금 버튼을 찾을 수 없습니다.');
        return;
    }

    lockButton.addEventListener('click', async () => {
        if (isEditLocked) {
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
 * 잠금 해제 시도
 * @description 비밀번호를 입력받아 프로젝트 인증 후 잠금 해제
 */
async function attemptUnlock(): Promise<void> {
    const projectId = (window as any).postgresApi?.getCurrentProject();
    if (!projectId) {
        alert('프로젝트가 선택되지 않았습니다.');
        return;
    }

    const password = await showPasswordModal('편집 잠금 해제', '프로젝트 비밀번호를 입력하세요:');
    if (!password) {
        return; // 취소됨
    }

    try {
        await (window as any).postgresApi.authenticateProject(projectId, password);
        // 인증 성공
        isEditLocked = false;
        updateLockButtonUI();
        updateEditButtonStates();

        // 실시간 동기화 재연결 (비밀번호 포함)
        if (typeof initRealtimeSync === 'function') {
            console.log('[Main] Re-initializing realtime sync with password');
            initRealtimeSync(projectId, password).catch((error) => {
                console.error('[Main] Failed to re-initialize realtime sync:', error);
            });
        }

        alert('편집 모드가 활성화되었습니다.');
    } catch (error: any) {
        alert(`잠금 해제 실패: ${error.message}`);
    }
}

/**
 * 편집 잠금
 * @description 편집 모드를 잠금 상태로 변경
 */
function lockEditing(): void {
    isEditLocked = true;
    updateLockButtonUI();
    updateEditButtonStates();
}

/**
 * 잠금 버튼 UI 업데이트
 * @description 잠금 상태에 따라 버튼의 아이콘과 텍스트를 변경
 */
function updateLockButtonUI(): void {
    const lockButton = document.getElementById('editLockToggleButton');
    if (!lockButton) return;

    const lockIcon = lockButton.querySelector('.lock-icon');
    const lockText = lockButton.querySelector('.lock-text');

    if (isEditLocked) {
        lockButton.classList.add('locked');
        lockButton.classList.remove('unlocked');
        if (lockIcon) lockIcon.textContent = '🔒';
        if (lockText) lockText.textContent = '잠금';
        lockButton.title = '클릭하여 편집 모드 활성화';
    } else {
        lockButton.classList.remove('locked');
        lockButton.classList.add('unlocked');
        if (lockIcon) lockIcon.textContent = '🔓';
        if (lockText) lockText.textContent = '해제됨';
        lockButton.title = '클릭하여 편집 모드 비활성화';
    }
}

/* ===== 비밀번호 입력 모달 기능 ===== */

/**
 * 비밀번호 입력 모달을 표시하고 사용자 입력을 받습니다
 * @param title 모달 제목 (선택사항)
 * @param label 입력 필드 라벨 (선택사항)
 * @returns Promise<string | null> 입력된 비밀번호 또는 null (취소 시)
 */
function showPasswordModal(title?: string, label?: string): Promise<string | null> {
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

/* ===== 키보드 단축키 도움말 기능 ===== */

/**
 * 키보드 단축키 도움말 초기화
 * @description 키보드 아이콘 버튼과 슬라이드 패널의 동작을 설정합니다
 */
function initializeKeyboardShortcuts(): void {
    const shortcutsBtn = document.getElementById('keyboardShortcutsBtn');
    const shortcutsPanel = document.getElementById('keyboardShortcutsPanel');
    const closeBtn = document.getElementById('shortcutsCloseBtn');

    if (!shortcutsBtn || !shortcutsPanel || !closeBtn) {
        console.warn('키보드 단축키 도움말 요소를 찾을 수 없습니다.');
        return;
    }

    // 키보드 아이콘 버튼 클릭 - 패널 열기
    shortcutsBtn.addEventListener('click', () => {
        shortcutsPanel.classList.add('active');
    });

    // 닫기 버튼 클릭 - 패널 닫기
    closeBtn.addEventListener('click', () => {
        shortcutsPanel.classList.remove('active');
    });

    // 외부 클릭 시 패널 닫기
    document.addEventListener('click', (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        // 패널이 열려있고, 클릭한 곳이 패널 외부이며, 버튼도 아닌 경우
        if (shortcutsPanel.classList.contains('active') &&
            !shortcutsPanel.contains(target) &&
            !shortcutsBtn.contains(target)) {
            shortcutsPanel.classList.remove('active');
        }
    });

    // ESC 키로 패널 닫기
    document.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape' && shortcutsPanel.classList.contains('active')) {
            shortcutsPanel.classList.remove('active');
        }
    });
}

/* ===== PWA Service Worker 함수 ===== */

/**
 * Service Worker 등록
 * @description PWA 기능을 위한 Service Worker 등록
 */
function registerServiceWorker(): void {
    // Service Worker 지원 여부 확인
    if (!('serviceWorker' in navigator)) {
        console.log('[PWA] Service Worker is not supported in this browser');
        return;
    }

    // 프로덕션 환경에서만 Service Worker 등록
    // 개발 환경에서는 Phoenix LiveReload와 충돌할 수 있음
    const isProduction = window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1';

    if (!isProduction) {
        console.log('[PWA] Service Worker registration skipped in development mode');
        return;
    }

    // 페이지 로드 완료 후 Service Worker 등록
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js')
            .then((registration) => {
                console.log('[PWA] Service Worker registered successfully:', registration.scope);

                // 업데이트 확인
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (!newWorker) return;

                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // 새 버전이 설치됨 - 사용자에게 알림
                            console.log('[PWA] New version available! Please refresh the page.');

                            // 선택적: 사용자에게 리로드 프롬프트 표시
                            if (confirm('새로운 버전이 있습니다. 페이지를 새로고침하시겠습니까?')) {
                                window.location.reload();
                            }
                        }
                    });
                });

                // 주기적으로 업데이트 확인 (1시간마다)
                setInterval(() => {
                    registration.update();
                }, 60 * 60 * 1000);
            })
            .catch((error) => {
                console.error('[PWA] Service Worker registration failed:', error);
            });

        // Service Worker 메시지 수신
        navigator.serviceWorker.addEventListener('message', (event) => {
            console.log('[PWA] Message from Service Worker:', event.data);
        });

        // Service Worker 컨트롤러 변경 감지
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            console.log('[PWA] Service Worker controller changed');
        });
    });
}

/* ===== 개발 도구 함수 ===== */

/**
 * 대량 더미 데이터 생성 버튼 추가
 * @description 성능 테스트를 위한 대량 데이터 생성 및 삭제 버튼 추가
 * @dev 개발 및 테스트 목적으로만 사용
 */
function addMassiveDummyDataButton(): void {
    const controlsPanel: HTMLElement | null = document.querySelector('.controls-panel');
    if (!controlsPanel) return;

    // 10,000개 작업 추가 버튼
    const massiveDataBtn: HTMLButtonElement = document.createElement('button');
    massiveDataBtn.id = 'addMassiveDataButton';
    massiveDataBtn.textContent = 'Add 10k Tasks';
    massiveDataBtn.style.marginLeft = '10px';
    massiveDataBtn.style.backgroundColor = '#ff9800';
    massiveDataBtn.style.color = 'white';

    massiveDataBtn.addEventListener('click', async function () {
        const startTime: number = performance.now();
        if (confirm('정말로 10,000개의 더미 작업을 추가하시겠습니까? 브라우저 성능에 영향을 줄 수 있습니다.')) {
            const count: number = await generateMassiveDummyTasks(10000);
            const endTime: number = performance.now();
            alert(`${count}개의 더미 작업이 생성되었습니다.\n생성 및 렌더링 시간: ${((endTime - startTime) / 1000).toFixed(2)}초`);
        }
    });

    // 모든 작업 삭제 버튼
    const clearDataBtn: HTMLButtonElement = document.createElement('button');
    clearDataBtn.id = 'clearMassiveDataButton';
    clearDataBtn.textContent = 'Clear All Tasks';
    clearDataBtn.style.marginLeft = '5px';
    clearDataBtn.style.backgroundColor = '#f44336';
    clearDataBtn.style.color = 'white';

    clearDataBtn.addEventListener('click', async function () {
        if (confirm('정말로 모든 작업 데이터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            // 기본 샘플 데이터로 초기화
            tasks = [
                { id: 'group1', name: '대규모 프로젝트 A', isGroup: true, parentId: null, color: '#e0e0e0', isCollapsed: false },
                { id: 'task1', name: '작업 1', parentId: 'group1', start: '2025-03-05', end: '2025-03-10', color: '#79bbff', isGroup: false }
            ];
            await saveTasksOrder();
            renderGantt();
            alert('모든 작업이 삭제되었습니다.');
        }
    });

    // 버튼들을 컨트롤 패널에 추가
    controlsPanel.appendChild(massiveDataBtn);
    controlsPanel.appendChild(clearDataBtn);
}

/* ===== 애플리케이션 시작 ===== */

/**
 * DOM 로드 완료 시 애플리케이션 초기화
 */
document.addEventListener('DOMContentLoaded', initializeApp);