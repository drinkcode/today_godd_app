/// <reference path="types.ts" />
/// <reference path="syncManager.ts" />

// ============================================================================
// 📋 데이터 관리 모듈
//
// 이 모듈은 Gantt 차트 애플리케이션의 핵심 데이터 관리 기능을 담당합니다.
//
// 주요 기능:
// - API 통신 (데이터 로드/저장)
// - 더미 데이터 생성 (테스트용)
// - 데이터 검증 및 정리
// - 기본값 관리
// - 자동 백업 시스템
// - 외부 API 제공 (프로그래밍 방식 접근)
// - 실시간 동기화 (WebSocket 브로드캐스트)
// ============================================================================

// ============================================================================
// 🌐 상수 및 전역 변수
// ============================================================================

/** API 기본 URL - JSON 저장소 서비스 */
const API_BASE_URL_TEMPLATE: string = '/api/files/{projectId}';

/** 현재 작업 목록 - 애플리케이션의 모든 작업/그룹 데이터 */
let tasks: Task[] = [];

/**
 * 현재 프로젝트 ID를 기반으로 API URL을 가져옵니다.
 * 
 * @returns 프로젝트 기반 API URL
 */
function getApiBaseUrl(): string {
    const projectId = (window as any).postgresApi?.getCurrentProject();
    if (!projectId) {
        console.warn('No project selected. API calls will fail.');
        return ''; // 빈 문자열 반환하여 API 호출 방지
    }
    return API_BASE_URL_TEMPLATE.replace('{projectId}', projectId);
}

// ============================================================================
// 🎲 더미 데이터 생성 함수들
// 
// 테스트 및 데모를 위한 가짜 데이터 생성 기능입니다.
// 실제 프로젝트 구조를 모방한 계층적 데이터를 생성합니다.
// ============================================================================

/**
 * 지정된 개수만큼 더미 작업을 생성합니다.
 * 
 * @param count - 생성할 작업의 총 개수 (기본값: 100)
 * @returns 생성된 더미 작업 배열
 * 
 * @description
 * - 루트 그룹, 하위 그룹, 작업을 계층적으로 생성
 * - 각 작업은 랜덤한 날짜와 색상을 가짐
 * - 실제 프로젝트 구조를 모방하여 테스트에 유용
 */
