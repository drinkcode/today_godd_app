/**
 * 작업 검색 엔진
 *
 * Pre-cached Linear Scan + Incremental Narrowing + Progressive Description Search
 * 한국어 초성 검색 지원, 10K+ 작업에서 <2ms 검색 성능
 */

import type { Task } from './types';

/* ==========================================================================
   검색 결과 인터페이스
   ========================================================================== */

export interface SearchResult {
    taskId: string;
    task: Task;
    score: number;
    /** 매칭된 필드 (하이라이트용) */
    matchField: 'name' | 'chosung' | 'tag' | 'description';
}

/* ==========================================================================
   초성 유틸리티
   ========================================================================== */

const CHOSUNG_TABLE = [
    'ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ',
    'ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'
];

const HANGUL_START = 0xAC00;
const HANGUL_END = 0xD7A3;

export function getChosung(str: string): string {
    return [...str].map(ch => {
        const code = ch.charCodeAt(0);
        if (code < HANGUL_START || code > HANGUL_END) return ch;
        return CHOSUNG_TABLE[Math.floor((code - HANGUL_START) / 588)];
    }).join('');
}

export function isChosungOnly(str: string): boolean {
    const trimmed = str.replace(/\s/g, '');
    if (!trimmed) return false;
    return /^[ㄱ-ㅎ]+$/.test(trimmed);
}

/* ==========================================================================
   하이라이트 유틸리티
   ========================================================================== */

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function highlightMatch(text: string, query: string): string {
    if (!query) return escapeHtml(text);
    const lower = text.toLowerCase();
    const qLower = query.toLowerCase();
    const idx = lower.indexOf(qLower);
    if (idx < 0) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx))
        + '<mark class="search-highlight">' + escapeHtml(text.slice(idx, idx + query.length)) + '</mark>'
        + escapeHtml(text.slice(idx + query.length));
}

/* ==========================================================================
   TaskSearchEngine
   ========================================================================== */

export class TaskSearchEngine {
    private nameCache = new Map<string, string>();
    private chosungCache = new Map<string, string>();
    private tagCache = new Map<string, string>();
    private colorCache = new Map<string, string>();
    private taskRef = new Map<string, Task>();

    /* ----- Incremental narrowing ----- */
    private lastQuery = '';
    private lastResultIds = new Set<string>();

    /* ----- Progressive description search ----- */
    private descSearchRafId: number | null = null;

    /* ===== 캐시 빌드 ===== */

    build(tasks: Task[]): void {
        this.nameCache.clear();
        this.chosungCache.clear();
        this.tagCache.clear();
        this.colorCache.clear();
        this.taskRef.clear();
        this.lastQuery = '';
        this.lastResultIds.clear();

        for (const task of tasks) {
            this.indexTask(task);
        }
    }

    updateTask(task: Task): void {
        this.indexTask(task);
        // Incremental narrowing 무효화
        this.lastQuery = '';
        this.lastResultIds.clear();
    }

    removeTask(taskId: string): void {
        this.nameCache.delete(taskId);
        this.chosungCache.delete(taskId);
        this.tagCache.delete(taskId);
        this.colorCache.delete(taskId);
        this.taskRef.delete(taskId);
        this.lastQuery = '';
        this.lastResultIds.clear();
    }

    private indexTask(task: Task): void {
        this.nameCache.set(task.id, task.name.toLowerCase());
        this.chosungCache.set(task.id, getChosung(task.name));
        this.tagCache.set(task.id, (task.tags || []).join(' ').toLowerCase());
        this.colorCache.set(task.id, (task.color || '').toUpperCase());
        this.taskRef.set(task.id, task);
    }

    /* ===== 색상 집계 ===== */

    getUsedColors(): Map<string, number> {
        const colorCounts = new Map<string, number>();
        for (const color of this.colorCache.values()) {
            if (!color) continue;
            colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
        }
        return colorCounts;
    }

