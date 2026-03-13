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
export interface Task {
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

    /** 계층적 태그 (예: 'dev/frontend', 'design/ui/color') */
    tags?: string[];

    /** 태그별 우선순위 순위 (태그경로 → 0-based 순위, 작을수록 높은 우선순위) */
    tagPriorities?: Record<string, number>;

    /** 담당 멤버 ID */
    assigneeMemberId?: number | null;
}

/**
 * 프로젝트 멤버 인터페이스
 */
export interface Member {
    id: number;
    name: string;
    color: string;
    role: 'owner' | 'editor' | 'viewer';
    tokenPrefix: string;
    lastAccessedAt?: string;
    createdAt: string;
}

/**
 * 기본값 설정 인터페이스
 *
 * 새 작업 또는 그룹 생성 시 사용되는 기본 설정값들을 정의합니다.
 */
export interface DefaultValues {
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

    /** 타임라인 날짜 칸 너비 (픽셀, 20~100) */
    dayWidth?: number;
}

/**
 * 작업 이동 경계 인터페이스
 *
 * 드래그 앤 드롭 시 작업이 이동할 수 있는 범위를 제한합니다.
 * 계층 구조를 유지하기 위해 사용됩니다.
 */
export interface TaskMovementBoundaries {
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
export interface TaskBlock {
    /** 작업 객체 */
    task: Task;

    /** 작업의 현재 인덱스 */
    index: number;
}

/**
 * 뷰 모드 타입
 *
 * 간트 차트의 표시 방식을 정의합니다.
 */
export type ViewMode = 'timeline' | 'calendar' | 'editor';

/**
 * 우선순위 정렬 모드
 */
export type PrioritySortMode = 'default' | 'priority';

/**
 * 태그 사이드바 정렬 모드
 */
export type TagSortMode = 'alpha' | 'weight';

/**
 * 캘린더 뷰 설정 인터페이스
 *
 * 캘린더 뷰 관련 설정값들을 정의합니다.
 */
export interface CalendarViewSettings {
    /** 작업 카드 높이 (픽셀) */
    cardHeight: number;
    /** 작업 카드 간격 (픽셀) */
    cardMargin: number;
    /** 날짜 컬럼 최소 높이 (픽셀) */
    columnMinHeight: number;
    /** 작업명 최대 표시 길이 */
    maxTaskNameLength: number;
}

/**
 * 애플리케이션 상태 인터페이스
 *
 * 전체 애플리케이션의 상태를 중앙 집중적으로 관리합니다.
 */
export interface AppState {
    /* ===== 렌더링 상태 ===== */
    /** 렌더링 함수 호출 횟수 (디버깅용) */
    renderCallCount: number;
    /** 현재 렌더링 진행 중 여부 (중복 방지) */
    isRendering: boolean;

    /* ===== 뷰 모드 ===== */
    /** 현재 뷰 모드 (timeline: 기본 간트뷰, calendar: 날짜별 스택뷰) */
    viewMode: ViewMode;
    /** 캘린더 뷰 설정 */
    calendarViewSettings: CalendarViewSettings;

    /* ===== 타임라인 범위 ===== */
    /** 타임라인 시작 날짜 */
    timelineStartDate: Date;
    /** 타임라인 종료 날짜 */
    timelineEndDate: Date;
    /** 현재 타임라인 범위 내 모든 날짜 (캐시) */
    datesInRange: Date[];

    /* ===== 선택 상태 ===== */
    /** 현재 선택된 작업 ID 집합 (다중 선택) */
    selectedTaskIds: Set<string>;
    /** 마지막으로 선택된 작업 ID (Shift 범위 선택 기준점) */
    lastSelectedTaskId: string | null;

    /* ===== UI 표시 설정 ===== */
    /** 작업 이름을 막대 외부에 표시할지 여부 */
    taskNameOutsideBar: boolean;
    /** 그룹 색상을 하위 작업에도 적용할지 여부 */
    useGroupColorForChildTasks: boolean;

    /* ===== 베이스라인 기능 ===== */
    /** 베이스라인 모드 활성화 여부 */
    isBaselineMode: boolean;
    /** 베이스라인 X축 위치 (픽셀) */
    baselinePosition: number | null;
    /** 베이스라인이 설정된 작업 ID */
    baselineTaskId: string | null;

    /* ===== 편집 권한 ===== */
    /** 편집 잠금 상태 */
    isEditLocked: boolean;

    /* ===== 데이터 ===== */
    /** 모든 작업/그룹 데이터 */
    tasks: Task[];

    /* ===== 가상 스크롤 ===== */
    /** 계층 구조에 따라 재정렬된 작업 */
    allTasksReordered: Task[];
    /** 필터링된 가시적 작업 캐시 */
    visibleTasksCache: Task[];
    /** 현재 보이는 작업 시작 인덱스 */
    visibleTasksStartIndex: number;
    /** 현재 보이는 작업 끝 인덱스 */
    visibleTasksEndIndex: number;

    /* ===== 태그 사이드바 ===== */
    /** 태그 사이드바 표시 여부 */
    isTagSidebarOpen: boolean;
    /** 태그 그룹핑 모드 활성화 여부 */
    isTagGroupingActive: boolean;
    /** 현재 선택된 태그 경로 (null = 전체 태그 보기) */
    selectedTagPath: string | null;
    /** 태그 트리 노드의 접힘 상태 (fullPath → isCollapsed) */
    tagTreeCollapsedState: Record<string, boolean>;