function generateDummyTasks(count: number = 100): Task[] {
    /** 작업용 색상 팔레트 - Material Design 색상 기반 */
    const taskColorPalette: string[] = ['#79bbff', '#ff8a80', '#ffb74d', '#ba68c8', '#4db6ac', '#aed581', '#ffd54f', '#dce775'];

    /** 그룹용 색상 팔레트 - 회색 계열로 구분 */
    const groupColorPalette: string[] = ['#e0e0e0', '#d0d0d0', '#f0f0f0'];

    /** 루트 그룹 개수 - 100개당 1개의 루트 그룹 생성 */
    const rootGroupCount: number = Math.max(1, Math.ceil(count / 100));

    /** 루트 그룹당 하위 그룹 개수 */
    const subGroupsPerRoot: number = 3;

    /** 하위 그룹당 작업 개수 */
    const tasksPerSubGroup: number = Math.ceil(count / (rootGroupCount * subGroupsPerRoot));

    /**
     * 지정된 범위 내에서 랜덤한 시작/종료 날짜를 생성합니다.
     * 
     * @returns 시작일과 종료일을 포함한 객체
     * @private
     */
    function generateRandomDateRange(): { start: string; end: string } {
        const startDate: Date = new Date('2025-03-01');
        const endDate: Date = new Date('2025-04-25');
        const duration: number = Math.floor(Math.random() * 10) + 1;

        const startTime: number = startDate.getTime();
        const endTime: number = endDate.getTime() - (duration * 24 * 60 * 60 * 1000);
        const randomStartTime: number = startTime + Math.random() * (endTime - startTime);
        const randomStartDate: Date = new Date(randomStartTime);

        const randomEndDate: Date = new Date(randomStartDate);
        randomEndDate.setDate(randomEndDate.getDate() + duration);

        return {
            start: formatDate(randomStartDate),
            end: formatDate(randomEndDate)
        };
    }

    /**
     * 작업 또는 그룹을 위한 랜덤 색상을 선택합니다.
     * 
     * @param isGroup - 그룹 여부
     * @returns 선택된 색상 코드
     * @private
     */
    function selectRandomColor(isGroup: boolean): string {
        const colorPalette: string[] = isGroup ? groupColorPalette : taskColorPalette;
        return colorPalette[Math.floor(Math.random() * colorPalette.length)];
    }

    /** 생성된 더미 작업들을 저장할 배열 */
    const generatedTasks: Task[] = [];

    /** 현재까지 생성된 작업 수 추적 */
    let createdTaskCount: number = 0;

    // 1단계: 루트 그룹 생성
    for (let i = 0; i < rootGroupCount && createdTaskCount < count; i++) {
        const rootGroupId: string = `dummy_root_${i}`;
        generatedTasks.push({
            id: rootGroupId,
            name: `대규모 더미 프로젝트 ${i + 1}`,
            isGroup: true,
            parentId: null,
            color: selectRandomColor(true),
            isCollapsed: i % 2 === 0
        });
        createdTaskCount++;

        // 1-1단계: 각 루트 그룹에 하위 그룹 생성
        for (let j = 0; j < subGroupsPerRoot && createdTaskCount < count; j++) {
            const subGroupId: string = `dummy_sub_${i}_${j}`;
            generatedTasks.push({
                id: subGroupId,
                name: `더미 하위 그룹 ${i + 1}-${j + 1}`,
                isGroup: true,
                parentId: rootGroupId,
                color: selectRandomColor(true),
                isCollapsed: j % 3 === 0
            });
            createdTaskCount++;

            // 1-1-1단계: 각 하위 그룹에 작업 생성
            for (let k = 0; k < tasksPerSubGroup && createdTaskCount < count; k++) {
                const dates = generateRandomDateRange();
                generatedTasks.push({
                    id: `dummy_task_${i}_${j}_${k}`,
                    name: `더미 작업 ${i + 1}-${j + 1}-${k + 1}`,
                    isGroup: false,
                    parentId: subGroupId,
                    start: dates.start,
                    end: dates.end,
                    color: selectRandomColor(false)
                });
                createdTaskCount++;
            }
        }

        // 2단계: 루트 그룹에 직속 작업 추가
        if (createdTaskCount < count) {
            const directTaskCount: number = Math.min(2, count - createdTaskCount);
            for (let l = 0; l < directTaskCount; l++) {
                const dates = generateRandomDateRange();
                generatedTasks.push({
                    id: `dummy_direct_${i}_${l}`,
                    name: `최상위 직속 더미 작업 ${i + 1}-${l + 1}`,
                    isGroup: false,
                    parentId: rootGroupId,
                    start: dates.start,
                    end: dates.end,
                    color: selectRandomColor(false)
                });
                createdTaskCount++;
            }
        }
    }

    // 3단계: 독립적인 작업 추가 (루트 레벨)
    if (createdTaskCount < count) {
        const independentTaskCount: number = Math.min(5, count - createdTaskCount);
        for (let m = 0; m < independentTaskCount; m++) {
            const dates = generateRandomDateRange();
            generatedTasks.push({
                id: `dummy_standalone_${m}`,
                name: `독립 더미 작업 ${m + 1}`,
                isGroup: false,
                parentId: null,
                start: dates.start,
                end: dates.end,
                color: selectRandomColor(false)
            });
            createdTaskCount++;
        }
    }

    return generatedTasks;
}

/**
 * 대량의 더미 작업을 생성하고 현재 작업 목록에 추가합니다.
 * 
 * @param count - 생성할 작업 개수
 * @returns 생성된 작업 개수
 * 
 * @description
 * - 기존 작업 목록에 새로운 더미 작업을 추가
 * - 자동으로 저장 및 화면 갱신
 * - 테스트 및 성능 테스트에 유용
 */
async function generateMassiveDummyTasks(count: number): Promise<number> {
    const newTasks: Task[] = generateDummyTasks(count);
    tasks = tasks.concat(newTasks);
    await saveTasksOrder();
    renderGantt();
    return newTasks.length;
}

// ============================================================================
// 💾 API 통신 함수들
// 
// 서버와의 데이터 동기화를 담당하는 함수들입니다.
// ============================================================================

/**
 * 현재 작업 목록을 서버에 저장합니다.
 * 
 * @returns Promise<void>
 * 
 * @description
 * - 전체 작업 목록을 JSON 형식으로 서버에 전송
 * - 타임라인 설정도 함께 로컬 스토리지에 저장
 * - 오류 발생 시 콘솔에 상세 오류 내용 출력
 */
