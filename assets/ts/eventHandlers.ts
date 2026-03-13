import type { KeyboardShortcut, ButtonBinding } from './types';
import { state } from './config';
import { scrollToDate, getTodayDate, loadBaselinePosition, toggleBaselineMode, removeBaseline } from './utils';
import { saveBulk, updateProjectThumbnail } from './data';
import { renderGantt, renderVisibleTasks } from './render';
import { addTask, deleteSelectedTasks, collapseAllGroups, expandAllGroups, toggleGroupColorMode } from './tasks';
import { openDefaultValueModal } from './modal';
import { postgresApi } from './postgresApi';
import { toggleTagSidebar } from './tagSidebar';
import { LS_KEY_PRIORITY_SORT_MODE } from './constants';
import type { PrioritySortMode } from './types';
import { openBatchTagPopover, isBatchPopoverOpen, closeAllPopovers } from './batchActions';

/**
 * 이벤트 핸들러 모듈
 *
 * 이 파일은 간트 차트 애플리케이션의 전역 이벤트 핸들러들을 관리합니다.
 * DOM 요소에 대한 이벤트 리스너 설정, 키보드 단축키, 버튼 클릭 핸들러 등을 포함합니다.
 */

/* ===== DOM 로드 후 초기화 ===== */

/**
 * DOM이 완전히 로드된 후 실행되는 초기화 함수
 * 선언형 레지스트리를 통해 모든 버튼 바인딩을 일괄 초기화합니다.
 */
document.addEventListener('DOMContentLoaded', function() {
    setupHorizontalScrollSync();
    initButtonBindings(buttonBindings);
});

/* ===== 스크롤 동기화 관련 함수 ===== */

/**
 * 타임라인 헤더와 컨텐츠의 수평 스크롤을 동기화
 * @description 타임라인을 스크롤할 때 월/일 헤더도 함께 이동
 */
export function setupHorizontalScrollSync(): void {
    const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;
    const timelineHeaderBottom = document.getElementById('timelineHeaderBottom') as HTMLElement;
    const timelineHeaderTop = document.getElementById('timelineHeaderTop') as HTMLElement;

    if (timelineScrollable && timelineHeaderBottom && timelineHeaderTop) {
        timelineScrollable.addEventListener('scroll', function(this: HTMLElement) {
            const scrollLeft: number = this.scrollLeft;
            // transform을 사용하여 GPU 가속을 활용한 부드러운 스크롤
            timelineHeaderBottom.style.transform = `translateX(-${scrollLeft}px)`;
            timelineHeaderTop.style.transform = `translateX(-${scrollLeft}px)`;
        });
    }
}

/* ===== 모달 상태 검사 함수 ===== */

/**
 * 현재 모달이 열려 있는지 확인
 * @returns {boolean} 모달이 열려 있으면 true, 아니면 false
 * @description 전역 단축키 충돌을 방지하기 위해 모달 상태를 확인
 */
export function isModalOpen(): boolean {
    const taskEditModal = document.getElementById('taskEditModal') as HTMLElement;
    const defaultValueModal = document.getElementById('defaultValueModal') as HTMLElement;
    const fullscreenModal = document.getElementById('fullscreenModal') as HTMLElement;

    return (taskEditModal && taskEditModal.style.display === 'flex') ||
           (defaultValueModal && defaultValueModal.style.display === 'flex') ||
           (fullscreenModal && fullscreenModal.style.display === 'flex');
}

/* ===== 선언형 키보드 단축키 레지스트리 ===== */

/**
 * 키보드 단축키를 선언적으로 정의합니다.
 * 새 단축키를 추가하려면 이 배열에 항목을 추가하면 됩니다.
 */
export const keyboardShortcuts: KeyboardShortcut[] = [
    {
        key: 'Delete',
        description: '선택된 작업 삭제',
        when: () => state.selectedTaskIds.size > 0,
        handler: (e) => {
            deleteSelectedTasks();
        },
    },
    {
        key: '[',
        ctrl: true,
        description: '모든 그룹 접기',
        handler: (e) => { e.preventDefault(); collapseAllGroups(); },
    },
    {
        key: ']',
        ctrl: true,
        description: '모든 그룹 펼치기',
        handler: (e) => { e.preventDefault(); expandAllGroups(); },
    },
    {
        key: 'C',
        shift: true,
        description: '그룹 색상 표시 모드 토글',
        handler: (e) => { e.preventDefault(); toggleGroupColorMode(); },
    },
    {
        key: 'Escape',
        description: 'Popover 닫기 / 선택 해제',
        when: () => isBatchPopoverOpen(),
        handler: (e) => {
            e.preventDefault();
            closeAllPopovers();
        },
    },
];

