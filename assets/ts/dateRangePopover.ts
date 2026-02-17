/**
 * 날짜 범위 칩 & 팝오버 모듈
 *
 * 컨트롤 패널의 컴팩트한 날짜 범위 선택 UI를 관리합니다.
 * - Pill 형태의 칩 클릭으로 팝오버 토글
 * - 날짜 변경 시 자동 적용 (디바운스)
 * - 프리셋 빠른 선택 (올해, 내년, 이번 분기, 6개월, 전체 기간)
 */

import { state } from './config';
import { saveBulk } from './data';
import { renderGantt } from './render';
import { resetAllScrollPositions } from './eventHandlers';
import { getTasksDateRange } from './utils';

let chip: HTMLButtonElement | null = null;
let chipText: HTMLElement | null = null;
let popover: HTMLElement | null = null;
let startInput: HTMLInputElement | null = null;
let endInput: HTMLInputElement | null = null;
let isOpen = false;
let applyDebounceTimer: ReturnType<typeof setTimeout> | null = null;

export function initDateRangePopover(): void {
    chip = document.getElementById('dateRangeChip') as HTMLButtonElement;
    chipText = document.getElementById('dateRangeChipText') as HTMLElement;
    popover = document.getElementById('dateRangePopover') as HTMLElement;
    startInput = document.getElementById('startDateInput') as HTMLInputElement;
    endInput = document.getElementById('endDateInput') as HTMLInputElement;

    if (!chip || !popover) return;

    // 칩 클릭으로 팝오버 토글
    chip.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover();
    });

    // 팝오버 내부 클릭 시 닫히지 않도록
    popover.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    // 외부 클릭으로 닫기
    document.addEventListener('click', () => {
        if (isOpen) closePopover();
    });

    // Escape 키로 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen) closePopover();
    });

    // 날짜 변경 시 자동 적용 (디바운스)
    startInput?.addEventListener('change', () => debouncedApplyDates());
    endInput?.addEventListener('change', () => debouncedApplyDates());

    // 프리셋 버튼
    popover.querySelectorAll('.date-range-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const preset = (btn as HTMLElement).dataset.preset;
            if (preset) applyPreset(preset);
        });
    });

    // data.ts에서 날짜 복원 후 칩 텍스트 동기화
    document.addEventListener('timeline-dates-restored', () => updateChipText());

    // 초기 칩 텍스트 설정
    updateChipText();
}

/* ===== 팝오버 열기/닫기 ===== */

function togglePopover(): void {
    if (isOpen) {
        closePopover();
    } else {
        openPopover();
    }
}

function openPopover(): void {
    if (!chip || !popover) return;
    isOpen = true;
    chip.classList.add('active');

    // fixed 포지션으로 chip 아래에 배치
    const rect = chip.getBoundingClientRect();
    popover.style.top = `${rect.bottom + 8}px`;
    popover.style.left = `${rect.left}px`;

    // 우측 넘침 방지
    const popoverWidth = 340;
    if (rect.left + popoverWidth > window.innerWidth - 16) {
        popover.style.left = `${window.innerWidth - popoverWidth - 16}px`;
    }

    popover.classList.add('active');

    // 현재 state 값으로 input 동기화
    if (startInput) startInput.value = formatDateISO(state.timelineStartDate);
    if (endInput) endInput.value = formatDateISO(state.timelineEndDate);
}

function closePopover(): void {
    if (!chip || !popover) return;
    isOpen = false;
    chip.classList.remove('active');
    popover.classList.remove('active');
}

/* ===== 자동 적용 ===== */

function debouncedApplyDates(): void {
    if (applyDebounceTimer) clearTimeout(applyDebounceTimer);
    applyDebounceTimer = setTimeout(() => applyDates(), 300);
}

async function applyDates(): Promise<void> {
    if (!startInput || !endInput) return;

    const newStartStr = startInput.value;
    const newEndStr = endInput.value;

    if (!newStartStr || !newEndStr) return;

    const startDateObj = new Date(newStartStr);
    const endDateObj = new Date(newEndStr);

    if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) return;

    // 시작일 > 종료일이면 자동 교환
    if (startDateObj > endDateObj) {
        startInput.value = newEndStr;
        endInput.value = newStartStr;
        state.timelineStartDate = endDateObj;
        state.timelineEndDate = startDateObj;
    } else {
        state.timelineStartDate = startDateObj;
        state.timelineEndDate = endDateObj;
    }

    updateChipText();
    flashChip();
    resetAllScrollPositions();
    await saveBulk();
    renderGantt();
}

/* ===== 프리셋 ===== */

function applyPreset(preset: string): void {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    let start: Date;
    let end: Date;

    switch (preset) {
        case 'thisYear':
            start = new Date(year, 0, 1);
            end = new Date(year, 11, 31);
            break;
        case 'nextYear':
            start = new Date(year + 1, 0, 1);
            end = new Date(year + 1, 11, 31);
            break;
        case 'thisQuarter': {
            const quarterStart = Math.floor(month / 3) * 3;
            start = new Date(year, quarterStart, 1);
            end = new Date(year, quarterStart + 3, 0);
            break;
        }
        case 'sixMonths':
            start = new Date(year, month, 1);
            end = new Date(year, month + 6, 0);
            break;
        case 'autoFit': {
            const range = getTasksDateRange(state.tasks);
            if (range) {
                start = new Date(range.start);
                end = new Date(range.end);
                start.setDate(start.getDate() - 30);
                end.setDate(end.getDate() + 30);
            } else {
                start = new Date(year, 0, 1);
                end = new Date(year, 11, 31);
            }
            break;
        }
        default:
            return;
    }

    if (startInput) startInput.value = formatDateISO(start);
    if (endInput) endInput.value = formatDateISO(end);

    // 활성 프리셋 표시
    popover?.querySelectorAll('.date-range-preset-btn').forEach((btn) => {
        btn.classList.toggle('active-preset', (btn as HTMLElement).dataset.preset === preset);
    });

    applyDates();
}

/* ===== 칩 텍스트 업데이트 ===== */

export function updateChipText(): void {
    if (!chipText) {
        chipText = document.getElementById('dateRangeChipText') as HTMLElement;
    }
    if (!chipText) return;

    const start = state.timelineStartDate;
    const end = state.timelineEndDate;
    const fmt = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    chipText.textContent = `${fmt(start)} ~ ${fmt(end)}`;
}

function flashChip(): void {
    if (!chip) return;
    chip.classList.remove('flash');
    void chip.offsetWidth; // reflow로 애니메이션 재시작
    chip.classList.add('flash');
}

/* ===== 유틸 ===== */

function formatDateISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