async function saveTasksOrder(): Promise<void> {
    try {
        const apiUrl = getApiBaseUrl();
        if (!apiUrl) {
            console.warn('No project selected. Cannot save tasks.');
            return;
        }
        const response: Response = await fetch(`${apiUrl}/items`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(tasks),
        });

        if (!response.ok) {
            const errorText: string = await response.text();
            console.error(`API Error: ${response.status} ${response.statusText}. Server response: ${errorText}`);
            throw new Error(`Failed to save tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }


        // 타임라인 설정 로컬 저장 (프로젝트별로 저장)
        // 모바일(768px 이하)에서는 자동 계산된 범위를 저장하지 않음
        if (window.innerWidth > 768) {
            const projectId = (window as any).postgresApi?.getCurrentProject();
            if (projectId) {
                localStorage.setItem(`ganttTimelineStart_${projectId}`, currentTimelineStartDate.toISOString().split('T')[0]);
                localStorage.setItem(`ganttTimelineEnd_${projectId}`, currentTimelineEndDate.toISOString().split('T')[0]);
            }
        }

        // 실시간 동기화: 작업 순서 변경 이벤트 브로드캐스트
        if (typeof broadcastTaskChange === 'function') {
            broadcastTaskChange('reordered', tasks);
        }

    } catch (error) {
        console.error("Error saving tasks to API (in catch block):", error);
        throw error;
    }
}

/**
 * 프로젝트 썸네일 URL을 업데이트합니다.
 *
 * @param projectId - 프로젝트 ID
 * @param thumbnailUrl - 썸네일 이미지 URL
 */
async function updateProjectThumbnail(projectId: string, thumbnailUrl: string): Promise<void> {
    console.log('[Thumbnail] Updating thumbnail for project:', projectId);
    console.log('[Thumbnail] Thumbnail URL:', thumbnailUrl);

    try {
        const response = await fetch(`/api/projects/${projectId}/thumbnail`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ thumbnail_url: thumbnailUrl }),
        });

        const result = await response.json();
        console.log('[Thumbnail] Server response:', result);

        if (!response.ok) {
            console.error('[Thumbnail] Failed to update:', response.status, result);
        } else {
            console.log('[Thumbnail] ✅ Successfully updated!');
        }
    } catch (error) {
        console.error('[Thumbnail] Error:', error);
    }
}

/**
 * 세션 유지를 위한 주기적인 서버 핑 함수
 * 5분마다 API를 호출하여 세션 만료를 방지합니다.
 * 또한 브라우저가 온라인 상태로 복귀했을 때 즉시 핑을 보냅니다.
 */
function startSessionKeepAlive(): void {
    const KEEPALIVE_INTERVAL = 5 * 60 * 1000; // 5분

    const pingServer = async () => {
        const projectId = (window as any).postgresApi?.getCurrentProject();
        if (!projectId) return;

        try {
            const apiUrl = getApiBaseUrl();
            if (apiUrl) {
                // 세션 갱신을 위해 가벼운 요청을 보냅니다 (GET)
                // 데이터는 사용하지 않으므로 무시합니다.
                const response = await fetch(`${apiUrl}/items`, { method: 'HEAD' });
                if (response.ok) {
                    console.log('[KeepAlive] 세션 유지 핑 성공');
                } else {
                    console.warn('[KeepAlive] 세션 유지 핑 실패 status:', response.status);
                }
            }
        } catch (error) {
            console.warn('[KeepAlive] 세션 유지 핑 에러:', error);
        }
    };

    console.log('[KeepAlive] 세션 유지 기능이 시작되었습니다.');

    // 1. 주기적 실행
    setInterval(pingServer, KEEPALIVE_INTERVAL);

    // 2. 인터넷 재연결 시 즉시 실행
    window.addEventListener('online', () => {
        console.log('[KeepAlive] 인터넷 재연결 감지! 즉시 서버 핑을 보냅니다.');
        pingServer();
    });
}

// 전역 함수로 노출 (eventHandlers.ts에서 사용)
(window as any).updateProjectThumbnail = updateProjectThumbnail;
(window as any).startSessionKeepAlive = startSessionKeepAlive;

// ============================================================================
// 🔍 데이터 검증 및 정리 함수들
// 
// 데이터 무결성을 보장하기 위한 검증 및 복구 기능입니다.
// ============================================================================

/**
 * 자기 자신을 참조하는 잘못된 부모-자식 관계를 수정합니다.
 * @param tasks 작업 목록
 * @returns 수정된 작업 목록
 */
function fixSelfReferencingTasks(tasks: Task[]): Task[] {
    return tasks.map(task => {
        if (task.id === task.parentId) {
            console.warn(`Self-referencing task found: ${task.id}. Removing parentId.`);
            return { ...task, parentId: null };
        }
        return task;
    });
}

/**
 * 작업 배열을 검증하고 오류를 수정합니다.
 * 
 * @param tasksArray - 검증할 작업 배열
 * @returns 검증 및 정리된 작업 배열
 * 
 * @description
 * - 필수 필드(id, name) 검증
 * - 부모-자식 관계 검증
 * - 고아 작업 처리 (존재하지 않는 부모 참조)
 * - 부모가 그룹이 아닌 경우 처리
 * - 기본값 설정 (isGroup, isCollapsed)
 */
function validateAndCleanupTasks(tasksArray: Task[]): Task[] {
    // 먼저 자기 자신을 참조하는 작업들을 수정
    const cleanedTasks = fixSelfReferencingTasks(tasksArray);

    // 빠른 검색을 위한 Map 생성
    const taskMap = new Map(cleanedTasks.map(task => [task.id, task]));

    /** 검증을 통과한 유효한 작업들 */
    const validTasks: Task[] = [];

    /** 부모를 찾을 수 없는 고아 작업들 */
    const orphanedTasks: Task[] = [];

    console.log('=== 데이터 검증 시작 ===');
    console.log(`로드된 전체 작업 수: ${cleanedTasks.length}`);

    for (const task of cleanedTasks) {
        // 1. 필수 필드 검증
        if (!task.id || !task.name) {
            console.warn('필수 필드(id 또는 name)가 누락된 작업:', task);
            continue;
        }

        // 2. 부모-자식 관계 검증
        if (task.parentId) {
            const parent = taskMap.get(task.parentId);
            if (!parent) {
                console.error(`고아 작업 발견: 작업 "${task.name}" (${task.id})의 부모 "${task.parentId}"가 존재하지 않음!`);
                orphanedTasks.push(task);

                // 고아 작업을 최상위로 이동
                task.parentId = null;
                console.log(`수정됨: 고아 작업 "${task.name}"을 최상위 레벨로 이동`);
            } else if (!parent.isGroup) {
                console.error(`잘못된 부모: 작업 "${task.name}" (${task.id})의 부모 "${parent.name}" (${task.parentId})가 그룹이 아님!`);
                task.parentId = null;
                console.log(`수정됨: 작업 "${task.name}"을 최상위 레벨로 이동 (부모가 그룹이 아님)`);
            }
        }

        // 3. 기본값 설정
        if (task.isGroup && typeof task.isCollapsed === 'undefined') {
            task.isCollapsed = false; // 그룹의 기본 상태는 펼쳐짐
        }
        if (typeof task.isGroup === 'undefined') {
            task.isGroup = false; // 기본값은 일반 작업
        }
        if (typeof task.pinToTop === 'undefined') {
            task.pinToTop = false; // 기본값은 고정하지 않음
        }
        if (typeof task.pinToToday === 'undefined') {
            task.pinToToday = false; // 기본값은 오늘 날짜로 고정하지 않음
        }

        validTasks.push(task);
    }

    // 검증 결과 출력
    if (orphanedTasks.length > 0) {
        console.error(`${orphanedTasks.length}개의 고아 작업이 발견되어 수정됨:`);
        orphanedTasks.forEach(task => {
            console.error(`- "${task.name}" (${task.id})의 누락된 부모: ${task.parentId}`);
        });
    }

    console.log(`정리 후 유효한 작업 수: ${validTasks.length}`);
    console.log('=== 데이터 검증 종료 ===');

    return validTasks;
}

/**
 * 서버에서 작업 목록을 로드합니다.
 * 
 * @returns Promise<void>
 * 
 * @description
 * - API에서 작업 데이터 로드
 * - 데이터 검증 및 오류 수정
 * - 수정된 데이터가 있으면 자동 저장
 * - 로컬 스토리지에서 타임라인 설정 복원
 */
async function loadTasksOrder(): Promise<void> {
    try {
        const projectId = (window as any).postgresApi?.getCurrentProject();
        // 백업 파일은 API로 로드할 수 없으므로 요청 차단
        if (projectId && typeof projectId === 'string' && projectId.endsWith('_backup')) {
            console.warn('Backup file detected. Skipping API load for:', projectId);
            tasks = [];
            return;
        }

        const apiUrl = getApiBaseUrl();
        if (!apiUrl) {
            console.warn('No project selected. Cannot load tasks.');
            tasks = [];
            return;
        }
        const response: Response = await fetch(`${apiUrl}/items`);
        if (!response.ok) {
            const errorText: string = await response.text();
            throw new Error(`Failed to load tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
        }
        const loadedTasks: Task[] = await response.json();
        if (Array.isArray(loadedTasks)) {
            // 데이터 검증 및 정리
            const originalLength = loadedTasks.length;
            tasks = validateAndCleanupTasks(loadedTasks);

            // 데이터가 수정되었다면 자동 저장
            if (tasks.length !== originalLength ||
                tasks.some((task, index) =>
                    loadedTasks[index] && task.parentId !== loadedTasks[index].parentId)) {
                console.log('데이터 오류가 감지되고 수정됨, 수정된 버전 저장 중...');
                setTimeout(() => saveTasksOrder(), 1000); // 1초 후 저장 (렌더링 완료 후)
            }
        } else {
            console.warn("로드된 데이터가 배열이 아님. 빈 작업 목록 사용.", loadedTasks);
            tasks = [];
        }
    } catch (error) {
        console.error("API에서 작업 로드 오류:", error);

        // 401 Unauthorized 에러는 상위로 전파하여 인증 흐름을 트리거함
        if ((error as Error).message.includes('401') || (error as Error).message.includes('Unauthorized')) {
            throw error;
        }

        // 새 프로젝트일 경우 404 오류가 정상이므로 alert 표시하지 않음
        if (!(error as Error).message.includes('404')) {
            // alert(`작업 로드 오류: ${(error as Error).message}\n빈 목록 또는 이전에 로드된 데이터(있는 경우)로 대체합니다.`);
        }
        tasks = [];
    }

    // 타임라인 설정 복원 (프로젝트별)
    const projectId = (window as any).postgresApi?.getCurrentProject() || 'gantt';
    const savedTimelineStart: string | null = localStorage.getItem(`ganttTimelineStart_${projectId}`);
    const savedTimelineEnd: string | null = localStorage.getItem(`ganttTimelineEnd_${projectId}`);
    if (savedTimelineStart) {
        currentTimelineStartDate = new Date(savedTimelineStart);
        const startDateInput = document.getElementById('startDateInput') as HTMLInputElement;
        if (startDateInput) {
            startDateInput.value = savedTimelineStart;
        }
    }
    if (savedTimelineEnd) {
        currentTimelineEndDate = new Date(savedTimelineEnd);
        const endDateInput = document.getElementById('endDateInput') as HTMLInputElement;
        if (endDateInput) {
            endDateInput.value = savedTimelineEnd;
        }
    }
}

