/**
 * 데이터 검증 및 더미 데이터 생성 모듈
 *
 * 이 파일은 작업 데이터의 유효성 검증과 테스트용 더미 데이터 생성을 담당합니다.
 */

import type { Task, ValidationRule } from './types';
import { state } from './config';
import { formatDate } from './utils';
import { saveBulk } from './data';
import { renderGantt } from './render';

// ============================================================================
// 더미 데이터 생성 함수들
//
// 테스트 및 데모를 위한 가짜 데이터 생성 기능입니다.
// 실제 프로젝트 구조를 모방한 계층적 데이터를 생성합니다.
// ============================================================================

/**
 * 지정된 개수만큼 더미 작업을 생성합니다.
 *
 * @param count - 생성할 작업의 총 개수 (기본값: 100)
 * @returns 생성된 더미 작업 배열
 *
 * @description
 * - 루트 그룹, 하위 그룹, 작업을 계층적으로 생성
 * - 각 작업은 랜덤한 날짜와 색상을 가짐
 * - 실제 프로젝트 구조를 모방하여 테스트에 유용
 */
export function generateDummyTasks(count: number = 100): Task[] {
    /** 작업용 색상 팔레트 - Material Design 색상 기반 */
    const taskColorPalette: string[] = ['#79bbff', '#ff8a80', '#ffb74d', '#ba68c8', '#4db6ac', '#aed581', '#ffd54f', '#dce775'];

    /** 그룹용 색상 팔레트 - 회색 계열로 구분 */
    const groupColorPalette: string[] = ['#e0e0e0', '#d0d0d0', '#f0f0f0'];

    /** 루트 그룹 개수 - 100개당 1개의 루트 그룹 생성 */
    const rootGroupCount: number = Math.max(1, Math.ceil(count / 100));

    /** 루트 그룹당 하위 그룹 개수 */
    const subGroupsPerRoot: number = 3;

    /** 하위 그룹당 작업 개수 */
    const tasksPerSubGroup: number = Math.ceil(count / (rootGroupCount * subGroupsPerRoot));

    /**
     * 지정된 범위 내에서 랜덤한 시작/종료 날짜를 생성합니다.
     *
     * @returns 시작일과 종료일을 포함한 객체
     * @private
     */
    function generateRandomDateRange(): { start: string; end: string } {
        const startDate: Date = new Date('2025-03-01');
        const endDate: Date = new Date('2025-04-25');
        const duration: number = Math.floor(Math.random() * 10) + 1;

        const startTime: number = startDate.getTime();
        const endTime: number = endDate.getTime() - (duration * 24 * 60 * 60 * 1000);
        const randomStartTime: number = startTime + Math.random() * (endTime - startTime);
        const randomStartDate: Date = new Date(randomStartTime);

        const randomEndDate: Date = new Date(randomStartDate);
        randomEndDate.setDate(randomEndDate.getDate() + duration);

        return {
            start: formatDate(randomStartDate),
            end: formatDate(randomEndDate)
        };
    }

    /**
     * 작업 또는 그룹을 위한 랜덤 색상을 선택합니다.
     *
     * @param isGroup - 그룹 여부
     * @returns 선택된 색상 코드
     * @private
     */
    function selectRandomColor(isGroup: boolean): string {
        const colorPalette: string[] = isGroup ? groupColorPalette : taskColorPalette;
        return colorPalette[Math.floor(Math.random() * colorPalette.length)];
    }

    /** 생성된 더미 작업들을 저장할 배열 */
    const generatedTasks: Task[] = [];

    /** 현재까지 생성된 작업 수 추적 */
    let createdTaskCount: number = 0;

    // 1단계: 루트 그룹 생성
    for (let i = 0; i < rootGroupCount && createdTaskCount < count; i++) {
        const rootGroupId: string = `dummy_root_${i}`;
        generatedTasks.push({
            id: rootGroupId,
            name: `대규모 더미 프로젝트 ${i + 1}`,
            isGroup: true,
            parentId: null,
            color: selectRandomColor(true),
            isCollapsed: i % 2 === 0
        });
        createdTaskCount++;

        // 1-1단계: 각 루트 그룹에 하위 그룹 생성
        for (let j = 0; j < subGroupsPerRoot && createdTaskCount < count; j++) {
            const subGroupId: string = `dummy_sub_${i}_${j}`;
            generatedTasks.push({
                id: subGroupId,
                name: `더미 하위 그룹 ${i + 1}-${j + 1}`,
                isGroup: true,
                parentId: rootGroupId,
                color: selectRandomColor(true),
                isCollapsed: j % 3 === 0
            });
            createdTaskCount++;

            // 1-1-1단계: 각 하위 그룹에 작업 생성
            for (let k = 0; k < tasksPerSubGroup && createdTaskCount < count; k++) {
                const dates = generateRandomDateRange();
                generatedTasks.push({
                    id: `dummy_task_${i}_${j}_${k}`,
                    name: `더미 작업 ${i + 1}-${j + 1}-${k + 1}`,
                    isGroup: false,
                    parentId: subGroupId,
                    start: dates.start,
                    end: dates.end,
                    color: selectRandomColor(false)
                });
                createdTaskCount++;
            }
        }

        // 2단계: 루트 그룹에 직속 작업 추가
        if (createdTaskCount < count) {
            const directTaskCount: number = Math.min(2, count - createdTaskCount);
            for (let l = 0; l < directTaskCount; l++) {
                const dates = generateRandomDateRange();
                generatedTasks.push({
                    id: `dummy_direct_${i}_${l}`,
                    name: `최상위 직속 더미 작업 ${i + 1}-${l + 1}`,
                    isGroup: false,
                    parentId: rootGroupId,
                    start: dates.start,
                    end: dates.end,
                    color: selectRandomColor(false)
                });
                createdTaskCount++;
            }
        }
    }

    // 3단계: 독립적인 작업 추가 (루트 레벨)
    if (createdTaskCount < count) {
        const independentTaskCount: number = Math.min(5, count - createdTaskCount);
        for (let m = 0; m < independentTaskCount; m++) {
            const dates = generateRandomDateRange();
            generatedTasks.push({
                id: `dummy_standalone_${m}`,
                name: `독립 더미 작업 ${m + 1}`,
                isGroup: false,
                parentId: null,
                start: dates.start,
                end: dates.end,
                color: selectRandomColor(false)
            });
            createdTaskCount++;
        }
    }

    return generatedTasks;
}

