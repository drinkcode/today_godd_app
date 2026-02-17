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
import {
    LS_KEY_TAG_SIDEBAR_OPEN,
    LS_KEY_TAG_GROUPING_ACTIVE,
    LS_KEY_SELECTED_TAG_PATH,
    LS_KEY_TAG_TREE_COLLAPSED,
} from './constants';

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

    return roots;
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

    // 태그 정렬
    const sortedTags = Array.from(tagTasksMap.keys()).sort();

    // 각 태그에 대해 가상 그룹 + 자식 작업 배치
    for (const tag of sortedTags) {
        const groupTasks = tagTasksMap.get(tag)!;
        const isCollapsed = state.tagTreeCollapsedState[tag] ?? false;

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

    const tree = buildTagTree(state.tasks);

    if (tree.length === 0) {
        treeContainer.innerHTML = '<div class="tag-sidebar-empty">태그가 없습니다.<br>작업 편집에서 태그를 추가하세요.</div>';
        return;
    }

    treeContainer.innerHTML = '';
    renderTreeNodes(treeContainer, tree, 0);
}

/**
 * 트리 노드를 재귀적으로 렌더링합니다.
 */
function renderTreeNodes(container: HTMLElement, nodes: TagTreeNode[], depth: number): void {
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

        // 라벨
        const labelEl = document.createElement('span');
        labelEl.className = 'tag-tree-label';
        labelEl.textContent = node.name;
        contentEl.appendChild(labelEl);

        // 카운트
        const countEl = document.createElement('span');
        countEl.className = 'tag-tree-count';
        countEl.textContent = String(node.taskCount);
        contentEl.appendChild(countEl);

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

        // 자식 노드
        if (node.children.length > 0) {
            const childrenEl = document.createElement('div');
            childrenEl.className = `tag-tree-children${node.isCollapsed ? ' collapsed' : ''}`;
            renderTreeNodes(childrenEl, node.children, depth + 1);
            nodeEl.appendChild(childrenEl);
        }

        container.appendChild(nodeEl);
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
    } catch (e) {
        console.warn('[TagSidebar] Failed to load state:', e);
    }

    // UI 반영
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
// 초기화
// ============================================================================

export function initTagSidebar(): void {
    // 닫기 버튼
    document.getElementById('tagSidebarCloseBtn')?.addEventListener('click', () => {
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

    // 사이드바가 열려있으면 트리 렌더링
    if (state.isTagSidebarOpen) {
        renderTagSidebar();
    }
}
