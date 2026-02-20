/**
 * 태그 사이드바 + 태그별 그룹핑 모듈
 *
 * 폴더 트리 형태의 태그 사이드바를 제공하고,
 * 태그를 기준으로 작업을 가상 그룹으로 재배치합니다.
 */

import type { Task } from './types';
import { state } from './config';
import { ROW_HEIGHT } from './config';
import { getAllProjectTags } from './tagInput';
import { renderGantt } from './render';
import { selectTasksByTag } from './tasks';
import { getChosung, isChosungOnly } from './searchEngine';
import {
    LS_KEY_TAG_SIDEBAR_OPEN,
    LS_KEY_TAG_GROUPING_ACTIVE,
    LS_KEY_SELECTED_TAG_PATH,
    LS_KEY_TAG_TREE_COLLAPSED,
    LS_KEY_TAG_SORT_MODE,
} from './constants';
import { saveTagWeightsDebounced } from './data';
import { recomputeGlobalPriorities } from './priority';

// ============================================================================
// 데이터 구조
// ============================================================================

/** 태그 트리 노드 */
export interface TagTreeNode {
    name: string;
    fullPath: string;
    children: TagTreeNode[];
    taskCount: number;
    isCollapsed: boolean;
}

/** 가상 태그 그룹 ID 접두사 */
const TAG_GROUP_PREFIX = '__tag_group_';
const UNTAGGED_GROUP_ID = '__tag_group___untagged';

// ============================================================================
// 태그 트리 빌드
// ============================================================================

/**
 * 모든 작업의 태그에서 계층적 트리를 빌드합니다.
 */
export function buildTagTree(tasks: Task[]): TagTreeNode[] {
    const roots: TagTreeNode[] = [];
    const nodeMap = new Map<string, TagTreeNode>();

    // 모든 고유 태그 수집
    const allTags = getAllProjectTags();

    // 각 태그를 트리에 삽입
    for (const tag of allTags) {
        const segments = tag.split('/');
        let currentPath = '';

        for (let i = 0; i < segments.length; i++) {
            const segment = segments[i];
            const parentPath = currentPath;
            currentPath = currentPath ? `${currentPath}/${segment}` : segment;

            if (!nodeMap.has(currentPath)) {
                const node: TagTreeNode = {
                    name: segment,
                    fullPath: currentPath,
                    children: [],
                    taskCount: 0,
                    isCollapsed: state.tagTreeCollapsedState[currentPath] ?? false,
                };
                nodeMap.set(currentPath, node);

                if (parentPath && nodeMap.has(parentPath)) {
                    nodeMap.get(parentPath)!.children.push(node);
                } else if (!parentPath) {
                    roots.push(node);
                }
            }
        }
    }

    // 각 노드의 작업 수 계산
    for (const task of tasks) {
        if (!task.tags || task.tags.length === 0) continue;
        for (const tag of task.tags) {
            // 이 태그와 모든 상위 태그의 카운트 증가
            const segments = tag.split('/');
            let path = '';
            for (const segment of segments) {
                path = path ? `${path}/${segment}` : segment;
                const node = nodeMap.get(path);
                if (node) node.taskCount++;
            }
        }
    }

    // 정렬 모드에 따라 트리 정렬
    sortTagTree(roots);

    return roots;
}

/**
 * 태그 트리를 현재 정렬 모드에 따라 재귀적으로 정렬합니다.
 */
function sortTagTree(nodes: TagTreeNode[]): void {
    if (state.tagSortMode === 'weight') {
        nodes.sort((a, b) => {
            const wA = state.tagWeights[a.fullPath] ?? 1;
            const wB = state.tagWeights[b.fullPath] ?? 1;
            if (wA !== wB) return wB - wA; // 가중치 내림차순
            return a.name.localeCompare(b.name);
        });
    } else {
        nodes.sort((a, b) => a.name.localeCompare(b.name));
    }
    for (const node of nodes) {
        if (node.children.length > 0) sortTagTree(node.children);
    }
}

