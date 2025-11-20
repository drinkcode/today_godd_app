/// <reference path="types.ts" />

/**
 * 이벤트 핸들러 모듈
 * 
 * 이 파일은 간트 차트 애플리케이션의 전역 이벤트 핸들러들을 관리합니다.
 * DOM 요소에 대한 이벤트 리스너 설정, 키보드 단축키, 버튼 클릭 핸들러 등을 포함합니다.
 */

/* ===== DOM 로드 후 초기화 ===== */

/**
 * DOM이 완전히 로드된 후 실행되는 초기화 함수
 */
document.addEventListener('DOMContentLoaded', function() {
    // 타임라인 수평 스크롤 동기화 설정
    setupHorizontalScrollSync();

    // 루트 그룹 추가 버튼 설정
    const addRootGroupButton = document.getElementById('addRootGroupButton') as HTMLButtonElement;
    if (addRootGroupButton) {
        addRootGroupButton.onclick = async () => {
            const newGroupName: string | null = prompt("새 그룹의 이름을 입력하세요:", "새 그룹");
            if (newGroupName) {
                await addTask(null, 'group', newGroupName);
            }
        };
    }

    // 선택 항목 삭제 버튼 설정
    const deleteSelectedButton = document.getElementById('deleteSelectedButton') as HTMLButtonElement;
    if (deleteSelectedButton) {
        deleteSelectedButton.onclick = async () => {
            if (selectedTaskIds.size === 0) {
                alert('삭제할 작업 또는 그룹을 먼저 선택해주세요.');
                return;
            }

            await deleteSelectedTasks();
        };
    }

    // 기본값 설정 버튼 설정
    const setDefaultValuesButton = document.getElementById('setDefaultValuesButton') as HTMLButtonElement;
    if (setDefaultValuesButton) {
        setDefaultValuesButton.addEventListener('click', () => {
            openDefaultValueModal(); 
        });
    }
});

/* ===== 스크롤 동기화 관련 함수 ===== */

/**
 * 타임라인 헤더와 컨텐츠의 수평 스크롤을 동기화
 * @description 타임라인을 스크롤할 때 월/일 헤더도 함께 이동
 */