/**
 * 모든 작업에 기본 속성을 설정합니다.
 * 
 * @description
 * - 그룹의 isCollapsed 기본값 설정
 * - isGroup이 정의되지 않은 경우 날짜 유무로 판단
 */
function setDefaultTaskProperties(): void {
    tasks.forEach((task: Task) => {
        if (task.isGroup && typeof task.isCollapsed === 'undefined') {
            task.isCollapsed = false;
        }
        if (typeof task.isGroup === 'undefined') {
            task.isGroup = !(task.start && task.end);
        }
    });
}

// ============================================================================
// 🆔 유틸리티 함수들
// ============================================================================

/**
 * 고유한 작업 ID를 생성합니다.
 * 
 * @returns 고유한 ID 문자열
 * 
 * @description
 * - 타임스탬프와 랜덤 문자열을 조합하여 생성
 * - 충돌 가능성이 극히 낮은 ID 생성
 */
function generateUniqueId(): string {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ============================================================================
// ⚙️ 기본값 관리
// 
// 새 작업/그룹 생성 시 사용되는 기본값을 관리합니다.
// ============================================================================

/** 로컬 스토리지 키 */
const DEFAULT_VALUES_KEY: string = 'ganttDefaultValues';

/** 초기 기본값 설정 */
const initialDefaultValues: DefaultValues = {
    taskDuration: 1,              // 기본 작업 기간 (1일)
    taskColor: '#4CAF50',         // 작업 기본 색상 (녹색)
    groupColor: '#2196F3',        // 그룹 기본 색상 (파란색)
    useCurrentDateAsDefault: true, // 오늘 날짜를 기본값으로 사용
};

/**
 * 저장된 기본값을 가져옵니다.
 * 
 * @returns 기본값 객체
 * 
 * @description
 * - 로컬 스토리지에서 저장된 값 로드
 * - 없으면 초기 기본값 반환
 * - 하위 호환성을 위해 누락된 필드에 기본값 제공
 */
function getDefaultValues(): DefaultValues {
    const storedValues: string | null = localStorage.getItem(DEFAULT_VALUES_KEY);
    if (storedValues) {
        const parsed = JSON.parse(storedValues) as Partial<DefaultValues>;
        // 기존 데이터와의 호환성을 위해 새 필드에 기본값 제공
        return {
            taskDuration: parsed.taskDuration || 1,
            taskColor: parsed.taskColor || '#4CAF50',
            groupColor: parsed.groupColor || '#2196F3',
            useCurrentDateAsDefault: parsed.useCurrentDateAsDefault !== undefined ? parsed.useCurrentDateAsDefault : true,
            defaultStartDate: parsed.defaultStartDate,
        };
    }
    return initialDefaultValues;
}

/**
 * 기본값을 저장합니다.
 * 
 * @param newValues - 새로운 기본값 객체
 */
function setDefaultValues(newValues: DefaultValues): void {
    localStorage.setItem(DEFAULT_VALUES_KEY, JSON.stringify(newValues));
}

// 초기 실행 시 기본값 설정
if (!localStorage.getItem(DEFAULT_VALUES_KEY)) {
    setDefaultValues(initialDefaultValues);
}

// ============================================================================
// 💾 자동 백업 시스템
// 
// 데이터 손실을 방지하기 위한 주기적 백업 기능입니다.
// 8시간마다 자동으로 백업을 생성합니다.
// ============================================================================

/**
 * 한국 시간 기준으로 백업 파일명을 생성합니다.
 * 
 * @returns 형식: projectId_YYMMDD_HHMMSS_backup
 * 
 * @description
 * - UTC+9 (한국 시간) 기준으로 시간 계산
 * - 프로젝트 ID를 포함한 백업 파일명
 */
function getBackupFilename(): string {
    const now = new Date();
    // 한국 시간으로 변환 (UTC+9)
    const koreanTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));

    const year = koreanTime.getFullYear().toString().slice(-2);
    const month = String(koreanTime.getMonth() + 1).padStart(2, '0');
    const day = String(koreanTime.getDate()).padStart(2, '0');
    const hour = String(koreanTime.getHours()).padStart(2, '0');
    const minute = String(koreanTime.getMinutes()).padStart(2, '0');
    const second = String(koreanTime.getSeconds()).padStart(2, '0');

    let projectId = (window as any).postgresApi?.getCurrentProject() || 'gantt';
    
    // 이미 백업 파일인 경우 원본 프로젝트 ID 추출 (파일명이 계속 길어지는 것 방지)
    // 예: project_250101_120000_backup -> project
    if (typeof projectId === 'string') {
        // _backup 접미사 제거
        if (projectId.endsWith('_backup')) {
            projectId = projectId.replace(/_backup$/, '');
        }
        // 날짜/시간 패턴 제거 (_YYMMDD_HHMMSS)
        projectId = projectId.replace(/_\d{6}_\d{6}$/, '');
    }

    return `${projectId}_${year}${month}${day}_${hour}${minute}${second}_backup`;
}