/**
 * 단축키 레지스트리를 기반으로 전역 키보드 이벤트를 처리합니다.
 */
export function setupKeyboardShortcuts(shortcuts: KeyboardShortcut[]): void {
    document.addEventListener('keydown', (e: KeyboardEvent) => {
        if (isModalOpen()) return;

        for (const shortcut of shortcuts) {
            const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : !e.ctrlKey && !e.metaKey;
            const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
            const keyMatch = e.key === shortcut.key;

            if (keyMatch && ctrlMatch && shiftMatch) {
                if (shortcut.when && !shortcut.when()) continue;
                shortcut.handler(e);
                return;
            }
        }
    });
}

// 단축키 초기화
setupKeyboardShortcuts(keyboardShortcuts);

/* ===== 유틸리티 함수 ===== */

/**
 * 모든 스크롤 위치를 초기화
 * @description 타임라인 범위가 변경될 때 스크롤 위치를 초기화
 */
export function resetAllScrollPositions(): void {
    const taskListScrollable = document.getElementById('taskListScrollable') as HTMLElement;
    const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;
    const timelineHeaderBottom = document.getElementById('timelineHeaderBottom') as HTMLElement;
    const timelineHeaderTop = document.getElementById('timelineHeaderTop') as HTMLElement;

    if (taskListScrollable) taskListScrollable.scrollTop = 0;
    if (timelineScrollable) {
        timelineScrollable.scrollTop = 0;
        timelineScrollable.scrollLeft = 0;
    }
    if (timelineHeaderBottom) timelineHeaderBottom.style.transform = '';
    if (timelineHeaderTop) timelineHeaderTop.style.transform = '';
}

// debounce를 위한 타이머
let captureDebounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * 간트 차트 영역을 캡처하여 썸네일로 업로드합니다.
 */
export async function captureThumbnail(): Promise<void> {
    const ganttContainer = document.getElementById('ganttContainer');
    if (!ganttContainer) {
        console.warn('Gantt container not found for thumbnail capture');
        return;
    }

    try {
        const html2canvas = (await import('html2canvas')).default;
        console.log('[Capture] 캡처 시작');

        const canvas = await html2canvas(ganttContainer, {
            width: 900, height: 480, scale: 1, logging: false, backgroundColor: '#ffffff'
        });

        const blob = await new Promise<Blob>((resolve) => {
            canvas.toBlob((blob) => { if (blob) resolve(blob); }, 'image/png');
        });

        const formData = new FormData();
        formData.append('file', blob, 'thumbnail.png');

        const projectId = postgresApi?.getCurrentProject();
        const fileUploadToken = projectId ? await postgresApi.fetchFileUploadToken(projectId) : undefined;
        const uploadHeaders: HeadersInit = {};
        if (fileUploadToken) {
            uploadHeaders['Authorization'] = `Bearer ${fileUploadToken}`;
        }

        const uploadResponse = await fetch('https://fileupload.godd.app/api/upload', {
            method: 'POST', headers: uploadHeaders, body: formData
        });

        if (!uploadResponse.ok) {
            const status = uploadResponse.status;
            if (status === 413) throw new Error('저장 용량 초과');
            throw new Error(`Upload failed (${status}): ${uploadResponse.statusText}`);
        }

        const uploadResult = await uploadResponse.json();
        console.log('[Upload] Upload response:', uploadResult);

        const fileId = uploadResult.id || uploadResult.fileId || uploadResult.file_id;
        if (!fileId) {
            console.error('[Upload] No file ID in response:', uploadResult);
            throw new Error('No file ID in upload response');
        }

        const thumbnailUrl = `https://fileupload.godd.app/api/files/${fileId}/download`;
        console.log('[Upload] Generated thumbnail URL:', thumbnailUrl);

        if (projectId) {
            await updateProjectThumbnail(projectId, thumbnailUrl);
            console.log('✅ 썸네일 업데이트 완료:', thumbnailUrl);
        } else {
            console.error('❌ 썸네일 업데이트 실패: projectId가 없음');
        }
    } catch (error) {
        console.error('썸네일 캡처 실패:', error);
    }
}

/* ===== 선언형 버튼 이벤트 레지스트리 ===== */

/**
 * 버튼 이벤트 바인딩을 선언적으로 정의합니다.
 * 새 버튼 핸들러를 추가하려면 이 배열에 항목을 추가하면 됩니다.
 */