// ============================================================================
// 태그 트리 검색/필터
// ============================================================================

interface TagFilterResult {
    filteredTree: TagTreeNode[];
    matchCount: number;
    matchPaths: Set<string>;
    ancestorPaths: Set<string>;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightTagMatch(text: string, query: string): string {
    const lower = text.toLowerCase();
    const q = query.toLowerCase().trim();
    const idx = lower.indexOf(q);
    if (idx >= 0) {
        return escapeHtml(text.slice(0, idx))
            + '<span class="tag-search-highlight">' + escapeHtml(text.slice(idx, idx + q.length)) + '</span>'
            + escapeHtml(text.slice(idx + q.length));
    }
    // 초성 매칭인 경우 전체 하이라이트
    return '<span class="tag-search-highlight">' + escapeHtml(text) + '</span>';
}

/**
 * 검색 쿼리로 태그 트리를 필터링합니다.
 * 매칭 노드 + 조상만 포함하는 새 트리를 반환합니다.
 */
export function filterTagTree(tree: TagTreeNode[], query: string): TagFilterResult {
    const q = query.toLowerCase().trim();
    if (!q) {
        return { filteredTree: tree, matchCount: 0, matchPaths: new Set(), ancestorPaths: new Set() };
    }

    const qIsChosung = isChosungOnly(q);
    const qChosung = qIsChosung ? q.replace(/\s/g, '') : '';

    const matchPaths = new Set<string>();
    const ancestorPaths = new Set<string>();

    // Phase 1: 매칭 노드 찾기
    function findMatches(nodes: TagTreeNode[]): void {
        for (const node of nodes) {
            const nameLower = node.name.toLowerCase();
            const pathLower = node.fullPath.toLowerCase();
            let isMatch = false;

            if (nameLower.includes(q)) {
                isMatch = true;
            } else if (pathLower.includes(q)) {
                isMatch = true;
            } else if (qIsChosung) {
                const nameChosung = getChosung(node.name).replace(/\s/g, '');
                if (nameChosung.includes(qChosung)) {
                    isMatch = true;
                }
            }

            if (isMatch) {
                matchPaths.add(node.fullPath);
                // 모든 조상 마킹
                const segments = node.fullPath.split('/');
                let ancestorPath = '';
                for (let i = 0; i < segments.length - 1; i++) {
                    ancestorPath = ancestorPath ? `${ancestorPath}/${segments[i]}` : segments[i];
                    ancestorPaths.add(ancestorPath);
                }
            }

            if (node.children.length > 0) {
                findMatches(node.children);
            }
        }
    }

    findMatches(tree);

    // 직접 매칭인 것은 조상에서 제거
    for (const p of matchPaths) {
        ancestorPaths.delete(p);
    }

    const visiblePaths = new Set([...matchPaths, ...ancestorPaths]);

    // Phase 2: 필터 트리 빌드 (가시적 노드만, 강제 펼침)
    function buildFiltered(nodes: TagTreeNode[]): TagTreeNode[] {
        const result: TagTreeNode[] = [];
        for (const node of nodes) {
            if (!visiblePaths.has(node.fullPath)) continue;
            const filteredChildren = node.children.length > 0 ? buildFiltered(node.children) : [];
            result.push({
                ...node,
                children: filteredChildren,
                isCollapsed: false,
            });
        }
        return result;
    }

    const filteredTree = buildFiltered(tree);
    return { filteredTree, matchCount: matchPaths.size, matchPaths, ancestorPaths };
}

// ============================================================================
// 태그별 그룹핑 — 핵심 재배치 함수
// ============================================================================

/**
 * 태그를 기준으로 작업을 가상 그룹으로 재배치합니다.
 * renderGantt()에서 reorderTasksForHierarchy 대신 호출됩니다.
 */
export function reorderTasksForTagGrouping(
    tasks: Task[],
    selectedTagPath: string | null
): Task[] {
    const result: Task[] = [];

    // 태그 → 작업 맵 생성
    const tagTasksMap = new Map<string, Task[]>();
    const untaggedTasks: Task[] = [];

    for (const task of tasks) {
        // 가상 그룹은 건너뜀
        if (task.id.startsWith(TAG_GROUP_PREFIX)) continue;

        if (!task.tags || task.tags.length === 0) {
            untaggedTasks.push(task);
            continue;
        }

        for (const tag of task.tags) {
            // 선택된 태그 경로가 있으면 해당 경로로 시작하는 태그만
            if (selectedTagPath && !tag.startsWith(selectedTagPath)) continue;

            if (!tagTasksMap.has(tag)) {
                tagTasksMap.set(tag, []);
            }
            tagTasksMap.get(tag)!.push(task);
        }
    }

    // 태그 정렬: 가중치 내림차순 (동률 시 알파벳순)
    const sortedTags = Array.from(tagTasksMap.keys()).sort((a, b) => {
        const weightA = state.tagWeights[a] ?? 1;
        const weightB = state.tagWeights[b] ?? 1;
        if (weightA !== weightB) return weightB - weightA;
        return a.localeCompare(b);
    });

    // 각 태그에 대해 가상 그룹 + 자식 작업 배치
    for (const tag of sortedTags) {
        const groupTasks = tagTasksMap.get(tag)!;
        const isCollapsed = state.tagTreeCollapsedState[tag] ?? false;

        // 태그 내 작업을 tagPriorities 기준으로 정렬
        groupTasks.sort((a, b) => {
            const rankA = a.tagPriorities?.[tag] ?? Infinity;
            const rankB = b.tagPriorities?.[tag] ?? Infinity;
            return rankA - rankB;
        });

        // 그룹 날짜 범위 계산
        let minStart: string | undefined;
        let maxEnd: string | undefined;
        for (const t of groupTasks) {
            if (t.start && (!minStart || t.start < minStart)) minStart = t.start;
            if (t.end && (!maxEnd || t.end > maxEnd)) maxEnd = t.end;
        }

        // 가상 그룹 헤더
        const displayName = tag.split('/').join(' / ');
        const virtualGroup: Task = {
            id: TAG_GROUP_PREFIX + tag,
            name: `${displayName}`,
            isGroup: true,
            parentId: null,
            color: '#2196F3',
            isCollapsed: isCollapsed,
            start: minStart,
            end: maxEnd,
            tags: [tag],
        };

        result.push(virtualGroup);

        // 접혀있지 않으면 자식 작업 추가
        if (!isCollapsed) {
            for (const task of groupTasks) {
                // parentId를 가상 그룹으로 설정 (depth 계산용)
                result.push({
                    ...task,
                    parentId: virtualGroup.id,
                });
            }
        }
    }

    // 선택된 태그가 없거나, 미분류 표시가 필요한 경우
    if (!selectedTagPath && untaggedTasks.length > 0) {
        const isCollapsed = state.tagTreeCollapsedState['__untagged'] ?? false;

        let minStart: string | undefined;
        let maxEnd: string | undefined;
        for (const t of untaggedTasks) {
            if (t.start && (!minStart || t.start < minStart)) minStart = t.start;
            if (t.end && (!maxEnd || t.end > maxEnd)) maxEnd = t.end;
        }

        const untaggedGroup: Task = {
            id: UNTAGGED_GROUP_ID,
            name: '미분류',
            isGroup: true,
            parentId: null,
            color: '#9E9E9E',
            isCollapsed: isCollapsed,
            start: minStart,
            end: maxEnd,
            tags: [],
        };

        result.push(untaggedGroup);

        if (!isCollapsed) {
            for (const task of untaggedTasks) {
                result.push({
                    ...task,
                    parentId: UNTAGGED_GROUP_ID,
                });
            }
        }
    }

    return result;
}

/**
 * 가상 태그 그룹인지 확인합니다.
 */
export function isVirtualTagGroup(taskId: string): boolean {
    return taskId.startsWith(TAG_GROUP_PREFIX);
}

// ============================================================================
// 사이드바 UI
// ============================================================================

/**
 * 태그 사이드바를 토글합니다.
 */
export function toggleTagSidebar(): void {
    state.isTagSidebarOpen = !state.isTagSidebarOpen;

    const panel = document.getElementById('tagSidebarPanel');
    if (panel) {
        panel.style.display = state.isTagSidebarOpen ? 'flex' : 'none';
    }

    // 버튼 상태 업데이트
    const btn = document.getElementById('toggleTagSidebarBtn');
    if (btn) {
        btn.textContent = state.isTagSidebarOpen ? '🏷️ 태그 ✓' : '🏷️ 태그';
    }

    if (state.isTagSidebarOpen) {
        renderTagSidebar();
    }

    saveTagSidebarState();
}

/**
 * 태그 선택 → 태그 그룹핑 모드 활성화
 */
export function selectTag(fullPath: string | null): void {
    state.isTagGroupingActive = true;
    state.selectedTagPath = fullPath;

    // UI 업데이트
    const clearBtn = document.getElementById('tagSidebarClearBtn');
    const allBtn = document.getElementById('tagSidebarAllBtn');
    if (clearBtn) clearBtn.style.display = '';
    if (allBtn) allBtn.classList.toggle('active', fullPath === null);

    renderTagSidebar();
    saveTagSidebarState();
    renderGantt();
}

/**
 * 태그 그룹핑 해제
 */
export function clearTagGrouping(): void {
    state.isTagGroupingActive = false;
    state.selectedTagPath = null;

    const clearBtn = document.getElementById('tagSidebarClearBtn');
    const allBtn = document.getElementById('tagSidebarAllBtn');
    if (clearBtn) clearBtn.style.display = 'none';
    if (allBtn) allBtn.classList.remove('active');

    renderTagSidebar();
    saveTagSidebarState();
    renderGantt();
}

/**
 * 태그 트리 노드의 접힘 상태를 토글합니다.
 */
function toggleTagTreeNode(fullPath: string): void {
    state.tagTreeCollapsedState[fullPath] = !state.tagTreeCollapsedState[fullPath];
    renderTagSidebar();
    saveTagSidebarState();

    // 태그 그룹핑이 활성화된 경우 다시 렌더링
    if (state.isTagGroupingActive) {
        renderGantt();
    }
}

/**
 * 사이드바 트리를 렌더링합니다.
 */
export function renderTagSidebar(): void {
    const treeContainer = document.getElementById('tagSidebarTree');
    if (!treeContainer) return;

    let tree = buildTagTree(state.tasks);

    if (tree.length === 0) {
        treeContainer.innerHTML = '<div class="tag-sidebar-empty">태그가 없습니다.<br>작업 편집에서 태그를 추가하세요.</div>';
        updateTagSearchStatus(-1);
        return;
    }

    let matchPaths: Set<string> | null = null;
    let ancestorPaths: Set<string> | null = null;

    const query = state.tagSearchQuery;
    if (query) {
        const result = filterTagTree(tree, query);
        tree = result.filteredTree;
        matchPaths = result.matchPaths;
        ancestorPaths = result.ancestorPaths;
        updateTagSearchStatus(result.matchCount);

        if (result.matchCount === 0) {
            treeContainer.innerHTML = '<div class="tag-sidebar-empty">일치하는 태그가 없습니다.</div>';
            return;
        }
    } else {
        updateTagSearchStatus(-1);
    }

    treeContainer.innerHTML = '';
    renderTreeNodes(treeContainer, tree, 0, query, matchPaths, ancestorPaths);
}

/**
 * 트리 노드를 재귀적으로 렌더링합니다.
 */
function renderTreeNodes(
    container: HTMLElement,
    nodes: TagTreeNode[],
    depth: number,
    searchQuery?: string,
    matchPaths?: Set<string> | null,
    ancestorPaths?: Set<string> | null
): void {
    for (const node of nodes) {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'tag-tree-node';

        // 노드 컨텐츠
        const contentEl = document.createElement('div');
        contentEl.className = 'tag-tree-node-content';
        contentEl.style.paddingLeft = (12 + depth * 16) + 'px';

        // 선택 상태
        if (state.isTagGroupingActive && state.selectedTagPath === node.fullPath) {
            contentEl.classList.add('selected');
        }

        // 검색 매칭/조상 상태
        if (matchPaths && matchPaths.has(node.fullPath)) {
            contentEl.classList.add('search-match');
        } else if (ancestorPaths && ancestorPaths.has(node.fullPath)) {
            contentEl.classList.add('search-ancestor');
        }

        // 토글 아이콘 (자식이 있을 때만)
        const toggleEl = document.createElement('span');
        toggleEl.className = 'tag-tree-toggle';
        if (node.children.length > 0) {
            toggleEl.textContent = node.isCollapsed ? '▶' : '▼';
            toggleEl.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleTagTreeNode(node.fullPath);
            });
        } else {
            toggleEl.textContent = '';
        }
        contentEl.appendChild(toggleEl);

