/**
 * 기본값 설정 모달 모듈
 *
 * 이 파일은 새 작업/그룹 생성 시 사용되는 기본값 설정 모달을 관리합니다.
 */

import type { DefaultValues } from './types';
import { getDefaultValues, setDefaultValues } from './data';
import { formatDate } from './utils';
import { setDayWidth } from './config';
import { renderGantt } from './render';

/* ==========================================================================
   기본값 설정 모달 관련 요소 및 함수
   ========================================================================== */

// 기본값 설정 모달 요소들
const defaultValueModal = document.getElementById('defaultValueModal') as HTMLElement;
const defaultValueModalCloseBtn = document.getElementById('defaultValueModalCloseBtn') as HTMLButtonElement;
const defaultValueModalSaveBtn = document.getElementById('defaultValueModalSaveBtn') as HTMLButtonElement;
const defaultValueModalCancelBtn = document.getElementById('defaultValueModalCancelBtn') as HTMLButtonElement;

// 기본값 설정 폼 요소들
const defaultTaskDurationInput = document.getElementById('defaultTaskDuration') as HTMLInputElement;
const defaultTaskColorInput = document.getElementById('defaultTaskColor') as HTMLInputElement;
const defaultTaskColorPreview = document.getElementById('defaultTaskColorPreview') as HTMLElement;
const defaultGroupColorInput = document.getElementById('defaultGroupColor') as HTMLInputElement;
const defaultGroupColorPreview = document.getElementById('defaultGroupColorPreview') as HTMLElement;
const useTodayDateRadio = document.getElementById('useTodayDate') as HTMLInputElement;
const useCustomDateRadio = document.getElementById('useCustomDate') as HTMLInputElement;
const customStartDateGroup = document.getElementById('customStartDateGroup') as HTMLElement;
const defaultStartDateInput = document.getElementById('defaultStartDate') as HTMLInputElement;
const defaultDayWidthInput = document.getElementById('defaultDayWidth') as HTMLInputElement;

/**
 * 기본값 설정 모달을 엽니다.
 * 현재 설정된 기본값들을 폼에 표시합니다.
 * @returns {void}
 */
export function openDefaultValueModal(): void {
    // 현재 기본값 가져오기
    const defaultValues: DefaultValues = getDefaultValues();

    // 폼 필드에 값 설정
    defaultTaskDurationInput.value = defaultValues.taskDuration.toString();
    defaultTaskColorInput.value = defaultValues.taskColor;
    defaultTaskColorPreview.style.backgroundColor = defaultValues.taskColor;
    defaultGroupColorInput.value = defaultValues.groupColor;
    defaultGroupColorPreview.style.backgroundColor = defaultValues.groupColor;
    useTodayDateRadio.checked = defaultValues.useCurrentDateAsDefault;
    useCustomDateRadio.checked = !defaultValues.useCurrentDateAsDefault;

    // 시작 날짜 설정
    if (defaultValues.defaultStartDate) {
        defaultStartDateInput.value = defaultValues.defaultStartDate;
    } else {
        defaultStartDateInput.value = formatDate(new Date());
    }

    // 날짜 칸 너비 설정
    defaultDayWidthInput.value = (defaultValues.dayWidth || 40).toString();

    // 라디오 선택에 따라 사용자 정의 날짜 입력 표시/숨김
    customStartDateGroup.style.display = defaultValues.useCurrentDateAsDefault ? 'none' : 'block';

    // 모달 표시
    defaultValueModal.style.display = 'flex';
}

/**
 * 기본값 설정 모달을 닫습니다.
 * 닫기 전에 변경사항을 저장합니다.
 * @returns {void}
 */
export function closeDefaultValueModal(): void {
    // 닫기 전에 변경사항 저장
    const newDefaultValues: DefaultValues = {
        taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
        taskColor: defaultTaskColorInput.value || '#4CAF50',
        groupColor: defaultGroupColorInput.value || '#2196F3',
        useCurrentDateAsDefault: useTodayDateRadio.checked,
        defaultStartDate: useTodayDateRadio.checked ? undefined : defaultStartDateInput.value,
        dayWidth: parseInt(defaultDayWidthInput.value, 10) || 40,
    };
    setDefaultValues(newDefaultValues);
    setDayWidth(newDefaultValues.dayWidth!);
    renderGantt();

    // 모달 닫기
    defaultValueModal.style.display = 'none';
    alert('초기값이 저장되었습니다.');
}

/**
 * 기본값을 저장하고 모달을 닫습니다.
 * @returns {void}
 */
function saveDefaultValues(): void {
    // 새 기본값 객체 생성
    const newDefaultValues: DefaultValues = {
        taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
        taskColor: defaultTaskColorInput.value || '#4CAF50',
        groupColor: defaultGroupColorInput.value || '#2196F3',
        useCurrentDateAsDefault: useTodayDateRadio.checked,
        defaultStartDate: useTodayDateRadio.checked ? undefined : defaultStartDateInput.value,
        dayWidth: parseInt(defaultDayWidthInput.value, 10) || 40,
    };

    // 기본값 저장
    setDefaultValues(newDefaultValues);
    setDayWidth(newDefaultValues.dayWidth!);
    renderGantt();

    // 모달 닫기
    closeDefaultValueModal();
}

/**
 * 기본값 설정 모달의 이벤트 리스너를 초기화합니다.
 * @returns {void}
 */
export function initDefaultValueModalEventListeners(): void {
    // 버튼 이벤트 리스너
    if (defaultValueModalCloseBtn) defaultValueModalCloseBtn.addEventListener('click', closeDefaultValueModal);
    if (defaultValueModalSaveBtn) defaultValueModalSaveBtn.addEventListener('click', saveDefaultValues);
    if (defaultValueModalCancelBtn) defaultValueModalCancelBtn.addEventListener('click', closeDefaultValueModal);

    // 색상 입력 이벤트 리스너
    if(defaultTaskColorInput) {
        defaultTaskColorInput.oninput = () => {
            defaultTaskColorPreview.style.backgroundColor = defaultTaskColorInput.value;
        };
    }
    if(defaultGroupColorInput) {
        defaultGroupColorInput.oninput = () => {
            defaultGroupColorPreview.style.backgroundColor = defaultGroupColorInput.value;
        };
    }

    // 시작 날짜 설정 라디오 버튼 토글 처리
    if(useTodayDateRadio) {
        useTodayDateRadio.addEventListener('change', () => {
            if (useTodayDateRadio.checked) {
                customStartDateGroup.style.display = 'none';
            }
        });
    }

    if(useCustomDateRadio) {
        useCustomDateRadio.addEventListener('change', () => {
            if (useCustomDateRadio.checked) {
                customStartDateGroup.style.display = 'block';
            }
        });
    }
}
