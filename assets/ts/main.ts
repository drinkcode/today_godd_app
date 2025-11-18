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
    setDefaultTaskProperties();

    // 저장된 작업 데이터 로드
    await loadTasksOrder();

    // 저장된 작업 목록 너비 복원
    const savedTaskListWidth: string | null = localStorage.getItem('ganttTaskListWidth');
    if (savedTaskListWidth) {
        (taskListPanel as HTMLElement).style.width = savedTaskListWidth;
    }

    // 현재 프로젝트 ID 가져오기 및 실시간 동기화 초기화
    const projectId = (window as any).postgresApi?.getCurrentProject();
    if (projectId && typeof initRealtimeSync === 'function') {
        console.log('[Main] Initializing realtime sync for project:', projectId);
        initRealtimeSync(projectId).catch((error) => {
            console.error('[Main] Failed to initialize realtime sync:', error);
        });
    }

    // PWA Service Worker 등록
    registerServiceWorker();

    // 개발용 대량 데이터 버튼 (필요시 주석 해제)
    // addMassiveDummyDataButton();

    // 간트 차트 렌더링
    renderGantt();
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
    
    massiveDataBtn.addEventListener('click', async function() {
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
    
    clearDataBtn.addEventListener('click', async function() {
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