        // 폴더 아이콘
        const iconEl = document.createElement('span');
        iconEl.className = 'tag-tree-icon';
        iconEl.textContent = node.children.length > 0 ? '📁' : '🏷️';
        contentEl.appendChild(iconEl);

        // 라벨 (검색 시 하이라이트)
        const labelEl = document.createElement('span');
        labelEl.className = 'tag-tree-label';
        if (searchQuery && matchPaths?.has(node.fullPath)) {
            labelEl.innerHTML = highlightTagMatch(node.name, searchQuery);
        } else {
            labelEl.textContent = node.name;
        }
        contentEl.appendChild(labelEl);

        // 카운트
        const countEl = document.createElement('span');
        countEl.className = 'tag-tree-count';
        countEl.textContent = String(node.taskCount);
        contentEl.appendChild(countEl);

        // 가중치 배지
        const weightVal = state.tagWeights[node.fullPath] ?? 1;
        const weightEl = document.createElement('span');
        weightEl.className = 'tag-tree-weight';
        weightEl.textContent = `W${weightVal}`;
        weightEl.title = '태그 가중치 (클릭하여 편집)';
        if (weightVal > 1) {
            weightEl.classList.add('tag-tree-weight-high');
        }
        weightEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.max = '100';
            input.value = String(weightVal);
            input.className = 'tag-weight-input';
            weightEl.replaceWith(input);
            input.focus();
            input.select();

