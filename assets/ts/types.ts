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
 * Canvas 노트 인터페이스
 * 
 * Canvas 뷰에서 표시되는 개별 노트를 나타내는 데이터 구조입니다.
 */
interface CanvasNote {
    /** 노트의 고유 식별자 */
    id: string;
    
    /** 연결된 Task ID (선택적) */
    taskId?: string;
    
    /** 노트 제목 */
    title: string;
    
    /** 노트 내용 (마크다운 지원) */
    content: string;
    
    /** Canvas 상의 X 좌표 */
    x: number;
    
    /** Canvas 상의 Y 좌표 */
    y: number;
    
    /** 노트의 너비 */
    width: number;
    
    /** 노트의 높이 */
    height: number;
    
    /** 스크롤 오프셋 (선택적) */
    scrollOffset?: number;
    
    /** 수평 스크롤 오프셋 (선택적) */
    scrollOffsetX?: number;
    
    /** 개별 노트의 폰트 크기 배율 (선택적) */
    fontSize?: number;
    
    /** 생성 시간 (ISO 8601 형식, 선택적) */
    createdAt?: string;
    
    /** 수정 시간 (ISO 8601 형식, 선택적) */
    updatedAt?: string;
    
    /** 노트 색상 (선택적) */
    color?: string;
    
    /** 노트 배경색 (선택적) */
    bgColor?: string;
    
    /** Z-Index 값 (선택적) */
    zIndex?: number;
    
    /** 마크다운 렌더링 여부 (선택적) */
    isMarkdown?: boolean;
    
    /** 태그 목록 (선택적) */
    tags?: string[];
    
    /** 사용자 ID (선택적, 향후 다중 사용자 지원) */
    userId?: string;
    
    /** 프로젝트 ID (선택적, 향후 프로젝트별 분리) */
    projectId?: string;
}

/**
 * Canvas 연결선 인터페이스
 * 
 * Canvas 뷰에서 노트들 간의 연결 관계를 나타내는 데이터 구조입니다.
 */
interface CanvasConnection {
    /** 연결의 고유 ID (선택적) */
    id?: string | number;
    
    /** 연결의 시작 노트 ID */
    sourceId: string;
    
    /** 연결의 대상 노트 ID */
    targetId: string;
    
    /** 연결 타입 (선택적) */
    type?: 'dependency' | 'relation' | 'reference';
    
    /** 연결선 라벨 (선택적) */
    label?: string;
    
    /** 생성 시간 (ISO 8601 형식, 선택적) */
    createdAt?: string;
    
    /** 수정 시간 (ISO 8601 형식, 선택적) */
    updatedAt?: string;
}

/**
 * Canvas 요소 인터페이스
 * 
 * Canvas 뷰에서 텍스트, 도형 등의 요소를 나타내는 데이터 구조입니다.
 */
interface CanvasElement {
    /** 요소의 고유 ID */
    id: string;
    
    /** 요소 타입 */
    type: 'text' | 'rect' | 'circle' | 'line';
    
    /** X 좌표 */
    x: number;
    
    /** Y 좌표 */
    y: number;
    
    /** 너비 (rect, circle에 사용) */
    width?: number;
    
    /** 높이 (rect에 사용) */
    height?: number;
    
    /** 반지름 (circle에 사용) */
    radius?: number;
    
    /** 텍스트 내용 (text 타입에 사용) */
    text?: string;
    
    /** 폰트 크기 */
    fontSize?: number;
    
    /** 폰트 굵기 */
    fontWeight?: 'normal' | 'bold';
    
    /** 폰트 스타일 */
    fontStyle?: 'normal' | 'italic';
    
    /** 텍스트 장식 */
    textDecoration?: 'none' | 'underline';
    
    /** 채우기 색상 */
    fill?: string;
    
    /** 테두리 색상 */
    stroke?: string;
    
    /** 테두리 두께 */
    strokeWidth?: number;
    
    /** Z-Index */
    zIndex?: number;
    
    /** 생성 시간 */
    createdAt?: string;
    
    /** 수정 시간 */
    updatedAt?: string;
}

/**
 * 전역 함수 선언 (다른 모듈에서 사용되는 함수들)
 */
declare function initRealtimeSync(projectId: string): Promise<void>;
declare function broadcastTaskChange(eventType: 'created' | 'updated' | 'deleted' | 'reordered', data?: any): void;
declare function handleTaskDeletion(taskId: string): Promise<void>;
declare function syncTaskToCanvas(task: Task): Promise<void>;
declare function notifyCanvasUpdate(): void;
declare function loadTasksOrder(): Promise<void>;
declare function renderGantt(): void;
declare function renderCanvas(): void;