/**
 * 대량의 더미 작업을 생성하고 현재 작업 목록에 추가합니다.
 *
 * @param count - 생성할 작업 개수
 * @returns 생성된 작업 개수
 *
 * @description
 * - 기존 작업 목록에 새로운 더미 작업을 추가
 * - 자동으로 저장 및 화면 갱신
 * - 테스트 및 성능 테스트에 유용
 */
export async function generateMassiveDummyTasks(count: number): Promise<number> {
    const newTasks: Task[] = generateDummyTasks(count);
    state.tasks = state.tasks.concat(newTasks);
    await saveBulk();
    renderGantt();
    return newTasks.length;
}

// ============================================================================
// 데이터 검증 및 정리 함수들
//
// 데이터 무결성을 보장하기 위한 검증 및 복구 기능입니다.
// ============================================================================

/**
 * 작업 유효성 검증 규칙 (선언형)
 *
 * severity: 'error' -> 해당 작업을 제거
 * severity: 'warning' + fix -> 자동 수정 후 유지
 */
const taskValidationRules: ValidationRule<Task>[] = [
    {
        name: 'required-id',
        test: (t) => Boolean(t.id),
        message: '필수 필드 누락: id',
        severity: 'error',
    },
    {
        name: 'required-name',
        test: (t) => Boolean(t.name),
        message: '필수 필드 누락: name',
        severity: 'error',
    },
    {
        name: 'self-reference',
        test: (t) => t.parentId !== t.id,
        message: '자기 자신을 부모로 참조',
        severity: 'warning',
        fix: (t) => ({ ...t, parentId: null }),
    },
    {
        name: 'orphan-parent',
        test: (t, ctx) => !t.parentId || (ctx?.has(t.parentId) ?? false),
        message: '존재하지 않는 부모 참조 -> 최상위로 이동',
        severity: 'warning',
        fix: (t) => ({ ...t, parentId: null }),
    },
    {
        name: 'non-group-parent',
        test: (t, ctx) => {
            if (!t.parentId) return true;
            const parent = ctx?.get(t.parentId);
            return !parent || parent.isGroup;
        },
        message: '부모가 그룹이 아님 -> 최상위로 이동',
        severity: 'warning',
        fix: (t) => ({ ...t, parentId: null }),
    },
    {
        name: 'default-isGroup',
        test: (t) => t.isGroup !== undefined,
        message: 'isGroup 기본값 설정',
        severity: 'warning',
        fix: (t) => ({ ...t, isGroup: t.isGroup ?? false }),
    },
    {
        name: 'default-isCollapsed',
        test: (t) => !t.isGroup || t.isCollapsed !== undefined,
        message: 'isCollapsed 기본값 설정',
        severity: 'warning',
        fix: (t) => ({ ...t, isCollapsed: t.isGroup ? (t.isCollapsed ?? false) : t.isCollapsed }),
    },
    {
        name: 'default-pinToTop',
        test: (t) => t.pinToTop !== undefined,
        message: 'pinToTop 기본값 설정',
        severity: 'warning',
        fix: (t) => ({ ...t, pinToTop: t.pinToTop ?? false }),
    },
    {
        name: 'default-pinToToday',
        test: (t) => t.pinToToday !== undefined,
        message: 'pinToToday 기본값 설정',
        severity: 'warning',
        fix: (t) => ({ ...t, pinToToday: t.pinToToday ?? false }),
    },
    {
        name: 'default-tags',
        test: (t) => Array.isArray(t.tags),
        message: 'tags 기본값 설정',
        severity: 'warning',
        fix: (t) => ({ ...t, tags: [] }),
    },
];

/**
 * 선언형 규칙 엔진으로 작업 배열을 검증합니다.
 *
 * 1. error 규칙 실패 -> 해당 작업 제거
 * 2. warning 규칙 실패 + fix 존재 -> 자동 수정
 */
function applyValidationRules(tasksArray: Task[], rules: ValidationRule<Task>[]): Task[] {
    const taskMap = new Map(tasksArray.map(t => [t.id, t]));

    return tasksArray.reduce<Task[]>((result, task) => {
        let current = task;
        let rejected = false;

        for (const rule of rules) {
            if (!rule.test(current, taskMap)) {
                if (rule.severity === 'error') {
                    console.warn(`[${rule.name}] ${rule.message}:`, current);
                    rejected = true;
                    break;
                }
                if (rule.fix) {
                    current = rule.fix(current, taskMap);
                }
            }
        }

        if (!rejected) result.push(current);
        return result;
    }, []);
}

/**
 * 작업 배열을 검증하고 오류를 수정합니다.
 * 선언형 규칙 기반으로 유효하지 않은 작업 제거 및 기본값 적용
 */
export function validateAndCleanupTasks(tasksArray: Task[]): Task[] {
    console.log(`=== 데이터 검증: ${tasksArray.length}개 작업 ===`);
    const validTasks = applyValidationRules(tasksArray, taskValidationRules);
    console.log(`=== 검증 완료: ${validTasks.length}개 유효 ===`);
    return validTasks;
}