            const commit = () => {
                const newWeight = Math.max(0, Math.min(100, parseInt(input.value) || 1));
                state.tagWeights[node.fullPath] = newWeight;
                saveTagWeightsDebounced();
                recomputeGlobalPriorities();
                renderTagSidebar();
                if (state.isTagGroupingActive) renderGantt();
            };

            input.addEventListener('blur', commit);
            input.addEventListener('keydown', (ke) => {
                if (ke.key === 'Enter') { ke.preventDefault(); commit(); }
                if (ke.key === 'Escape') { ke.preventDefault(); renderTagSidebar(); }
            });
        });
        contentEl.appendChild(weightEl);

        // 노드 클릭 → Ctrl+Click이면 해당 태그 작업 일괄 선택, 일반 클릭이면 태그 그룹핑
        contentEl.addEventListener('click', (e: MouseEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                selectTasksByTag(node.fullPath);
                return;
            }
            selectTag(node.fullPath);
        });

        nodeEl.appendChild(contentEl);

        // 자식 노드 (검색 중에는 강제 펼침)
        if (node.children.length > 0) {
            const collapsed = searchQuery ? false : node.isCollapsed;
            const childrenEl = document.createElement('div');
            childrenEl.className = `tag-tree-children${collapsed ? ' collapsed' : ''}`;
            renderTreeNodes(childrenEl, node.children, depth + 1, searchQuery, matchPaths, ancestorPaths);
            nodeEl.appendChild(childrenEl);
        }

        container.appendChild(nodeEl);
    }
}

