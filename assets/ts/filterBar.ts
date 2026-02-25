/**
 * 데스크톱 Filter Bar 모듈
 *
 * 검색 + 색상 필터 UI를 관리합니다.
 * - 🔍 텍스트 검색 (초성 지원, 150ms 디바운스)
 * - 🎨 색상 필터 (다중 선택, 팔레트 드롭다운)
 * - Ctrl+F 토글, ESC 닫기
 */

import { state } from './config';
import { renderGantt } from './render';
import { getSearchEngine } from './data';

/* ==========================================================================
   DOM 요소
   ========================================================================== */

const filterBar = document.getElementById('filterBar') as HTMLElement;
const filterBarInput = document.getElementById('filterBarInput') as HTMLInputElement;
const filterBarToggleBtn = document.getElementById('filterBarToggleBtn') as HTMLElement;
const filterBarColorBtn = document.getElementById('filterBarColorBtn') as HTMLElement;
const filterBarCloseBtn = document.getElementById('filterBarCloseBtn') as HTMLElement;
const filterBarColorPalette = document.getElementById('filterBarColorPalette') as HTMLElement;
const filterBarStatus = document.getElementById('filterBarStatus') as HTMLElement;

/* ==========================================================================
   디바운스 타이머
   ========================================================================== */

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const SEARCH_DEBOUNCE_MS = 150;

/* ==========================================================================
   Filter Bar 표시/숨김
   ========================================================================== */

export function openFilterBar(): void {
    if (!filterBar) return;
    state.isFilterBarOpen = true;
    filterBar.style.display = 'block';
    filterBarInput.focus();
}

export function closeFilterBar(): void {
    if (!filterBar) return;
    state.isFilterBarOpen = false;
    state.searchQuery = '';
    state.colorFilter.clear();
    filterBar.style.display = 'none';
    filterBarInput.value = '';
    filterBarColorPalette.style.display = 'none';
    filterBarStatus.style.display = 'none';
    filterBarColorBtn.classList.remove('active');

    // 검색 엔진 비동기 검색 취소
    getSearchEngine().cancelDescriptionSearch();

    renderGantt();
}

function toggleFilterBar(): void {
    if (state.isFilterBarOpen) {
        closeFilterBar();
    } else {
        openFilterBar();
    }
}

/* ==========================================================================
   검색 실행
   ========================================================================== */

function executeSearch(): void {
    const query = filterBarInput.value.trim();
    state.searchQuery = query;

    renderGantt();

    // 상태 표시 업데이트 (renderGantt 후 visibleTasksCache가 갱신된 상태에서)
    updateStatusDisplay();

    // Phase 3: 비동기 설명 검색
    if (query) {
        const engine = getSearchEngine();
        const existingIds = new Set(
            engine.search(query, state.colorFilter.size > 0 ? state.colorFilter : undefined)
                .map(r => r.taskId)
        );
        engine.searchDescriptions(
            query,
            state.tasks,
            state.colorFilter.size > 0 ? state.colorFilter : null,
            existingIds,
            (_descResults) => {
                // 설명 매칭 결과가 추가되면 다시 렌더링
                renderGantt();
                updateStatusDisplay();
            }
        );
    }
}

function updateStatusDisplay(): void {
    if (!filterBarStatus) return;

    const hasFilter = state.searchQuery || state.colorFilter.size > 0;
    if (!hasFilter) {
        filterBarStatus.style.display = 'none';
        return;
    }

    const total = state.tasks.length;
    const visible = state.visibleTasksCache.length;
    filterBarStatus.style.display = 'block';
    filterBarStatus.textContent = `${visible}건 / ${total}건`;
}

/* ==========================================================================
   색상 팔레트
   ========================================================================== */

function toggleColorPalette(): void {
    const isVisible = filterBarColorPalette.style.display !== 'none';
    if (isVisible) {
        filterBarColorPalette.style.display = 'none';
        filterBarColorBtn.classList.remove('active');
    } else {
        renderColorPalette();
        filterBarColorPalette.style.display = 'flex';
        filterBarColorBtn.classList.add('active');
    }
}

function renderColorPalette(): void {
    const engine = getSearchEngine();
    const usedColors = engine.getUsedColors();
    filterBarColorPalette.innerHTML = '';

    // 색상 스와치 정렬 (사용 횟수 순)
    const sorted = [...usedColors.entries()].sort((a, b) => b[1] - a[1]);

    for (const [color, count] of sorted) {
        const wrapper = document.createElement('div');
        wrapper.style.textAlign = 'center';

        const swatch = document.createElement('div');
        swatch.className = 'color-swatch' + (state.colorFilter.has(color) ? ' selected' : '');
        swatch.style.backgroundColor = color;
        swatch.title = `${color} (${count})`;
        swatch.addEventListener('click', () => {
            if (state.colorFilter.has(color)) {
                state.colorFilter.delete(color);
                swatch.classList.remove('selected');
            } else {
                state.colorFilter.add(color);
                swatch.classList.add('selected');
            }
            executeSearch();
        });

        const countLabel = document.createElement('div');
        countLabel.className = 'color-swatch-count';
        countLabel.textContent = String(count);

        wrapper.appendChild(swatch);
        wrapper.appendChild(countLabel);
        filterBarColorPalette.appendChild(wrapper);
    }

    // 전체 해제 버튼
    if (sorted.length > 0) {
        const clearBtn = document.createElement('button');
        clearBtn.className = 'color-palette-clear';
        clearBtn.textContent = '해제';
        clearBtn.addEventListener('click', () => {
            state.colorFilter.clear();
            renderColorPalette();
            executeSearch();
        });
        filterBarColorPalette.appendChild(clearBtn);
    }
}

/* ==========================================================================
   초기화
   ========================================================================== */

export function initFilterBar(): void {
    if (!filterBar || !filterBarInput) return;

    // 검색 토글 버튼
    filterBarToggleBtn?.addEventListener('click', toggleFilterBar);

    // 검색 입력 (디바운스)
    filterBarInput.addEventListener('input', () => {
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(executeSearch, SEARCH_DEBOUNCE_MS);
    });

    // 색상 필터 버튼
    filterBarColorBtn?.addEventListener('click', toggleColorPalette);

    // 닫기 버튼
    filterBarCloseBtn?.addEventListener('click', closeFilterBar);

    // Ctrl+F 글로벌 단축키
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            // 모달이 열려있거나 모바일이면 무시
            const modal = document.getElementById('editTaskModal');
            if (modal && modal.style.display !== 'none') return;

            e.preventDefault();
            toggleFilterBar();
        }

        // ESC로 Filter Bar 닫기
        if (e.key === 'Escape' && state.isFilterBarOpen) {
            // 색상 팔레트가 열려있으면 팔레트만 닫기
            if (filterBarColorPalette.style.display !== 'none') {
                filterBarColorPalette.style.display = 'none';
                filterBarColorBtn.classList.remove('active');
                return;
            }
            closeFilterBar();
        }
    });
}