/**
 * 현재 작업 데이터의 백업을 생성합니다.
 * 
 * @returns Promise<void>
 * 
 * @description
 * - 한국 시간 기준 타임스탬프로 백업 파일 생성
 * - 별도의 API 엔드포인트에 저장
 * - 마지막 백업 시간 기록
 */
async function createBackup(): Promise<void> {
    try {
        const backupFilename = getBackupFilename();
        const backupUrl = `/api/files/${backupFilename}/items`;

        const response = await fetch(backupUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(tasks),
        });

        if (!response.ok) {
            throw new Error(`Backup failed: ${response.status} ${response.statusText}`);
        }

        console.log(`백업 생성 성공: ${backupFilename}`);

        // 마지막 백업 시간 기록 (프로젝트별)
        const projectId = (window as any).postgresApi?.getCurrentProject() || 'gantt';
        localStorage.setItem(`lastBackupTime_${projectId}`, new Date().toISOString());

    } catch (error) {
        console.error('백업 생성 실패:', error);
    }
}

/**
 * 백업 생성이 필요한지 확인합니다.
 * 
 * @returns 백업 필요 여부
 * 
 * @description
 * - 마지막 백업으로부터 8시간 경과 여부 확인
 * - 처음 실행 시 항상 true 반환
 */
function shouldCreateBackup(): boolean {
    const projectId = (window as any).postgresApi?.getCurrentProject() || 'gantt';
    const lastBackupTime = localStorage.getItem(`lastBackupTime_${projectId}`);
    if (!lastBackupTime) return true;

    const lastBackup = new Date(lastBackupTime);
    const now = new Date();
    const eightHoursInMs = 8 * 60 * 60 * 1000;

    return (now.getTime() - lastBackup.getTime()) >= eightHoursInMs;
}