// ============================================================================
// 태그 필터 UI (항상 보이는 컴팩트 입력)
// ============================================================================

let tagSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const TAG_SEARCH_DEBOUNCE_MS = 100;

function clearTagFilter(): void {
    const filterInput = document.getElementById('tagSidebarFilterInput') as HTMLInputElement;
    const filterClear = document.getElementById('tagSidebarFilterClear');
    const filterContainer = document.getElementById('tagSidebarFilter');

    if (filterInput) filterInput.value = '';
    if (filterClear) filterClear.style.display = 'none';
    if (filterContainer) filterContainer.classList.remove('has-query');
    state.tagSearchQuery = '';
    renderTagSidebar();
}

function updateTagSearchStatus(matchCount: number): void {
    const countEl = document.getElementById('tagSidebarFilterCount');
    const allBtn = document.getElementById('tagSidebarAllBtn');
    const clearBtn = document.getElementById('tagSidebarClearBtn');

    if (!countEl) return;

    if (matchCount >= 0) {
        // 필터 중: 액션 버튼 숨기고 카운트 표시
        if (allBtn) allBtn.style.display = 'none';
        if (clearBtn) clearBtn.style.display = 'none';
        countEl.style.display = '';
        countEl.textContent = `${matchCount}건 일치`;
    } else {
        // 필터 아님: 액션 버튼 복원, 카운트 숨김
        if (allBtn) allBtn.style.display = '';
        if (clearBtn) clearBtn.style.display = state.isTagGroupingActive ? '' : 'none';
        countEl.style.display = 'none';
    }
}

