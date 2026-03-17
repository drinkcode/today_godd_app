import { state, setDayWidth } from './config';
import { loadTasksOrder, saveTasksOrder, setDefaultTaskProperties, startSessionKeepAlive, getDefaultValues } from './data';
import { generateMassiveDummyTasks } from './validation';
import { renderGantt, taskListPanel } from './render';
import { initRealtimeSync } from './syncManager';
import { postgresApi } from './postgresApi';
import { showPasswordModal, lockEditing, initializeEditLockButton } from './auth';
import { LS_KEY_TASK_LIST_WIDTH, LS_KEY_PRIORITY_SORT_MODE, getProjectToken } from './constants';
import type { PrioritySortMode } from './types';
import { initTagSidebar, loadTagSidebarState } from './tagSidebar';
import { isMobile, initMobileEditor } from './mobileEditor';
import { initDateRangePopover } from './dateRangePopover';
import { initBatchActionToolbar } from './batchActions';
import { initFilterBar } from './filterBar';
import { addTask } from './tasks';

// Side-effect imports: 이벤트 바인딩, G 네임스페이스, 프로젝트 매니저 초기화
import './registry';
import './eventHandlers';
import { projectManager } from './projectManager';

/**
 * 메인 진입점 모듈
 *
 * 이 파일은 간트 차트 애플리케이션의 진입점입니다.
 * 애플리케이션 초기화와 개발 도구를 제공합니다.
 */

/* ===== PWA beforeinstallprompt 즉시 캡처 ===== */
let deferredPrompt: any = null;

window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e;
});

window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    document.getElementById('pwaInstallBanner')?.classList.remove('show');
});

/* ===== 애플리케이션 초기화 함수 ===== */

/**
 * 애플리케이션 초기화
 * @description 앱 시작 시 필요한 모든 초기화 작업 수행
 */
