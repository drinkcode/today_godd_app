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
 * 색상 관리 클래스
 * @description 싱글톤 패턴으로 구현되어 애플리케이션 전체에서 하나의 인스턴스만 존재
 */
class ColorManager {
    /** 싱글톤 인스턴스 */
    private static instance: ColorManager;
    
    /** 최근 사용한 색상 목록 */
    private recentColors: string[] = [];
    
    /** 색상별 사용 통계 */
    private colorUsage: Map<string, ColorUsage> = new Map();
    
    /** 최근 색상 최대 개수 */
    private readonly MAX_RECENT_COLORS = 10;
    
    /** 자주 사용하는 색상 최대 개수 */
    private readonly MAX_FREQUENT_COLORS = 10;
    
    /** localStorage 키 - 최근 색상 */
    private readonly STORAGE_KEY_RECENT = 'ganttRecentColors';
    
    /** localStorage 키 - 색상 사용 통계 */
    private readonly STORAGE_KEY_USAGE = 'ganttColorUsage';
    
    /**
     * private 생성자 - 싱글톤 패턴 구현
     */
    private constructor() {
        this.loadFromStorage();
    }
    
    /**
     * 싱글톤 인스턴스 획득
     * @returns {ColorManager} ColorManager의 유일한 인스턴스
     */
    static getInstance(): ColorManager {
        if (!ColorManager.instance) {
            ColorManager.instance = new ColorManager();
        }
        return ColorManager.instance;
    }
    
    /**
     * localStorage에서 색상 데이터 불러오기
     * @private
     */
    private loadFromStorage(): void {
        // 최근 색상 불러오기
        const recentData = localStorage.getItem(this.STORAGE_KEY_RECENT);
        if (recentData) {
            try {
                this.recentColors = JSON.parse(recentData);
            } catch (e) {
                console.error('최근 색상 로드 실패:', e);
                this.recentColors = [];
            }
        }
        
        // 색상 사용 통계 불러오기
        const usageData = localStorage.getItem(this.STORAGE_KEY_USAGE);
        if (usageData) {
            try {
                const usageArray: ColorUsage[] = JSON.parse(usageData);
                this.colorUsage = new Map(usageArray.map(item => [item.color, item]));
            } catch (e) {
                console.error('색상 사용 통계 로드 실패:', e);
                this.colorUsage = new Map();
            }
        }
    }
    
    /**
     * localStorage에 색상 데이터 저장
     * @private
     */
    private saveToStorage(): void {
        // 최근 색상 저장
        localStorage.setItem(this.STORAGE_KEY_RECENT, JSON.stringify(this.recentColors));
        
        // 색상 사용 통계 저장
        const usageArray = Array.from(this.colorUsage.values());
        localStorage.setItem(this.STORAGE_KEY_USAGE, JSON.stringify(usageArray));
    }
    
    /**
     * 색상 추가 및 사용 통계 업데이트
     * @param {string} color - 추가할 색상 (HEX 형식)
     */
    addColor(color: string): void {
        // 색상을 대문자로 정규화
        color = color.toUpperCase();
        
        // 최근 색상 목록 업데이트
        const existingIndex = this.recentColors.indexOf(color);
        if (existingIndex !== -1) {
            // 이미 있는 색상이면 제거 후 맨 앞에 추가
            this.recentColors.splice(existingIndex, 1);
        }
        this.recentColors.unshift(color);
        
        // 최대 개수 유지
        if (this.recentColors.length > this.MAX_RECENT_COLORS) {
            this.recentColors = this.recentColors.slice(0, this.MAX_RECENT_COLORS);
        }
        
        // 사용 통계 업데이트
        const usage = this.colorUsage.get(color) || { color, count: 0, lastUsed: 0 };
        usage.count++;
        usage.lastUsed = Date.now();
        this.colorUsage.set(color, usage);
        
        // 변경사항 저장
        this.saveToStorage();
    }
    
    /**
     * 최근 사용한 색상 목록 조회
     * @returns {string[]} 최근 사용한 색상 배열
     */
    getRecentColors(): string[] {
        return [...this.recentColors];
    }
    
    /**
     * 자주 사용하는 색상 목록 조회
     * @returns {ColorUsage[]} 사용 빈도순으로 정렬된 색상 목록
     * @description 사용 횟수가 같으면 최근 사용 시간순으로 정렬
     */
    getFrequentColors(): ColorUsage[] {
        // 사용 횟수 내림차순, 같으면 최근 사용 시간 내림차순
        const sorted = Array.from(this.colorUsage.values())
            .sort((a, b) => {
                if (b.count !== a.count) {
                    return b.count - a.count;
                }
                return b.lastUsed - a.lastUsed;
            })
            .slice(0, this.MAX_FREQUENT_COLORS);
        
        return sorted;
    }
    
    /**
     * 색상 팔레트 UI 렌더링
     * @description 최근 색상과 자주 사용하는 색상을 화면에 표시
     */
    renderColorPalette(): void {
        const recentColorsEl = document.getElementById('recentColors');
        const frequentColorsEl = document.getElementById('frequentColors');
        
        if (!recentColorsEl || !frequentColorsEl) return;
        
        // 최근 색상 렌더링
        recentColorsEl.innerHTML = '';
        const recentColors = this.getRecentColors();
        
        if (recentColors.length === 0) {
            recentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">색상을 선택하면 여기에 표시됩니다</span>';
        } else {
            recentColors.forEach(color => {
                const chip = this.createColorChip(color);
                recentColorsEl.appendChild(chip);
            });
        }
        
        // 자주 사용하는 색상 렌더링
        frequentColorsEl.innerHTML = '';
        const frequentColors = this.getFrequentColors();
        
        if (frequentColors.length === 0) {
            frequentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">자주 사용하는 색상이 여기에 표시됩니다</span>';
        } else {
            frequentColors.forEach(usage => {
                const chip = this.createColorChip(usage.color, usage.count);
                frequentColorsEl.appendChild(chip);
            });
        }
    }
    
    /**
     * 색상 칩 UI 요소 생성
     * @param {string} color - 표시할 색상
     * @param {number} [count] - 사용 횟수 (선택적)
     * @returns {HTMLElement} 생성된 색상 칩 요소
     * @private
     */
    private createColorChip(color: string, count?: number): HTMLElement {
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
    }
}

/* ===== 싱글톤 인스턴스 내보내기 ===== */

/** 전역에서 사용할 ColorManager 인스턴스 */
const colorManager = ColorManager.getInstance();