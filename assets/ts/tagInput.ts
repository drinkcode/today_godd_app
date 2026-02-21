/**
 * 계층적 태그 입력 컴포넌트
 *
 * '/' 구분자로 하위태그 구조를 지원하며,
 * 프로젝트 내 기존 태그 자동완성 기능을 제공합니다.
 */

import { state } from './config';

/**
 * 프로젝트 내 모든 고유 태그를 수집합니다.
 */
export function getAllProjectTags(): string[] {
    const tagSet = new Set<string>();
    state.tasks.forEach(task => {
        if (task.tags) {
            task.tags.forEach(tag => tagSet.add(tag));
        }
    });
    return Array.from(tagSet).sort();
}

/**
 * 입력값에 매칭되는 태그 제안을 반환합니다.
 * @param input - 현재 입력값
 * @param existingTags - 이미 추가된 태그 (중복 방지)
 * @returns 최대 10개의 제안 태그
 */
export function getTagSuggestions(input: string, existingTags: string[]): string[] {
    if (!input.trim()) return [];

    const query = input.toLowerCase();
    const allTags = getAllProjectTags();

    return allTags
        .filter(tag => tag.toLowerCase().includes(query) && !existingTags.includes(tag))
        .slice(0, 10);
}

/**
 * 태그의 리프(마지막 세그먼트) 이름을 반환합니다.
 * 예: 'dev/frontend/react' → 'react'
 */
export function getTagLeafName(tag: string): string {
    const parts = tag.split('/');
    return parts[parts.length - 1];
}

/**
 * 태그 칩을 렌더링합니다.
 * @param container - 칩을 표시할 컨테이너
 * @param tags - 태그 배열
 * @param onRemove - 태그 제거 콜백 (null이면 readOnly)
 */
export function renderTagChips(
    container: HTMLElement,
    tags: string[],
    onRemove: ((tag: string) => void) | null
): void {
    container.innerHTML = '';

    tags.forEach(tag => {
        const chip = document.createElement('span');
        chip.className = 'tag-chip';
        chip.title = tag;

        const label = document.createElement('span');
        label.className = 'tag-chip-label';
        label.textContent = tag;
        chip.appendChild(label);

        if (onRemove) {
            const removeBtn = document.createElement('span');
            removeBtn.className = 'tag-chip-remove';
            removeBtn.textContent = '×';
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                onRemove(tag);
            });
            chip.appendChild(removeBtn);
        }

        container.appendChild(chip);
    });
}

/** 이전 핸들러를 저장하여 중복 리스너 방지 */
const handlerMap = new WeakMap<HTMLInputElement, {
    onInput: (e: Event) => void;
    onKeydown: (e: Event) => void;
    onBlur: (e: Event) => void;
}>();

/**
 * 태그 입력 컴포넌트를 초기화합니다.
 * @param inputEl - 텍스트 입력 요소
 * @param chipsContainer - 태그 칩 컨테이너
 * @param autocompleteContainer - 자동완성 드롭다운 컨테이너
 * @param getTags - 현재 태그 배열을 반환하는 함수
 * @param setTags - 태그 배열을 업데이트하는 함수
 */
