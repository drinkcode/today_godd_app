/// <reference path="types.ts" />

/**
 * 컬러 매니저 모듈
 *
 * 이 파일은 간트 차트 애플리케이션에서 색상 히스토리를 관리하는 기능을 제공합니다.
 * 최근 사용한 색상과 자주 사용하는 색상을 추적하고 표시합니다.
 */

/**
 * 색상 사용 정보 인터페이스
 */
interface ColorUsage {
    /** 색상 값 (HEX 형식) */
    color: string;
    /** 사용 횟수 */
    count: number;
    /** 마지막 사용 시간 (timestamp) */
    lastUsed: number;
}

/**
 * 색상 관리 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 색상 관리 기능 제공
 */
const createColorManager = () => {
    
    let recentColors: string[] = []; /** 최근 사용한 색상 목록 */
    let colorUsage: Map<string, ColorUsage> = new Map(); /** 색상별 사용 통계 */
    const MAX_RECENT_COLORS = 10; /** 최근 색상 최대 개수 */
    const MAX_FREQUENT_COLORS = 10; /** 자주 사용하는 색상 최대 개수 */
    const STORAGE_KEY_RECENT = 'ganttRecentColors'; /** localStorage 키 - 최근 색상 */
    const STORAGE_KEY_USAGE = 'ganttColorUsage'; /** localStorage 키 - 색상 사용 통계 */

    /* ===== Private 함수들 ===== */

    /**
     * localStorage에서 색상 데이터 불러오기
     */
    const loadFromStorage = (): void => {
        // 최근 색상 불러오기
        const recentData = localStorage.getItem(STORAGE_KEY_RECENT);
        if (recentData) {
            try {
                recentColors = JSON.parse(recentData);
            } catch (e) {
                console.error('최근 색상 로드 실패:', e);
                recentColors = [];
            }
        }

        // 색상 사용 통계 불러오기
        const usageData = localStorage.getItem(STORAGE_KEY_USAGE);
        if (usageData) {
            try {
                const usageArray: ColorUsage[] = JSON.parse(usageData);
                colorUsage = new Map(usageArray.map(item => [item.color, item]));
            } catch (e) {
                console.error('색상 사용 통계 로드 실패:', e);
                colorUsage = new Map();
            }
        }
    };

    /**
     * localStorage에 색상 데이터 저장
     */
    const saveToStorage = (): void => {
        // 최근 색상 저장
        localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(recentColors));

        // 색상 사용 통계 저장
        const usageArray = Array.from(colorUsage.values());
        localStorage.setItem(STORAGE_KEY_USAGE, JSON.stringify(usageArray));
    };

    /**
     * 색상 칩 UI 요소 생성
     * @param {string} color - 표시할 색상
     * @param {number} [count] - 사용 횟수 (선택적)
     * @returns {HTMLElement} 생성된 색상 칩 요소
     */
    const createColorChip = (color: string, count?: number): HTMLElement => {
        const chip = document.createElement('div');
        chip.className = 'color-chip';
        chip.style.backgroundColor = color;
        chip.title = color;

        // 사용 횟수 표시 (2회 이상인 경우만)
        if (count && count > 1) {
            const countEl = document.createElement('span');
            countEl.className = 'color-chip-count';
            countEl.textContent = count.toString();
            chip.appendChild(countEl);
        }

        // 클릭 시 색상 선택
        chip.addEventListener('click', () => {
            const colorInput = document.getElementById('editTaskColor') as HTMLInputElement;
            const colorPreview = document.getElementById('colorPreview') as HTMLElement;

            if (colorInput && colorPreview) {
                colorInput.value = color;
                colorPreview.style.backgroundColor = color;

                // input 이벤트 트리거하여 리스너 업데이트
                const event = new Event('input', { bubbles: true });
                colorInput.dispatchEvent(event);
            }

            // 선택 상태 업데이트
            document.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
            chip.classList.add('selected');
        });

        return chip;
    };

    /* ===== 초기화 ===== */

    loadFromStorage();

    /* ===== Public API (반환할 메서드들) ===== */

    return {
        /**
         * 색상 추가 및 사용 통계 업데이트
         * @param {string} color - 추가할 색상 (HEX 형식)
         */
        addColor: (color: string): void => {
            // 색상을 대문자로 정규화
            color = color.toUpperCase();

            // 최근 색상 목록 업데이트
            const existingIndex = recentColors.indexOf(color);
            if (existingIndex !== -1) {
                // 이미 있는 색상이면 제거 후 맨 앞에 추가
                recentColors.splice(existingIndex, 1);
            }
            recentColors.unshift(color);

            // 최대 개수 유지
            if (recentColors.length > MAX_RECENT_COLORS) {
                recentColors = recentColors.slice(0, MAX_RECENT_COLORS);
            }

            // 사용 통계 업데이트
            const usage = colorUsage.get(color) || { color, count: 0, lastUsed: 0 };
            usage.count++;
            usage.lastUsed = Date.now();
            colorUsage.set(color, usage);

            // 변경사항 저장
            saveToStorage();
        },

        /**
         * 최근 사용한 색상 목록 조회
         * @returns {string[]} 최근 사용한 색상 배열
         */
        getRecentColors: (): string[] => {
            return [...recentColors];
        },

        /**
         * 자주 사용하는 색상 목록 조회
         * @returns {ColorUsage[]} 사용 빈도순으로 정렬된 색상 목록
         * @description 사용 횟수가 같으면 최근 사용 시간순으로 정렬
         */
        getFrequentColors: (): ColorUsage[] => {
            // 사용 횟수 내림차순, 같으면 최근 사용 시간 내림차순
            const sorted = Array.from(colorUsage.values())
                .sort((a, b) => {
                    if (b.count !== a.count) {
                        return b.count - a.count;
                    }
                    return b.lastUsed - a.lastUsed;
                })
                .slice(0, MAX_FREQUENT_COLORS);

            return sorted;
        },

        /**
         * 색상 팔레트 UI 렌더링
         * @description 최근 색상과 자주 사용하는 색상을 화면에 표시
         */
        renderColorPalette: (): void => {
            const recentColorsEl = document.getElementById('recentColors');
            const frequentColorsEl = document.getElementById('frequentColors');

            if (!recentColorsEl || !frequentColorsEl) return;

            // 최근 색상 렌더링
            recentColorsEl.innerHTML = '';
            const recentColorsList = [...recentColors];

            if (recentColorsList.length === 0) {
                recentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">색상을 선택하면 여기에 표시됩니다</span>';
            } else {
                recentColorsList.forEach(color => {
                    const chip = createColorChip(color);
                    recentColorsEl.appendChild(chip);
                });
            }

            // 자주 사용하는 색상 렌더링
            frequentColorsEl.innerHTML = '';
            const frequentColorsList = Array.from(colorUsage.values())
                .sort((a, b) => {
                    if (b.count !== a.count) {
                        return b.count - a.count;
                    }
                    return b.lastUsed - a.lastUsed;
                })
                .slice(0, MAX_FREQUENT_COLORS);

            if (frequentColorsList.length === 0) {
                frequentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">자주 사용하는 색상이 여기에 표시됩니다</span>';
            } else {
                frequentColorsList.forEach(usage => {
                    const chip = createColorChip(usage.color, usage.count);
                    frequentColorsEl.appendChild(chip);
                });
            }
        }
    };
};

/* ===== 싱글톤 인스턴스 내보내기 ===== */

/** 전역에서 사용할 ColorManager 인스턴스 */
const colorManager = createColorManager();
