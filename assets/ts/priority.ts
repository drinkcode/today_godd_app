/**
 * 우선순위 계산 엔진
 *
 * 태그별 순위(tagPriorities)와 태그 가중치(tagWeights)를 기반으로
 * 글로벌 우선순위 점수를 계산합니다.
 *
 * 글로벌 점수 = Σ (tag_weight × normalized_rank)
 * normalized_rank = 1 - (rank / (total_in_tag - 1))   // 1.0 = 최상위, 0.0 = 최하위
 * 높은 점수 = 높은 글로벌 우선순위
 */

import type { Task } from './types';
import { state } from './config';

/**
 * 단일 작업의 글로벌 우선순위 점수 계산
 */
export function computeGlobalPriority(
    task: Task,
    tagWeights: Record<string, number>,
    tagTaskCounts: Map<string, number>
): number {
    if (!task.tags || task.tags.length === 0) return 0;

    const priorities = task.tagPriorities || {};
    let score = 0;

    for (const tag of task.tags) {
        const weight = tagWeights[tag] ?? 1;
        const rank = priorities[tag];
        const totalInTag = tagTaskCounts.get(tag) ?? 1;

        // 순위가 설정되지 않은 경우 0점 (최하위 취급)
        if (rank === undefined || rank === null) continue;

        // 정규화: 1.0 = 최상위(rank=0), 0.0 = 최하위
        const normalizedRank = totalInTag > 1
            ? 1 - (rank / (totalInTag - 1))
            : 1;

        score += weight * Math.max(0, normalizedRank);
    }

    return score;
}

/**
 * 태그별 작업 수 카운트 맵 생성
 */
export function buildTagTaskCounts(tasks: Task[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const task of tasks) {
        if (task.isGroup || !task.tags) continue;
        for (const tag of task.tags) {
            counts.set(tag, (counts.get(tag) || 0) + 1);
        }
    }
    return counts;
}

/**
 * 전체 작업에 대한 글로벌 우선순위 점수 재계산
 * 결과는 state.globalPriorityCache에 저장됨
 */
export function recomputeGlobalPriorities(): void {
    const tagTaskCounts = buildTagTaskCounts(state.tasks);
    state.globalPriorityCache.clear();

    for (const task of state.tasks) {
        if (task.isGroup) continue;
        const score = computeGlobalPriority(task, state.tagWeights, tagTaskCounts);
        state.globalPriorityCache.set(task.id, score);
    }
}

/**
 * 글로벌 우선순위 점수의 최대값 반환 (표시 정규화용)
 */
export function getMaxPriorityScore(): number {
    let max = 0;
    for (const score of state.globalPriorityCache.values()) {
        if (score > max) max = score;
    }
    return max || 1;
}