export function initTagInput(
    inputEl: HTMLInputElement,
    chipsContainer: HTMLElement,
    autocompleteContainer: HTMLElement,
    getTags: () => string[],
    setTags: (tags: string[]) => void
): void {
    // 기존 핸들러 제거 (모달 재오픈 시 리스너 중복 방지)
    const prev = handlerMap.get(inputEl);
    if (prev) {
        inputEl.removeEventListener('input', prev.onInput);
        inputEl.removeEventListener('keydown', prev.onKeydown);
        inputEl.removeEventListener('blur', prev.onBlur);
    }

    const refreshChips = () => {
        renderTagChips(chipsContainer, getTags(), (tag) => {
            setTags(getTags().filter(t => t !== tag));
            refreshChips();
        });
    };

    const addTag = (tag: string) => {
        const trimmed = tag.trim();
        if (!trimmed) return;
        const current = getTags();
        if (!current.includes(trimmed)) {
            setTags([...current, trimmed]);
            refreshChips();
        }
        inputEl.value = '';
        hideAutocomplete();
    };

    let activeIndex = -1;

    const hideAutocomplete = () => {
        autocompleteContainer.style.display = 'none';
        autocompleteContainer.innerHTML = '';
        activeIndex = -1;
    };

    const updateActiveItem = () => {
        const items = autocompleteContainer.querySelectorAll('.tags-autocomplete-item');
        items.forEach((item, i) => {
            item.classList.toggle('active', i === activeIndex);
        });
        if (activeIndex >= 0 && items[activeIndex]) {
            items[activeIndex].scrollIntoView({ block: 'nearest' });
        }
    };

    const showAutocomplete = (suggestions: string[]) => {
        if (suggestions.length === 0) {
            hideAutocomplete();
            return;
        }

        activeIndex = -1;
        autocompleteContainer.innerHTML = '';
        suggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'tags-autocomplete-item';
            item.textContent = suggestion;
            item.addEventListener('mousedown', (e) => {
                e.preventDefault(); // blur 방지
                addTag(suggestion);
            });
            autocompleteContainer.appendChild(item);
        });
        autocompleteContainer.style.display = 'block';
    };

    // 입력 이벤트: 자동완성 표시
    const onInput = () => {
        const value = inputEl.value;
        if (value.trim()) {
            const suggestions = getTagSuggestions(value, getTags());
            showAutocomplete(suggestions);
        } else {
            hideAutocomplete();
        }
    };

    // 키보드 이벤트
    const onKeydown = (e: Event) => {
        const ke = e as KeyboardEvent;
        const items = autocompleteContainer.querySelectorAll('.tags-autocomplete-item');
        const isOpen = items.length > 0 && autocompleteContainer.style.display !== 'none';

        if (ke.key === 'ArrowDown' && isOpen) {
            ke.preventDefault();
            activeIndex = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
            updateActiveItem();
        } else if (ke.key === 'ArrowUp' && isOpen) {
            ke.preventDefault();
            activeIndex = activeIndex > 0 ? activeIndex - 1 : items.length - 1;
            updateActiveItem();
        } else if (ke.key === 'Escape') {
            ke.preventDefault();
            hideAutocomplete();
        } else if (ke.key === 'Enter' || ke.key === ',') {
            ke.preventDefault();
            if (activeIndex >= 0 && items[activeIndex]) {
                addTag(items[activeIndex].textContent || '');
            } else {
                const value = inputEl.value.replace(/,/g, '');
                addTag(value);
            }
        } else if (ke.key === 'Backspace' && inputEl.value === '') {
            const current = getTags();
            if (current.length > 0) {
                setTags(current.slice(0, -1));
                refreshChips();
            }
        }
    };

    // 포커스 아웃 시 자동완성 닫기
    const onBlur = () => {
        // setTimeout으로 mousedown이 먼저 처리되도록
        setTimeout(hideAutocomplete, 200);
    };

    inputEl.addEventListener('input', onInput);
    inputEl.addEventListener('keydown', onKeydown);
    inputEl.addEventListener('blur', onBlur);

    // 핸들러 저장 (다음 호출 시 제거용)
    handlerMap.set(inputEl, { onInput, onKeydown, onBlur });

    // 초기 렌더링
    refreshChips();
}

/**
 * 미니 태그 칩 HTML을 생성합니다 (작업 목록용).
 * @param tags - 태그 배열
 * @param maxDisplay - 최대 표시 개수
 * @returns HTML 문자열
 */
export function renderMiniTagChips(tags: string[], maxDisplay: number = 3): string {
    if (!tags || tags.length === 0) return '';

    const displayed = tags.slice(0, maxDisplay);
    const remaining = tags.length - maxDisplay;

    let html = displayed
        .map(tag => `<span class="task-item-tag-mini" title="${tag}">${getTagLeafName(tag)}</span>`)
        .join('');

    if (remaining > 0) {
        html += `<span class="task-item-tag-mini tag-more">+${remaining}</span>`;
    }

    return html;
}
