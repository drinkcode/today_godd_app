import type { Task } from './types';
import { state } from './config';

/**
 * 특정 태스크를 편집할 수 있는지 확인.
 *
 * 멤버 인증 사용자 → 역할 기반 (잠금 토글 무관)
 * 비멤버 (owner/비밀번호) → 잠금 토글 기반
 */
export function canEditTask(task: Task): boolean {
    // 멤버 인증된 사용자 → 역할로만 판단
    if (state.currentMember) {
        const role = state.currentMember.role;
        if (role === 'owner') return true;
        if (role === 'viewer') return false;
        if (role === 'editor') return task.assigneeMemberId === state.currentMember.id;
        return false;
    }
    // 비멤버 (owner/비밀번호) → 잠금 토글 기반
    if (state.isEditLocked) return false;
    return true;
}

/**
 * 태스크를 생성할 수 있는지 확인.
 */
export function canCreateTask(): boolean {
    if (state.currentMember) {
        return state.currentMember.role === 'owner' || state.currentMember.role === 'editor';
    }
    if (state.isEditLocked) return false;
    return true;
}

/**
 * 현재 사용자가 editor인지 확인.
 */
export function isEditor(): boolean {
    return state.currentMember?.role === 'editor';
}