export const buttonBindings: ButtonBinding[] = [
    {
        elementId: 'addRootTaskButton',
        event: 'click',
        description: '루트 작업 추가',
        handler: async () => {
            await addTask(null, 'task');
        },
    },
    {
        elementId: 'deleteSelectedButton',
        event: 'click',
        description: '선택 항목 삭제',
        handler: async () => {
            if (state.selectedTaskIds.size === 0) {
                alert('삭제할 작업 또는 그룹을 먼저 선택해주세요.');
                return;
            }
            await deleteSelectedTasks();
        },
    },
    {
        elementId: 'setDefaultValuesButton',
        event: 'click',
        description: '기본값 설정 모달 열기',
        handler: () => openDefaultValueModal(),
    },
    {
        elementId: 'todayButton',
        event: 'click',
        description: '오늘 날짜로 스크롤',
        handler: () => {
            scrollToDate(getTodayDate());
            if (captureDebounceTimer) clearTimeout(captureDebounceTimer);
            captureDebounceTimer = setTimeout(async () => {
                console.log('[오늘 버튼] 캡처 시작 (debounced)');
                await captureThumbnail();
                captureDebounceTimer = null;
            }, 2000);
        },
    },
    {
        elementId: 'toggleTaskNameBtn',
        event: 'click',
        description: '작업명 표시 위치 토글',
        handler: () => {
            state.taskNameOutsideBar = !state.taskNameOutsideBar;
            const btn = document.getElementById('toggleTaskNameBtn') as HTMLButtonElement;
            if (btn) btn.textContent = state.taskNameOutsideBar ? '작업명 내부로' : '작업명 위치 변경';
            renderVisibleTasks();
        },
    },
    {
        elementId: 'toggleViewModeBtn',
        event: 'click',
        description: '뷰 모드 전환 (타임라인/캘린더/에디터)',
        handler: () => {
            // 뷰 모드 3단 순환
            const modes: Array<typeof state.viewMode> = ['timeline', 'calendar', 'editor'];
            const currentIndex = modes.indexOf(state.viewMode);
            state.viewMode = modes[(currentIndex + 1) % modes.length];

            // 버튼 텍스트 업데이트
            const btn = document.getElementById('toggleViewModeBtn') as HTMLButtonElement;
            if (btn) {
                const labels: Record<string, string> = {
                    timeline: '📊 타임라인',
                    calendar: '📅 캘린더',
                    editor: '✏️ 에디터',
                };
                btn.textContent = labels[state.viewMode];
            }

            // localStorage에 저장
            localStorage.setItem('gantt_viewMode', state.viewMode);

            // 화면 재렌더링
            renderGantt();
        },
    },
    {
        elementId: 'baselineToggleButton',
        event: 'click',
        description: '기준선 설정 모드 토글',
        handler: () => toggleBaselineMode(),
    },
    {
        elementId: 'baselineRemoveButton',
        event: 'click',
        description: '기준선 제거',
        handler: () => removeBaseline(),
    },
    {
        elementId: 'toggleTagSidebarBtn',
        event: 'click',
        description: '태그 사이드바 토글',
        handler: () => toggleTagSidebar(),
    },
    {
        elementId: 'togglePrioritySortBtn',
        event: 'click',
        description: '우선순위 정렬 토글',
        handler: () => {
            state.prioritySortMode = state.prioritySortMode === 'priority' ? 'default' : 'priority';
            localStorage.setItem(LS_KEY_PRIORITY_SORT_MODE, state.prioritySortMode);
            const btn = document.getElementById('togglePrioritySortBtn');
            if (btn) {
                btn.textContent = state.prioritySortMode === 'priority' ? '⚡ 우선순위 ✓' : '⚡ 우선순위';
            }
            renderGantt();
        },
    },
];

/**
 * 선언형 버튼 바인딩을 일괄 초기화합니다.
 */
export function initButtonBindings(bindings: ButtonBinding[]): void {
    for (const binding of bindings) {
        const el = document.getElementById(binding.elementId);
        if (el) {
            el.addEventListener(binding.event, binding.handler);
        }
    }
}

/* ===== 초기화 ===== */

// localStorage에서 기준선 위치 불러오기
loadBaselinePosition();

// localStorage에서 뷰 모드 불러오기
export function loadViewMode(): void {
    const savedViewMode = localStorage.getItem('gantt_viewMode') as 'timeline' | 'calendar' | 'editor';
    if (savedViewMode && ['timeline', 'calendar', 'editor'].includes(savedViewMode)) {
        state.viewMode = savedViewMode;

        // 버튼 텍스트 업데이트
        setTimeout(() => {
            const btn = document.getElementById('toggleViewModeBtn') as HTMLButtonElement;
            if (btn) {
                const labels: Record<string, string> = {
                    timeline: '📊 타임라인',
                    calendar: '📅 캘린더',
                    editor: '✏️ 에디터',
                };
                btn.textContent = labels[state.viewMode];
            }
        }, 100);
    }
}

// 뷰 모드 불러오기
loadViewMode();