async function initializeApp(): Promise<void> {
    // 1. 작업 기본 속성 설정
    setDefaultTaskProperties();

    // 2. ★ 모바일 이벤트 핸들러를 가장 먼저 설정 (데이터 로딩 전에도 버튼 동작)
    if (isMobile()) {
        initMobileEditor();
    }

    // 3. projectManager 초기화 완료 대기 (URL에서 프로젝트 인증 + 데이터 로드)
    const initPromise = projectManager.getInitPromise?.();
    if (initPromise) {
        try {
            await initPromise;
        } catch (error) {
            console.error('[Main] Project init failed:', error);
        }
    }

    // 4. 데이터 로드 (projectManager가 이미 로드하지 않은 경우만)
    let password = '';
    if (state.tasks.length === 0) {
        try {
            await loadTasksOrder();
        } catch (error) {
            console.error("Initial load error:", error);
            if ((error as Error).message.includes('401') || (error as Error).message.includes('Unauthorized')) {
                console.log('[Main] Authentication required for initial load');
                password = await showPasswordModal('프로젝트 잠금 해제', '이 프로젝트는 비밀번호로 보호되어 있습니다.');

                if (password) {
                    try {
                        const projectId = postgresApi?.getCurrentProject();
                        if (projectId) {
                            await postgresApi.authenticateProject(projectId, password);
                            await loadTasksOrder();
                        }
                    } catch (authError) {
                        alert(`인증 실패: ${(authError as Error).message}`);
                    }
                }
            }
        }
    }

    // 5. 저장된 작업 목록 너비 복원
    const savedTaskListWidth: string | null = localStorage.getItem(LS_KEY_TASK_LIST_WIDTH);
    if (savedTaskListWidth) {
        (taskListPanel as HTMLElement).style.width = savedTaskListWidth;
    }

    // 6. 실시간 동기화 초기화
    const projectId = postgresApi?.getCurrentProject();
    if (projectId) {
        console.log('[Main] Initializing realtime sync for project:', projectId);

        try {
            const token = getProjectToken(projectId);
            console.log('[Main] Calling initRealtimeSync with password:', password ? '***' : '(empty)', 'token:', token ? '***' : '(none)');
            await initRealtimeSync(projectId, password || undefined, token);
        } catch (error) {
            console.error('[Main] Failed to initialize realtime sync:', error);
        }
    }

    // 7. 편집 잠금/해제 버튼 초기화
    initializeEditLockButton();

    // 8. 키보드 단축키 도움말 초기화
    initializeKeyboardShortcuts();

    // 9. 세션 유지 기능 시작
    startSessionKeepAlive();

    // 10. 저장된 날짜 칸 너비 적용
    const defaultValues = getDefaultValues();
    if (defaultValues.dayWidth) {
        setDayWidth(defaultValues.dayWidth);
    }

    // 11. 날짜 범위 칩/팝오버 초기화
    initDateRangePopover();

    // 12. 간트 차트 렌더링 (모바일: refreshMobileEditor() 자동 호출)
    renderGantt();

    // 12-1. 빈 프로젝트 온보딩 가이드
    if (state.tasks.length === 0 && postgresApi.getCurrentProject()) {
        if (projectManager.isQuickStartProject()) {
            // 퀵스타트 프로젝트: 에디터 뷰로 전환 → 런치패드 표시
            state.viewMode = 'editor';
            localStorage.setItem('gantt_viewMode', 'editor');
            const btn = document.getElementById('toggleViewModeBtn') as HTMLButtonElement;
            if (btn) btn.textContent = '✏️ 에디터';
            renderGantt();
        } else {
            showOnboardingOverlay();
        }
    }

    // 11-2. 퀵스타트 프로젝트 재방문 시 설정 모달 표시
    if (state.tasks.length > 0 && projectManager.isQuickStartProject()) {
        projectManager.showProjectSetupModal();
    }

    // 13. 태그 사이드바 초기화
    loadTagSidebarState();
    initTagSidebar();

    // 14. 우선순위 정렬 모드 복원
    const savedPriorityMode = localStorage.getItem(LS_KEY_PRIORITY_SORT_MODE);
    if (savedPriorityMode === 'priority' || savedPriorityMode === 'default') {
        state.prioritySortMode = savedPriorityMode as PrioritySortMode;
    }
    const priorityBtn = document.getElementById('togglePrioritySortBtn');
    if (priorityBtn) {
        priorityBtn.textContent = state.prioritySortMode === 'priority' ? '⚡ 우선순위 ✓' : '⚡ 우선순위';
    }

    // 15. 검색/필터 Bar 초기화
    initFilterBar();

    // 16. 일괄 작업 Toolbar 초기화
    initBatchActionToolbar();

    // 17. PWA 서비스워커 등록 + 설치 프롬프트
    registerServiceWorker();
    initPWAInstallPrompt();
}

/* ===== 온보딩 가이드 ===== */

function showOnboardingOverlay(): void {
    const container = document.getElementById('taskListScrollable');
    if (!container) return;

    const overlay = document.createElement('div');
    overlay.id = 'onboarding-overlay';
    overlay.innerHTML = `
        <div class="onboarding-content">
            <div class="onboarding-icon">🎉</div>
            <h3>프로젝트가 생성되었어요!</h3>
            <p>첫 작업을 추가해서 시작해보세요</p>
            <button class="btn btn-primary" id="onboarding-add-task">
                ➕ 첫 작업 추가하기
            </button>
            <button class="btn btn-secondary" id="onboarding-add-sample">
                📋 샘플 작업으로 시작하기
            </button>
        </div>
    `;
    container.appendChild(overlay);

    document.getElementById('onboarding-add-task')?.addEventListener('click', async () => {
        overlay.remove();
        await addTask(null, 'task');
    });

    document.getElementById('onboarding-add-sample')?.addEventListener('click', async () => {
        overlay.remove();
        await addSampleTasks();
    });
}