    /* ===== Phase 1+2: 동기 검색 (이름/초성/태그) ===== */

    search(query: string, colorFilter?: Set<string>, limit = 50): SearchResult[] {
        const q = query.toLowerCase().trim();
        if (!q) return [];

        const qIsChosung = isChosungOnly(q);
        const qChosung = qIsChosung ? q.replace(/\s/g, '') : '';

        // Incremental narrowing: 이전 쿼리의 확장인 경우 이전 결과만 스캔
        const canNarrow = this.lastQuery && q.startsWith(this.lastQuery) && this.lastResultIds.size > 0;
        const scanIds = canNarrow ? this.lastResultIds : new Set(this.nameCache.keys());

        const results: SearchResult[] = [];

        for (const id of scanIds) {
            // 색상 필터 적용
            if (colorFilter && colorFilter.size > 0) {
                const taskColor = this.colorCache.get(id) || '';
                if (!colorFilter.has(taskColor)) continue;
            }

            let score = 0;
            let matchField: SearchResult['matchField'] = 'name';

            // 이름 매칭
            const name = this.nameCache.get(id)!;
            if (name.includes(q)) {
                score += name.startsWith(q) ? 150 : 100;
                matchField = 'name';
            } else if (qIsChosung) {
                const chosung = this.chosungCache.get(id)!;
                const chosungNoSpace = chosung.replace(/\s/g, '');
                if (chosungNoSpace.includes(qChosung)) {
                    score += 80;
                    matchField = 'chosung';
                }
            }

            // 태그 매칭
            const tags = this.tagCache.get(id)!;
            if (tags.includes(q)) {
                score += tags.split(' ').some(t => t === q) ? 70 : 50;
                if (!score || matchField === 'name') matchField = score > 70 ? 'tag' : matchField;
            }

            if (score > 0) {
                const task = this.taskRef.get(id);
                if (task) {
                    results.push({ taskId: id, task, score, matchField });
                }
            }
        }

        // 다음 incremental narrowing을 위해 결과 캐시
        this.lastQuery = q;
        this.lastResultIds = new Set(results.map(r => r.taskId));

        return results.sort((a, b) => b.score - a.score || a.task.name.localeCompare(b.task.name)).slice(0, limit);
    }

    /* ===== Phase 3: 비동기 설명 검색 ===== */

    cancelDescriptionSearch(): void {
        if (this.descSearchRafId !== null) {
            cancelAnimationFrame(this.descSearchRafId);
            this.descSearchRafId = null;
        }
    }

    searchDescriptions(
        query: string,
        tasks: Task[],
        colorFilter: Set<string> | null,
        existingIds: Set<string>,
        onResults: (results: SearchResult[]) => void
    ): void {
        this.cancelDescriptionSearch();

        const q = query.toLowerCase().trim();
        if (!q) return;

        const CHUNK_SIZE = 500;
        let index = 0;

        const processChunk = () => {
            const batchResults: SearchResult[] = [];
            const end = Math.min(index + CHUNK_SIZE, tasks.length);

            for (let i = index; i < end; i++) {
                const task = tasks[i];
                if (existingIds.has(task.id)) continue; // 이미 이름/태그로 매칭됨
                if (!task.description) continue;

                // 색상 필터
                if (colorFilter && colorFilter.size > 0) {
                    const taskColor = (task.color || '').toUpperCase();
                    if (!colorFilter.has(taskColor)) continue;
                }

                if (task.description.toLowerCase().includes(q)) {
                    batchResults.push({
                        taskId: task.id,
                        task,
                        score: 10,
                        matchField: 'description',
                    });
                }
            }

            index = end;

            if (batchResults.length > 0) {
                onResults(batchResults);
            }

            if (index < tasks.length) {
                this.descSearchRafId = requestAnimationFrame(processChunk);
            } else {
                this.descSearchRafId = null;
            }
        };

        this.descSearchRafId = requestAnimationFrame(processChunk);
    }
}