/**
 * 자동 백업 시스템을 시작합니다.
 * 
 * @description
 * - 페이지 로드 시 초기 백업 확인
 * - 저장 시마다 백업 필요 여부 확인
 * - 30분마다 주기적 확인
 */
function startAutoBackup(): void {
    // 페이지 로드 시 8시간이 지났는지 확인하고 백업
    if (shouldCreateBackup()) {
        createBackup();
    }

    // 작업이 변경될 때마다 백업 필요 여부 확인 (기존 saveTasksOrder 함수 확장)
    const originalSaveTasksOrder = saveTasksOrder;
    (window as any).saveTasksOrder = async function () {
        await originalSaveTasksOrder();
        if (shouldCreateBackup()) {
            createBackup();
        }
    };

    // 30분마다 백업 필요 여부 체크 (페이지가 열려있는 동안만)
    setInterval(() => {
        if (shouldCreateBackup()) {
            createBackup();
        }
    }, 30 * 60 * 1000); // 30분

    console.log('자동 백업 시스템 시작 - 30분마다 확인하고 8시간이 지났으면 백업');
}

// 페이지 언로드 시 백업 (브라우저 닫을 때)
window.addEventListener('beforeunload', () => {
    if (shouldCreateBackup()) {
        // 동기적으로 백업 시도 (sendBeacon 사용 - 브라우저 종료 시에도 전송 가능)
        navigator.sendBeacon && navigator.sendBeacon(
            `/api/files/${getBackupFilename()}/items`,
            JSON.stringify(tasks)
        );
    }
});