    /* ===== 검색 및 필터 ===== */
    /** 현재 검색 쿼리 ('' = 비활성) */
    searchQuery: string;
    /** Filter Bar 표시 여부 */
    isFilterBarOpen: boolean;
    /** 선택된 색상 필터 HEX Set (빈 Set = 전체) */
    colorFilter: Set<string>;
    /** 태그 사이드바 검색 쿼리 ('' = 비활성) */
    tagSearchQuery: string;

    /* ===== 우선순위 시스템 ===== */
    /** 태그 가중치 캐시 (태그경로 → 가중치) */
    tagWeights: Record<string, number>;
    /** 우선순위 정렬 모드 */
    prioritySortMode: PrioritySortMode;
    /** 글로벌 우선순위 점수 캐시 (taskId → 점수) */
    globalPriorityCache: Map<string, number>;
    /** 태그 사이드바 정렬 모드 */
    tagSortMode: TagSortMode;

    /* ===== 멤버 시스템 ===== */
    /** 현재 프로젝트의 멤버 목록 */
    projectMembers: Member[];
    /** 현재 접속한 멤버 정보 (null = 프로젝트 오너/비멤버) */
    currentMember: Member | null;
}

/**
 * Context Recall 매칭 결과 인터페이스
 */
export interface RecallResult {
    /** 매칭된 태스크 ID */
    taskId: string;
    /** 매칭된 태스크 이름 */
    taskName: string;
    /** 매칭된 문장/문구 (최대 100자) */
    snippet: string;
    /** 정규화 점수 (0-1) */
    score: number;
    /** 매칭 타입 */
    matchType: 'keyword' | 'tag-bridge' | 'cooccurrence' | 'synonym';
    /** 매칭된 토큰들 */
    matchedTokens: string[];
}

/**
 * Context Recall 상태 인터페이스
 */
export interface ContextRecallState {
    /** 역 인덱스: 토큰 → Set<taskId> */
    tokenIndex: Map<string, Set<string>>;
    /** 동시출현 행렬: "tokenA|tokenB" → count */
    cooccurrence: Map<string, number>;
    /** 유의어 사전: 대표어 → Set<동의어> */
    synonyms: Map<string, Set<string>>;
    /** 태그 → Set<taskId> */
    tagIndex: Map<string, Set<string>>;
    /** 태스크별 토큰 캐시: taskId → tokens[] */
    taskTokens: Map<string, string[]>;
    /** 태스크별 문장 캐시: taskId → sentences[] */
    taskSentences: Map<string, string[]>;
}

/**
 * 선언형 유효성 검증 규칙 인터페이스
 *
 * 데이터 검증 로직을 선언적으로 정의합니다.
 * test가 false를 반환하면 검증 실패이며, fix가 있으면 자동 수정합니다.
 */
export interface ValidationRule<T> {
    /** 규칙 이름 (디버깅용) */
    name: string;
    /** 검증 함수: true면 통과, false면 실패 */
    test: (value: T, context?: Map<string, T>) => boolean;
    /** 실패 시 표시할 메시지 */
    message: string;
    /** 심각도: error면 제거, warning이면 수정 시도 */
    severity: 'error' | 'warning';
    /** 자동 수정 함수 (warning일 때만 사용) */
    fix?: (value: T, context?: Map<string, T>) => T;
}

/**
 * 키보드 단축키 선언 인터페이스
 *
 * 키보드 이벤트를 선언적으로 정의합니다.
 */
export interface KeyboardShortcut {
    /** 키 이름 (KeyboardEvent.key - 예: 'a', 'Enter', 'Escape') */
    key: string;
    /** Ctrl/Cmd 키 필요 여부 */
    ctrl?: boolean;
    /** Shift 키 필요 여부 */
    shift?: boolean;
    /** 단축키 설명 (사용자에게 표시) */
    description: string;
    /** 실행할 핸들러 함수 */
    handler: (e: KeyboardEvent) => void;
    /** 활성화 조건 함수 (false를 반환하면 단축키 무시) */
    when?: () => boolean;
}

/**
 * 버튼 이벤트 바인딩 인터페이스
 *
 * DOM 요소와 이벤트 리스너를 선언적으로 연결합니다.
 */
export interface ButtonBinding {
    /** 대상 요소의 ID 속성값 */
    elementId: string;
    /** 이벤트 타입 (click, change, input 등) */
    event: string;
    /** 이벤트 핸들러 함수 */
    handler: (e: Event) => void;
    /** 바인딩 설명 (디버깅 및 문서화용) */
    description?: string;
}

/**
 * DOM 요소 설정 인터페이스 (선언형 DOM 생성용)
 *
 * createElement 함수에서 사용되며, 객체 형태로 DOM 요소를 정의합니다.
 */
export interface ElementConfig {
    /** HTML 태그 이름 (div, span, button 등) */
    tag: string;
    /** CSS 클래스명 */
    className?: string;
    /** 인라인 스타일 */
    style?: Partial<CSSStyleDeclaration>;
    /** HTML 속성 (id, title 등) */
    attrs?: Record<string, string>;
    /** data-* 속성 */
    dataset?: Record<string, string>;
    /** 텍스트 콘텐츠 */
    text?: string;
    /** HTML 콘텐츠 */
    html?: string;
    /** 자식 요소 배열 */
    children?: ElementConfig[];
}
