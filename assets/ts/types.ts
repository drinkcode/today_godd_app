/**
 * 간트 차트 애플리케이션의 타입 정의
 * 
 * 이 파일은 전체 애플리케이션에서 사용되는 핵심 타입들을 정의합니다.
 */

/**
 * 작업(Task) 인터페이스
 * 
 * 간트 차트의 개별 작업 또는 그룹을 나타내는 핵심 데이터 구조입니다.
 */
interface Task {
    /** 작업의 고유 식별자 */
    id: string;
    
    /** 작업 이름 */
    name: string;
    
    /** 그룹 여부 (true: 그룹, false: 일반 작업) */
    isGroup: boolean;
    
    /** 부모 작업의 ID (최상위 작업의 경우 null) */
    parentId: string | null;
    
    /** 작업 색상 (HEX 형식) */
    color: string;
    
    /** 그룹 접힘 상태 (그룹에만 적용) */
    isCollapsed?: boolean;
    
    /** 시작일 (YYYY-MM-DD 형식, 선택적) */
    start?: string;
    
    /** 종료일 (YYYY-MM-DD 형식, 선택적) */
    end?: string;
    
    /** 작업 설명 (마크다운 지원) */
    description?: string;

    /** 항상 오늘 날짜로 고정할지 여부 */
    pinToToday?: boolean;

    /** 최상단에 고정할지 여부 */
    pinToTop?: boolean;
}

/**
 * 기본값 설정 인터페이스
 * 
 * 새 작업 또는 그룹 생성 시 사용되는 기본 설정값들을 정의합니다.
 */
interface DefaultValues {
    /** 새 작업의 기본 기간 (일 단위) */
    taskDuration: number;
    
    /** 새 작업의 기본 색상 */
    taskColor: string;
    
    /** 새 그룹의 기본 색상 */
    groupColor: string;
    
    /** 현재 날짜를 기본 시작일로 사용할지 여부 */
    useCurrentDateAsDefault: boolean;
    
    /** 커스텀 기본 시작일 (useCurrentDateAsDefault가 false일 때 사용) */
    defaultStartDate?: string;
}

/**
 * 작업 이동 경계 인터페이스
 * 
 * 드래그 앤 드롭 시 작업이 이동할 수 있는 범위를 제한합니다.
 * 계층 구조를 유지하기 위해 사용됩니다.
 */
interface TaskMovementBoundaries {
    /** 최소 드롭 가능 인덱스 */
    minDropIndex: number;
    
    /** 최대 드롭 가능 인덱스 */
    maxDropIndex: number;
}

/**
 * 작업 블록 인터페이스
 * 
 * 렌더링 시 작업과 해당 인덱스를 함께 관리하기 위한 헬퍼 타입입니다.
 */
interface TaskBlock {
    /** 작업 객체 */
    task: Task;
    
    /** 작업의 현재 인덱스 */
    index: number;
}

/**
 * 전역 함수 선언 (다른 모듈에서 사용되는 함수들)
 */
declare function initRealtimeSync(projectId: string): Promise<void>;
declare function broadcastTaskChange(eventType: 'created' | 'updated' | 'deleted' | 'reordered', data?: any): void;
declare function handleTaskDeletion(taskId: string): Promise<void>;
declare function loadTasksOrder(): Promise<void>;
declare function renderGantt(): void;