async function addSampleTasks(): Promise<void> {
    const groupId = await addTask(null, 'group', '시작 가이드');
    if (groupId) {
        await addTask(groupId, 'task', '작업을 드래그하여 일정 변경하기');
        await addTask(groupId, 'task', '작업을 클릭하여 상세 내용 편집하기');
    }
    await addTask(null, 'task', '나의 첫 작업');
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
    if (!('serviceWorker' in navigator)) {
        console.log('[PWA] Service Worker is not supported in this browser');
        return;
    }

    const isProduction = window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1';

    if (!isProduction) {
        console.log('[PWA] Service Worker registration skipped in development mode');
        return;
    }

    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js')
            .then((registration) => {
                console.log('[PWA] Service Worker registered successfully:', registration.scope);

                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (!newWorker) return;

                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            console.log('[PWA] New version available! Please refresh the page.');
                            if (confirm('새로운 버전이 있습니다. 페이지를 새로고침하시겠습니까?')) {
                                window.location.reload();
                            }
                        }
                    });
                });

                setInterval(() => {
                    registration.update();
                }, 60 * 60 * 1000);
            })
            .catch((error) => {
                console.error('[PWA] Service Worker registration failed:', error);
            });

        navigator.serviceWorker.addEventListener('message', (event) => {
            console.log('[PWA] Message from Service Worker:', event.data);
        });

        navigator.serviceWorker.addEventListener('controllerchange', () => {
            console.log('[PWA] Service Worker controller changed');
        });
    });
}

/* ===== PWA 설치 배너 UI ===== */

function initPWAInstallPrompt(): void {
    if (!isMobile()) return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if ((navigator as any).standalone) return;

    const dismissed = localStorage.getItem('pwa-banner-dismissed');
    if (dismissed && Date.now() - parseInt(dismissed) < 86400000) return;

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const banner = document.getElementById('pwaInstallBanner');
    const iosGuide = document.getElementById('pwaIOSGuide');

    if (isIOS) {
        // iOS: 안내 배너 표시
        iosGuide?.classList.add('show');
        document.getElementById('pwaIOSDismissBtn')?.addEventListener('click', () => {
            iosGuide?.classList.remove('show');
            localStorage.setItem('pwa-banner-dismissed', Date.now().toString());
        });
    } else {
        // Android: 설치 배너 무조건 표시 (beforeinstallprompt 무관)
        banner?.classList.add('show');

        document.getElementById('pwaInstallBtn')?.addEventListener('click', () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                deferredPrompt.userChoice.then(() => {
                    deferredPrompt = null;
                    banner?.classList.remove('show');
                });
            } else {
                alert('브라우저 메뉴(⋮) → "홈 화면에 추가"를 눌러주세요');
                banner?.classList.remove('show');
            }
        });

        document.getElementById('pwaDismissBtn')?.addEventListener('click', () => {
            banner?.classList.remove('show');
            localStorage.setItem('pwa-banner-dismissed', Date.now().toString());
        });
    }
}

/* ===== 개발 도구 함수 ===== */

/**
 * 대량 더미 데이터 생성 버튼 추가
 */
function addMassiveDummyDataButton(): void {
    const controlsPanel: HTMLElement | null = document.querySelector('.controls-panel');
    if (!controlsPanel) return;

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

    const clearDataBtn: HTMLButtonElement = document.createElement('button');
    clearDataBtn.id = 'clearMassiveDataButton';
    clearDataBtn.textContent = 'Clear All Tasks';
    clearDataBtn.style.marginLeft = '5px';
    clearDataBtn.style.backgroundColor = '#f44336';
    clearDataBtn.style.color = 'white';

    clearDataBtn.addEventListener('click', async function () {
        if (confirm('정말로 모든 작업 데이터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            state.tasks = [
                { id: 'group1', name: '대규모 프로젝트 A', isGroup: true, parentId: null, color: '#e0e0e0', isCollapsed: false },
                { id: 'task1', name: '작업 1', parentId: 'group1', start: '2025-03-05', end: '2025-03-10', color: '#79bbff', isGroup: false }
            ];
            await saveTasksOrder();
            renderGantt();
            alert('모든 작업이 삭제되었습니다.');
        }
    });

    controlsPanel.appendChild(massiveDataBtn);
    controlsPanel.appendChild(clearDataBtn);
}

/* ===== 애플리케이션 시작 ===== */

/**
 * DOM 로드 완료 시 애플리케이션 초기화
 */
document.addEventListener('DOMContentLoaded', initializeApp);