// ============================================================================
// 🌍 외부 API 제공
// 
// 프로그래밍 방식으로 Gantt 차트를 제어할 수 있는 API를 제공합니다.
// window.ganttAPI를 통해 접근 가능합니다.
// ============================================================================

/**
 * 외부 API를 통해 새 작업 또는 그룹을 추가합니다.
 * 
 * @param taskData - 추가할 작업 데이터 (부분 객체 허용)
 * @returns 성공 여부, 메시지, 생성된 작업 ID
 * 
 * @example
 * // 새 작업 추가
 * await ganttAPI.addTask({
 *   name: '새 작업',
 *   start: '2025-03-01',
 *   end: '2025-03-05',
 *   color: '#FF5722'
 * });
 * 
 * // 새 그룹 추가
 * await ganttAPI.addTask({
 *   name: '새 그룹',
 *   isGroup: true,
 *   color: '#2196F3'
 * });
 */
async function addTaskFromAPI(taskData: Partial<Task>): Promise<{ success: boolean; message: string; taskId?: string }> {
    try {
        // 기본값 로드
        const defaultValues = getDefaultValues();

        // 필수 필드 검증
        if (!taskData.name || !taskData.name.trim()) {
            return { success: false, message: '작업 이름은 필수입니다' };
        }

        // 새 작업/그룹 생성
        const newTask: Task = {
            id: taskData.id || generateUniqueId(),
            name: taskData.name.trim(),
            isGroup: taskData.isGroup || false,
            parentId: taskData.parentId || null,
            color: taskData.color || (taskData.isGroup ? defaultValues.groupColor : defaultValues.taskColor),
            description: taskData.description || '',
        };

        // 그룹이 아닌 경우 날짜 처리
        if (!newTask.isGroup) {
            if (taskData.start && taskData.end) {
                newTask.start = taskData.start;
                newTask.end = taskData.end;
            } else {
                // 기본 날짜 설정
                const startDate = defaultValues.useCurrentDateAsDefault
                    ? new Date()
                    : new Date(defaultValues.defaultStartDate || new Date());
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + (defaultValues.taskDuration - 1));

                newTask.start = formatDate(startDate);
                newTask.end = formatDate(endDate);
            }

            // 날짜 검증
            const startDate = new Date(newTask.start!);
            const endDate = new Date(newTask.end!);
            if (startDate > endDate) {
                return { success: false, message: '종료일은 시작일 이후여야 합니다' };
            }
        } else {
            // 그룹인 경우 collapse 상태 설정
            newTask.isCollapsed = taskData.isCollapsed !== undefined ? taskData.isCollapsed : false;
        }

        // 부모 검증
        if (newTask.parentId) {
            const parent = tasks.find(t => t.id === newTask.parentId);
            if (!parent) {
                return { success: false, message: `ID '${newTask.parentId}'인 부모 작업을 찾을 수 없음` };
            }
            if (!parent.isGroup) {
                return { success: false, message: '부모는 그룹이어야 합니다' };
            }
        }

        // ID 중복 검증
        if (tasks.find(t => t.id === newTask.id)) {
            return { success: false, message: `ID '${newTask.id}'인 작업이 이미 존재합니다` };
        }

        // 작업 추가
        tasks.push(newTask);

        // 저장 및 렌더링
        await saveTasksOrder();
        renderGantt();

        return {
            success: true,
            message: `${newTask.isGroup ? '그룹' : '작업'} '${newTask.name}' 추가 성공`,
            taskId: newTask.id
        };

    } catch (error) {
        console.error('API를 통한 작업 추가 오류:', error);
        return {
            success: false,
            message: `작업 추가 오류: ${(error as Error).message}`
        };
    }
}