// ============================================================================
// localStorage 영속화
// ============================================================================

export function saveTagSidebarState(): void {
    localStorage.setItem(LS_KEY_TAG_SIDEBAR_OPEN, JSON.stringify(state.isTagSidebarOpen));
    localStorage.setItem(LS_KEY_TAG_GROUPING_ACTIVE, JSON.stringify(state.isTagGroupingActive));
    if (state.selectedTagPath !== null) {
        localStorage.setItem(LS_KEY_SELECTED_TAG_PATH, state.selectedTagPath);
    } else {
        localStorage.removeItem(LS_KEY_SELECTED_TAG_PATH);
    }
    localStorage.setItem(LS_KEY_TAG_TREE_COLLAPSED, JSON.stringify(state.tagTreeCollapsedState));
}

export function loadTagSidebarState(): void {
    try {
        const sidebarOpen = localStorage.getItem(LS_KEY_TAG_SIDEBAR_OPEN);
        if (sidebarOpen !== null) {
            state.isTagSidebarOpen = JSON.parse(sidebarOpen);
        }

        const groupingActive = localStorage.getItem(LS_KEY_TAG_GROUPING_ACTIVE);
        if (groupingActive !== null) {
            state.isTagGroupingActive = JSON.parse(groupingActive);
        }

        const selectedPath = localStorage.getItem(LS_KEY_SELECTED_TAG_PATH);
        state.selectedTagPath = selectedPath;

        const collapsed = localStorage.getItem(LS_KEY_TAG_TREE_COLLAPSED);
        if (collapsed) {
            state.tagTreeCollapsedState = JSON.parse(collapsed);
        }
        const sortMode = localStorage.getItem(LS_KEY_TAG_SORT_MODE);
        if (sortMode === 'alpha' || sortMode === 'weight') {
            state.tagSortMode = sortMode;
        }
    } catch (e) {
        console.warn('[TagSidebar] Failed to load state:', e);
    }

    // UI 반영
    updateTagSortToggleBtn();
    const panel = document.getElementById('tagSidebarPanel');
    if (panel) {
        panel.style.display = state.isTagSidebarOpen ? 'flex' : 'none';
    }

    const btn = document.getElementById('toggleTagSidebarBtn');
    if (btn) {
        btn.textContent = state.isTagSidebarOpen ? '🏷️ 태그 ✓' : '🏷️ 태그';
    }

    const clearBtn = document.getElementById('tagSidebarClearBtn');
    if (clearBtn) {
        clearBtn.style.display = state.isTagGroupingActive ? '' : 'none';
    }

    const allBtn = document.getElementById('tagSidebarAllBtn');
    if (allBtn && state.isTagGroupingActive && state.selectedTagPath === null) {
        allBtn.classList.add('active');
    }
}