function setupHorizontalScrollSync(): void {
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
function isModalOpen(): boolean {
    const taskEditModal = document.getElementById('taskEditModal') as HTMLElement;
    const defaultValueModal = document.getElementById('defaultValueModal') as HTMLElement;
    const fullscreenModal = document.getElementById('fullscreenModal') as HTMLElement;
    
    return (taskEditModal && taskEditModal.style.display === 'flex') ||
           (defaultValueModal && defaultValueModal.style.display === 'flex') ||
           (fullscreenModal && fullscreenModal.style.display === 'flex');
}

/* ===== 전역 키보드 단축키 핸들러 ===== */

/**
 * 전역 키보드 단축키 핸들러
 * @description
 * - Delete: 선택된 작업 삭제
 * - Ctrl+[: 모든 그룹 접기
 * - Ctrl+]: 모든 그룹 펼치기
 * - Shift+C: 그룹 색상 표시 모드 토글
 */
document.addEventListener('keydown', async function(e: KeyboardEvent) {
    // 모달이 열려 있을 때는 전역 단축키 비활성화
    if (isModalOpen()) {
        return;
    }
    
    // Delete 키: 선택된 작업 삭제
    if (e.key === 'Delete' && selectedTaskIds.size > 0) {
        // 편집 잠금 상태 확인 (즉각적인 피드백을 위해)
        if (isEditLocked) {
            alert('🔒 편집하려면 잠금을 해제하세요');
            return;
        }
        await deleteSelectedTasks();
    }
    
    // Ctrl+[ : 모든 그룹 접기
    if (e.ctrlKey && e.key === '[') {
        e.preventDefault();
        collapseAllGroups();
    }
    
    // Ctrl+] : 모든 그룹 펼치기
    if (e.ctrlKey && e.key === ']') {
        e.preventDefault();
        expandAllGroups();
    }
    
    // Shift+C : 그룹 색상 표시 모드 토글
    if (e.shiftKey && e.key === 'C') {
        e.preventDefault();
        toggleGroupColorMode();
    }
});

/* ===== 날짜 범위 설정 관련 핸들러 ===== */

/**
 * 타임라인 날짜 범위 적용 버튼 핸들러
 * @description 사용자가 입력한 시작일과 종료일을 타임라인에 적용
 */
const applyDatesButton = document.getElementById('applyDatesButton') as HTMLButtonElement;
if (applyDatesButton) {
    applyDatesButton.onclick = async () => {
        const newStartStr: string = (document.getElementById('startDateInput') as HTMLInputElement).value;
        const newEndStr: string = (document.getElementById('endDateInput') as HTMLInputElement).value;
        
        if (newStartStr && newEndStr) {
            const startDateObj: Date = new Date(newStartStr);
            const endDateObj: Date = new Date(newEndStr);
            
            // 날짜 유효성 검사
            if (!isNaN(startDateObj.getTime()) && !isNaN(endDateObj.getTime()) && startDateObj <= endDateObj) {
                currentTimelineStartDate = startDateObj;
                currentTimelineEndDate = endDateObj;
                
                // 스크롤 위치 초기화
                resetAllScrollPositions();
                
                // 변경사항 저장 및 렌더링
                await saveTasksOrder();
                renderGantt();
            } else {
                alert("유효한 시작일과 종료일을 입력해주세요 (시작일 <= 종료일).");
            }
        } else {
            alert("시작일과 종료일을 모두 입력해주세요.");
        }
    };
}

/**
 * 모든 스크롤 위치를 초기화
 * @description 타임라인 범위가 변경될 때 스크롤 위치를 초기화
 */
function resetAllScrollPositions(): void {
    const taskListScrollable = document.getElementById('taskListScrollable') as HTMLElement;
    const timelineScrollable = document.getElementById('timelineScrollable') as HTMLElement;
    const timelineHeaderBottom = document.getElementById('timelineHeaderBottom') as HTMLElement;
    const timelineHeaderTop = document.getElementById('timelineHeaderTop') as HTMLElement;
    
    // 작업 목록 스크롤 초기화
    if (taskListScrollable) taskListScrollable.scrollTop = 0;
    
    // 타임라인 스크롤 초기화
    if (timelineScrollable) {
        timelineScrollable.scrollTop = 0;
        timelineScrollable.scrollLeft = 0;
    }
    
    // 헤더 transform 초기화
    if (timelineHeaderBottom) timelineHeaderBottom.style.transform = '';
    if (timelineHeaderTop) timelineHeaderTop.style.transform = '';
}

/* ===== 오늘 날짜로 이동 버튼 핸들러 ===== */

/**
 * '오늘' 버튼 클릭 핸들러
 * @description 타임라인을 오늘 날짜를 중심으로 스크롤
 */
// debounce를 위한 타이머
let captureDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const todayButton = document.getElementById('todayButton') as HTMLButtonElement;
if (todayButton) {
    todayButton.addEventListener('click', () => {
        const today: Date = getTodayDate();
        scrollToDate(today);

        // 기존 타이머가 있으면 취소
        if (captureDebounceTimer) {
            clearTimeout(captureDebounceTimer);
        }

        // 2초 후에 캡처 실행 (연속 클릭 시 타이머 리셋)
        captureDebounceTimer = setTimeout(async () => {
            console.log('[오늘 버튼] 캡처 시작 (debounced)');
            await captureThumbnail();
            captureDebounceTimer = null;
        }, 2000);
    });
}

/**
 * 간트 차트 영역을 캡처하여 썸네일로 업로드합니다.
 */
async function captureThumbnail(): Promise<void> {
    const ganttContainer = document.getElementById('ganttContainer');
    if (!ganttContainer) {
        console.warn('Gantt container not found for thumbnail capture');
        return;
    }

    try {
        // html2canvas 동적 import
        const html2canvas = (await import('html2canvas')).default;

        console.log('[Capture] 캡처 시작');

        // ganttContainer 캡처
        const canvas = await html2canvas(ganttContainer, {
            width: 900,
            height: 480,
            scale: 1,
            logging: false,
            backgroundColor: '#ffffff'
        });

        // Canvas를 PNG Blob으로 변환
        const blob = await new Promise<Blob>((resolve) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
            }, 'image/png');
        });

        // fileupload.godd.app에 업로드
        const formData = new FormData();
        formData.append('file', blob, 'thumbnail.png');

        const uploadResponse = await fetch('https://fileupload.godd.app/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!uploadResponse.ok) {
            throw new Error(`Upload failed: ${uploadResponse.statusText}`);
        }

        const uploadResult = await uploadResponse.json();
        console.log('[Upload] Upload response:', uploadResult);

        // 파일 ID 추출
        const fileId = uploadResult.id || uploadResult.fileId || uploadResult.file_id;

        if (!fileId) {
            console.error('[Upload] No file ID in response:', uploadResult);
            throw new Error('No file ID in upload response');
        }

        // 다운로드 URL 생성
        const thumbnailUrl = `https://fileupload.godd.app/api/files/${fileId}/download`;
        console.log('[Upload] Generated thumbnail URL:', thumbnailUrl);

        // 서버에 썸네일 URL 전송
        const projectId = (window as any).postgresApi?.getCurrentProject();
        console.log('[Capture] Project ID:', projectId);
        console.log('[Capture] updateProjectThumbnail exists?', typeof (window as any).updateProjectThumbnail);

        if (projectId && typeof (window as any).updateProjectThumbnail === 'function') {
            await (window as any).updateProjectThumbnail(projectId, thumbnailUrl);
            console.log('✅ 썸네일 업데이트 완료:', thumbnailUrl);
        } else {
            console.error('❌ 썸네일 업데이트 실패: projectId 또는 함수가 없음');
        }
    } catch (error) {
        console.error('썸네일 캡처 실패:', error);
    }
}