/**
 * 여러 개의 작업을 한 번에 추가합니다.
 * 
 * @param tasksData - 추가할 작업 데이터 배열
 * @returns 전체 성공 여부, 요약 메시지, 각 작업별 결과
 * 
 * @example
 * const result = await ganttAPI.addMultipleTasks([
 *   { name: '작업 1', start: '2025-03-01', end: '2025-03-02' },
 *   { name: '작업 2', start: '2025-03-03', end: '2025-03-04' },
 *   { name: '그룹 1', isGroup: true }
 * ]);
 */
async function addMultipleTasksFromAPI(tasksData: Partial<Task>[]): Promise<{ success: boolean; message: string; results: Array<{ taskId?: string; success: boolean; message: string }> }> {
    const results: Array<{ taskId?: string; success: boolean; message: string }> = [];
    let successCount = 0;

    for (const taskData of tasksData) {
        const result = await addTaskFromAPI(taskData);
        results.push(result);
        if (result.success) successCount++;
    }

    return {
        success: successCount === tasksData.length,
        message: `${successCount}/${tasksData.length}개 작업 추가 성공`,
        results
    };
}

// 전역 API 노출
if (typeof window !== 'undefined') {
    /**
     * Gantt 차트 외부 API
     * 
     * @global
     * @namespace ganttAPI
     * 
     * @property {Function} addTask - 단일 작업 추가
     * @property {Function} addMultipleTasks - 여러 작업 한 번에 추가
     * @property {Function} getTasks - 모든 작업 조회
     * @property {Function} getTask - 특정 ID의 작업 조회
     * @property {Function} refresh - 화면 갱신
     */
    (window as any).ganttAPI = {
        addTask: addTaskFromAPI,
        addMultipleTasks: addMultipleTasksFromAPI,
        getTasks: () => tasks,
        getTask: (id: string) => tasks.find(t => t.id === id),
        refresh: () => renderGantt()
    };
}

// ============================================================================
// 🚀 초기화
// ============================================================================

// 페이지 로드 시 자동 백업 시스템 시작
if (typeof window !== 'undefined') {
    // DOM이 로드된 후 백업 시작
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startAutoBackup);
    } else {
        startAutoBackup();
    }

    // 전역 노출 (다른 모듈에서 접근 가능)
    (window as any).tasks = tasks;
    (window as any).loadTasksOrder = loadTasksOrder;
    (window as any).saveTasksOrder = saveTasksOrder;
}