// ============================================================================
// 정렬 토글 UI
// ============================================================================

function updateTagSortToggleBtn(): void {
    const btn = document.getElementById('tagSortToggleBtn');
    if (!btn) return;
    if (state.tagSortMode === 'weight') {
        btn.textContent = 'W↓';
        btn.title = '가중치순 (클릭: 알파벳순)';
        btn.classList.add('active');
    } else {
        btn.textContent = 'A→Z';
        btn.title = '알파벳순 (클릭: 가중치순)';
        btn.classList.remove('active');
    }
}

// ============================================================================
// 초기화
// ============================================================================

export function initTagSidebar(): void {
    // 닫기 버튼
    document.getElementById('tagSidebarCloseBtn')?.addEventListener('click', () => {
        clearTagFilter();
        state.isTagSidebarOpen = false;
        const panel = document.getElementById('tagSidebarPanel');
        if (panel) panel.style.display = 'none';
        const btn = document.getElementById('toggleTagSidebarBtn');
        if (btn) btn.textContent = '🏷️ 태그';
        saveTagSidebarState();
    });

    // 전체 태그 버튼
    document.getElementById('tagSidebarAllBtn')?.addEventListener('click', () => {
        selectTag(null);
    });

    // 해제 버튼
    document.getElementById('tagSidebarClearBtn')?.addEventListener('click', () => {
        clearTagGrouping();
    });

    // 정렬 모드 토글 버튼
    document.getElementById('tagSortToggleBtn')?.addEventListener('click', () => {
        state.tagSortMode = state.tagSortMode === 'alpha' ? 'weight' : 'alpha';
        localStorage.setItem(LS_KEY_TAG_SORT_MODE, state.tagSortMode);
        updateTagSortToggleBtn();
        renderTagSidebar();
        if (state.isTagGroupingActive) renderGantt();
    });

    // 필터 입력 (항상 보이는 컴팩트 입력)
    const filterInput = document.getElementById('tagSidebarFilterInput') as HTMLInputElement;
    const filterClear = document.getElementById('tagSidebarFilterClear');
    const filterContainer = document.getElementById('tagSidebarFilter');

    filterInput?.addEventListener('input', () => {
        if (tagSearchDebounceTimer) clearTimeout(tagSearchDebounceTimer);
        tagSearchDebounceTimer = setTimeout(() => {
            state.tagSearchQuery = filterInput.value.trim();

            // clear 버튼 표시/숨김
            if (filterClear) {
                filterClear.style.display = state.tagSearchQuery ? '' : 'none';
            }
            // has-query 클래스 토글
            if (filterContainer) {
                filterContainer.classList.toggle('has-query', !!state.tagSearchQuery);
            }

            renderTagSidebar();
        }, TAG_SEARCH_DEBOUNCE_MS);
    });

    // ESC로 필터 해제
    filterInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (filterInput.value) {
                clearTagFilter();
            } else {
                filterInput.blur();
            }
        }
    });

    // clear 버튼
    filterClear?.addEventListener('click', () => {
        clearTagFilter();
        filterInput?.focus();
    });

    // 사이드바가 열려있으면 트리 렌더링
    if (state.isTagSidebarOpen) {
        renderTagSidebar();
    }
}