/* ===== 작업 및 그룹 추가 버튼 핸들러 ===== */

/**
 * 루트 작업 추가 버튼 핸들러
 * @description 최상위 레벨에 새 작업 추가
 */
const addRootTaskButton = document.getElementById('addRootTaskButton') as HTMLButtonElement;
if (addRootTaskButton) {
    addRootTaskButton.onclick = async () => {
        const newTaskName: string | null = prompt("새 작업의 이름을 입력하세요:", "새 작업");
        if (newTaskName) {
            await addTask(null, 'task', newTaskName);
        }
    };
}

/**
 * 루트 그룹 추가 버튼 핸들러 (DOMContentLoaded 외부)
 * @description 중복 방지를 위해 onclick이 설정되지 않은 경우에만 할당
 */
const rootGroupBtn = document.getElementById('addRootGroupButton') as HTMLButtonElement;
if (rootGroupBtn && !rootGroupBtn.onclick) {
     rootGroupBtn.onclick = async () => {
        const newGroupName: string | null = prompt("새 그룹의 이름을 입력하세요:", "새 그룹");
        if (newGroupName) {
            await addTask(null, 'group', newGroupName);
        }
    };
}

/* ===== UI 토글 버튼 핸들러 ===== */

/**
 * 작업명 표시 위치 토글 버튼 핸들러
 * @description 작업명을 막대 내부/외부에 표시하는 옵션 토글
 */
const toggleTaskNameBtn = document.getElementById('toggleTaskNameBtn') as HTMLButtonElement;
if (toggleTaskNameBtn) {
    toggleTaskNameBtn.addEventListener('click', () => {
        taskNameOutsideBar = !taskNameOutsideBar;
        const toggleBtn = document.getElementById('toggleTaskNameBtn') as HTMLButtonElement;
        toggleBtn.textContent = taskNameOutsideBar ? '작업명 내부로' : '작업명 위치 변경';
        renderVisibleTasks();
    });
}

/* ===== 기준선(베이스라인) 관련 핸들러 ===== */

/**
 * 기준선 설정 토글 버튼 핸들러
 * @description 기준선 설정 모드를 활성화/비활성화
 */
const baselineToggleButton = document.getElementById('baselineToggleButton') as HTMLButtonElement;
if (baselineToggleButton) {
    baselineToggleButton.addEventListener('click', () => {
        toggleBaselineMode();
    });
}

/**
 * 기준선 제거 버튼 핸들러
 * @description 설정된 기준선을 제거
 */
const baselineRemoveButton = document.getElementById('baselineRemoveButton') as HTMLButtonElement;
if (baselineRemoveButton) {
    baselineRemoveButton.addEventListener('click', () => {
        removeBaseline();
    });
}

/* ===== 초기화 ===== */

// localStorage에서 기준선 위치 불러오기
loadBaselinePosition();