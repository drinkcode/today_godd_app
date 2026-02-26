/**
 * Context Recall (맥락 회상) 엔진
 *
 * 타이핑 중 다른 태스크의 유사 맥락 문장을 자동 표시합니다.
 * 4계층 매칭: 키워드 + 태그 브릿지 + 동시출현 + 유의어
 * 클라이언트 전용, E2E 암호화 호환.
 */

import { state } from './config';
import type { Task, RecallResult, ContextRecallState } from './types';
import {
    CONTEXT_RECALL_DEBOUNCE_MS,
    CONTEXT_RECALL_SAVE_DEBOUNCE_MS,
    CONTEXT_RECALL_MAX_RESULTS,
    CONTEXT_RECALL_MIN_SCORE,
} from './constants';
import { isInitialized as isCryptoInitialized } from './crypto';
import { postgresApi } from './postgresApi';

// ============================================================================
// 상수 & 제한
// ============================================================================

const MAX_TOKENS_PER_TASK = 50;
const MAX_COOCCURRENCE_PAIRS = 50000;
const COOCCURRENCE_BUILD_CHUNK_SIZE = 20;

// ============================================================================
// 상태
// ============================================================================

const recallState: ContextRecallState = {
    tokenIndex: new Map(),
    cooccurrence: new Map(),
    synonyms: new Map(),
    tagIndex: new Map(),
    taskTokens: new Map(),
    taskSentences: new Map(),
};

/** cooccurrence 역인덱스: token → Map<relatedToken, count> */
const cooccurrenceIndex: Map<string, Map<string, number>> = new Map();

/** 태스크 조회 맵: taskId → Task (O(1) 조회) */
const taskMap: Map<string, Task> = new Map();

let initialized = false;
let recallSaveTimer: ReturnType<typeof setTimeout> | null = null;
let recallCardEl: HTMLElement | null = null;
let currentRecallAnchor: HTMLElement | null = null;
let vvListenerRegistered = false;
let isE2EProject = false;

// ============================================================================
// 한국어 토큰화
// ============================================================================

const PARTICLES = /(?:은|는|이|가|을|를|에|의|로|와|과|도|만|부터|까지|에서|으로|처럼|보다|라고|라는|이라|란)$/;

/** 인덱싱/검색 전 노이즈 텍스트 제거 (이미지, URL, 파일경로 등) */
function stripNoise(text: string): string {
    return text
        // 마크다운 이미지: ![alt](url) → 완전 제거
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        // 마크다운 링크: [text](url) → text만 남김
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        // 코드 블록 (멀티라인) 제거
        .replace(/```[\s\S]*?```/g, '')
        // 인라인 코드 제거
        .replace(/`[^`]+`/g, '')
        // URL (http/https/ftp)
        .replace(/https?:\/\/[^\s)]+/g, '')
        .replace(/ftp:\/\/[^\s)]+/g, '')
        // 파일 경로 패턴: /something/something 또는 C:\path\to
        .replace(/(?:\/[\w.-]+){2,}/g, '')
        .replace(/[A-Z]:\\[\w\\.-]+/gi, '');
}

const STOP_TOKENS = new Set([
    // 파일 확장자
    'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp', 'ico',
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'mp4', 'mp3', 'wav', 'avi', 'mov', 'webm',
    'zip', 'tar', 'gz', 'rar',
    'html', 'css', 'json', 'xml', 'csv', 'txt',
    // URL 찌꺼기
    'https', 'http', 'www', 'com', 'org', 'net', 'io',
    // 이미지 업로드 경로 토큰
    'uploads', 'images', 'assets', 'static', 'public', 'media',
    'blob', 'amazonaws', 'cloudfront',
    // 공통 무의미 토큰
    'the', 'and', 'for', 'that', 'this', 'with', 'from',
]);

/** 텍스트를 토큰 배열로 변환 (노이즈 제거 + 한국어 조사 제거 + 스톱워드 필터) */
export function tokenize(text: string): string[] {
    const cleaned = stripNoise(text);
    return cleaned
        .replace(/<[^>]+>/g, '')
        .replace(/[^\w가-힣]/g, ' ')
        .toLowerCase()
        .split(/\s+/)
        .filter(t => t.length >= 2 && !STOP_TOKENS.has(t))
        .map(t => t.replace(PARTICLES, ''))
        .filter(t => t.length >= 2);
}

/** 순수 해시/숫자로만 구성된 무의미 문장인지 검사 */
function isNoiseSentence(s: string): boolean {
    const trimmed = s.trim();
    if (/^[a-f0-9]{16,}$/i.test(trimmed)) return true;
    if (/^\d+$/.test(trimmed)) return true;
    return false;
}

/** 텍스트를 문장 배열로 분리 (노이즈 제거 포함) */
function splitSentences(text: string): string[] {
    if (!text) return [];
    const clean = stripNoise(text).replace(/<[^>]+>/g, '');
    return clean
        .split(/[.\n!?。]+/)
        .map(s => s.trim())
        .filter(s => s.length >= 4)
        .filter(s => !isNoiseSentence(s));
}

// ============================================================================
// 인덱스 빌드
// ============================================================================

/** 전체 태스크로 인덱스 초기화 */
export function initContextRecall(tasks: Task[]): void {
    recallState.tokenIndex.clear();
    recallState.tagIndex.clear();
    recallState.taskTokens.clear();
    recallState.taskSentences.clear();
    taskMap.clear();

    for (const task of tasks) {
        taskMap.set(task.id, task);
        indexTask(task);
    }

    initialized = true;
    console.log(`[ContextRecall] Initialized: ${tasks.length} tasks indexed`);
}

/** 단일 태스크를 인덱스에 추가/업데이트 */
export function updateTaskInIndex(task: Task): void {
    removeTaskFromIndex(task.id);
    taskMap.set(task.id, task);
    indexTask(task);
}

/** 태스크를 인덱스에서 제거 */
export function removeTaskFromIndex(taskId: string): void {
    const oldTokens = recallState.taskTokens.get(taskId);
    if (oldTokens) {
        for (const token of oldTokens) {
            const set = recallState.tokenIndex.get(token);
            if (set) {
                set.delete(taskId);
                if (set.size === 0) recallState.tokenIndex.delete(token);
            }
        }
    }
    recallState.taskTokens.delete(taskId);
    recallState.taskSentences.delete(taskId);
    taskMap.delete(taskId);

    // 태그 인덱스: 해당 태스크의 태그만 확인
    const task = state.tasks.find(t => t.id === taskId);
    if (task?.tags) {
        for (const tag of task.tags) {
            const set = recallState.tagIndex.get(tag);
            if (set) {
                set.delete(taskId);
                if (set.size === 0) recallState.tagIndex.delete(tag);
            }
        }
    }
}

/** 단일 태스크 인덱싱 */
function indexTask(task: Task): void {
    const text = `${task.name || ''} ${task.description || ''}`;
    const tokens = tokenize(text);
    const uniqueTokens = [...new Set(tokens)].slice(0, MAX_TOKENS_PER_TASK);
    recallState.taskTokens.set(task.id, uniqueTokens);

    const sentences = splitSentences(task.description || '');
    if (task.name) sentences.unshift(task.name);
    recallState.taskSentences.set(task.id, sentences.slice(0, 20)); // 문장 수 제한

    for (const token of uniqueTokens) {
        let set = recallState.tokenIndex.get(token);
        if (!set) {
            set = new Set();
            recallState.tokenIndex.set(token, set);
        }
        set.add(task.id);
    }

    if (task.tags && task.tags.length > 0) {
        for (const tag of task.tags) {
            let set = recallState.tagIndex.get(tag);
            if (!set) {
                set = new Set();
                recallState.tagIndex.set(tag, set);
            }
            set.add(task.id);
        }
    }
}

// ============================================================================
// 동시출현 학습 (비동기 청크 처리)
// ============================================================================

/** 전체 태스크 대상 동시출현 행렬 빌드 — 비동기, 메인 스레드 차단 안함 */
export function buildCooccurrenceMatrix(): void {
    recallState.cooccurrence.clear();
    cooccurrenceIndex.clear();

    const entries = [...recallState.taskTokens.values()];
    let idx = 0;

    function processChunk() {
        const end = Math.min(idx + COOCCURRENCE_BUILD_CHUNK_SIZE, entries.length);
        for (; idx < end; idx++) {
            const tokens = entries[idx];
            learnCooccurrenceFromTokens(tokens);
        }
        if (idx < entries.length) {
            setTimeout(processChunk, 0); // yield to main thread
        } else {
            pruneCooccurrence();
            console.log(`[ContextRecall] Co-occurrence built: ${recallState.cooccurrence.size} pairs`);
        }
    }

    if (entries.length > 0) {
        setTimeout(processChunk, 0); // 비동기 시작
    }
}

/** 토큰 배열에서 동시출현 쌍 카운트 */
function learnCooccurrenceFromTokens(tokens: string[]): void {
    const unique = tokens.slice(0, MAX_TOKENS_PER_TASK);
    for (let i = 0; i < unique.length; i++) {
        for (let j = i + 1; j < unique.length; j++) {
            addCooccurrencePair(unique[i], unique[j]);
        }
    }
}

/** 동시출현 쌍 추가 (flat map + 역인덱스 동시 업데이트) */
function addCooccurrencePair(a: string, b: string): void {
    const pair = a < b ? `${a}|${b}` : `${b}|${a}`;
    const count = (recallState.cooccurrence.get(pair) || 0) + 1;
    recallState.cooccurrence.set(pair, count);

    // 역인덱스 업데이트
    if (!cooccurrenceIndex.has(a)) cooccurrenceIndex.set(a, new Map());
    cooccurrenceIndex.get(a)!.set(b, count);
    if (!cooccurrenceIndex.has(b)) cooccurrenceIndex.set(b, new Map());
    cooccurrenceIndex.get(b)!.set(a, count);
}

/** cooccurrence 정리: 최대 크기 초과 시 빈도 낮은 항목 제거 */
function pruneCooccurrence(): void {
    if (recallState.cooccurrence.size <= MAX_COOCCURRENCE_PAIRS) return;

    const entries = [...recallState.cooccurrence.entries()]
        .sort((a, b) => a[1] - b[1]);
    const removeCount = entries.length - MAX_COOCCURRENCE_PAIRS;
    for (let i = 0; i < removeCount; i++) {
        recallState.cooccurrence.delete(entries[i][0]);
    }

    // 역인덱스 재빌드
    rebuildCooccurrenceIndex();
}

/** 역인덱스 재빌드 (pruning 후) */
function rebuildCooccurrenceIndex(): void {
    cooccurrenceIndex.clear();
    for (const [pair, count] of recallState.cooccurrence) {
        const [a, b] = pair.split('|');
        if (!cooccurrenceIndex.has(a)) cooccurrenceIndex.set(a, new Map());
        cooccurrenceIndex.get(a)!.set(b, count);
        if (!cooccurrenceIndex.has(b)) cooccurrenceIndex.set(b, new Map());
        cooccurrenceIndex.get(b)!.set(a, count);
    }
}

/** O(K) 조회: 주어진 토큰과 동시출현 빈도가 높은 토큰들 반환 */
function getCooccurringTokens(token: string, topN: number = 5): string[] {
    const map = cooccurrenceIndex.get(token);
    if (!map || map.size === 0) return [];
    return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([t]) => t);
}

// ============================================================================
// 유의어 관리
// ============================================================================

export function addSynonym(word: string, synonym: string): void {
    const w = word.toLowerCase();
    const s = synonym.toLowerCase();
    let group = recallState.synonyms.get(w);
    if (!group) {
        group = new Set();
        recallState.synonyms.set(w, group);
    }
    group.add(s);

    let reverseGroup = recallState.synonyms.get(s);
    if (!reverseGroup) {
        reverseGroup = new Set();
        recallState.synonyms.set(s, reverseGroup);
    }
    reverseGroup.add(w);

    scheduleRecallSave();
}

export function removeSynonym(word: string, synonym: string): void {
    const w = word.toLowerCase();
    const s = synonym.toLowerCase();
    const group = recallState.synonyms.get(w);
    if (group) {
        group.delete(s);
        if (group.size === 0) recallState.synonyms.delete(w);
    }
    const reverseGroup = recallState.synonyms.get(s);
    if (reverseGroup) {
        reverseGroup.delete(w);
        if (reverseGroup.size === 0) recallState.synonyms.delete(s);
    }

    scheduleRecallSave();
}

export function getSynonymGroup(word: string): string[] {
    const group = recallState.synonyms.get(word.toLowerCase());
    return group ? [...group] : [];
}

export function getAllSynonyms(): Map<string, Set<string>> {
    return recallState.synonyms;
}

// ============================================================================
// 4계층 매칭 엔진 (최적화)
// ============================================================================

/** 쿼리 텍스트로 관련 태스크 검색 */
export function searchContextRecall(query: string, currentTaskId: string): RecallResult[] {
    if (!initialized || !query || query.trim().length < 2) return [];

    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];

    // 현재 태스크 태그 (O(1) 조회)
    const currentTask = taskMap.get(currentTaskId);
    const currentTags = currentTask?.tags || [];

    // 태스크별 점수 누적
    const scoreMap = new Map<string, { score: number; matchType: RecallResult['matchType']; matchedTokens: Set<string> }>();

    function addScore(taskId: string, score: number, matchType: RecallResult['matchType'], tokens: string[]) {
        if (taskId === currentTaskId) return;
        const existing = scoreMap.get(taskId);
        if (existing) {
            existing.score += score;
            for (const t of tokens) existing.matchedTokens.add(t);
        } else {
            scoreMap.set(taskId, { score, matchType, matchedTokens: new Set(tokens) });
        }
    }

    // Layer 1: 키워드 직접 매칭 (weight: 1.0)
    for (const token of queryTokens) {
        const taskIds = recallState.tokenIndex.get(token);
        if (taskIds) {
            const keywordScore = 1.0 / queryTokens.length;
            for (const taskId of taskIds) {
                addScore(taskId, keywordScore, 'keyword', [token]);
            }
        }
    }

    // Layer 2: 태그 브릿지 (weight: 0.7) — taskMap 사용
    if (currentTags.length > 0) {
        const taggedTaskIds = new Set<string>();
        for (const tag of currentTags) {
            const taskIds = recallState.tagIndex.get(tag);
            if (taskIds) {
                for (const taskId of taskIds) {
                    if (taskId !== currentTaskId) taggedTaskIds.add(taskId);
                }
            }
        }
        for (const taskId of taggedTaskIds) {
            const targetTask = taskMap.get(taskId); // O(1)
            const targetTags = targetTask?.tags || [];
            if (targetTags.length === 0) continue;
            let sharedCount = 0;
            for (const t of currentTags) {
                if (targetTags.includes(t)) sharedCount++;
            }
            const maxTags = Math.max(currentTags.length, targetTags.length);
            const tagScore = (sharedCount / maxTags) * 0.7;
            addScore(taskId, tagScore, 'tag-bridge', []);
        }
    }

    // Layer 3: 동시출현 (weight: 0.5) — 역인덱스 O(K) 조회
    if (cooccurrenceIndex.size > 0) {
        const expandedTokens = new Set<string>();
        for (const token of queryTokens) {
            const coTokens = getCooccurringTokens(token, 3);
            for (const ct of coTokens) expandedTokens.add(ct);
        }
        for (const token of queryTokens) expandedTokens.delete(token);

        if (expandedTokens.size > 0) {
            const coScore = 0.5 / expandedTokens.size;
            for (const token of expandedTokens) {
                const taskIds = recallState.tokenIndex.get(token);
                if (taskIds) {
                    for (const taskId of taskIds) {
                        addScore(taskId, coScore, 'cooccurrence', [token]);
                    }
                }
            }
        }
    }

    // Layer 4: 유의어 (weight: 0.8)
    if (recallState.synonyms.size > 0) {
        for (const token of queryTokens) {
            const syns = recallState.synonyms.get(token);
            if (syns) {
                for (const syn of syns) {
                    const taskIds = recallState.tokenIndex.get(syn);
                    if (taskIds) {
                        const synScore = 0.8 / queryTokens.length;
                        for (const taskId of taskIds) {
                            addScore(taskId, synScore, 'synonym', [syn]);
                        }
                    }
                }
            }
        }
    }

    // 결과 정렬 + 상위 N개 — taskMap O(1) 조회 + 최적화된 snippet
    const results: RecallResult[] = [];
    for (const [taskId, data] of scoreMap) {
        if (data.score < CONTEXT_RECALL_MIN_SCORE) continue;

        const task = taskMap.get(taskId); // O(1)
        if (!task) continue;

        const snippet = findBestSnippet(taskId, [...data.matchedTokens]);

        results.push({
            taskId,
            taskName: task.name || '(무제)',
            snippet,
            score: Math.min(data.score, 1),
            matchType: data.matchType,
            matchedTokens: [...data.matchedTokens],
        });
    }

    return results
        .sort((a, b) => b.score - a.score)
        .slice(0, CONTEXT_RECALL_MAX_RESULTS);
}

/** 매칭된 토큰이 포함된 최적 문장 추출 — tokenize 재호출 없이 string.includes 사용 */
function findBestSnippet(taskId: string, matchedTokens: string[]): string {
    const sentences = recallState.taskSentences.get(taskId) || [];
    if (sentences.length === 0) return '';
    if (matchedTokens.length === 0) return sentences[0]?.slice(0, 100) || '';

    let bestSentence = sentences[0] || '';
    let bestScore = 0;

    for (const sentence of sentences) {
        const lower = sentence.toLowerCase();
        let score = 0;
        for (const mt of matchedTokens) {
            if (lower.includes(mt)) score++;
        }
        if (score > bestScore) {
            bestScore = score;
            bestSentence = sentence;
        }
    }

    return bestSentence.length > 100 ? bestSentence.slice(0, 97) + '...' : bestSentence;
}

// ============================================================================
// 플로팅 카드 UI
// ============================================================================

function ensureRecallCard(): HTMLElement {
    if (recallCardEl) return recallCardEl;

    recallCardEl = document.createElement('div');
    recallCardEl.className = 'context-recall-card';
    recallCardEl.style.display = 'none';
    document.body.appendChild(recallCardEl);
    return recallCardEl;
}

export function showRecallCard(results: RecallResult[], anchor: HTMLElement): void {
    const card = ensureRecallCard();

    if (results.length === 0) {
        card.style.display = 'none';
        return;
    }

    card.innerHTML = `
        <div class="context-recall-header">
            <span class="context-recall-title">맥락 회상</span>
            <button class="context-recall-close" title="닫기">&times;</button>
        </div>
        <div class="context-recall-list">
            ${results.map(r => `
                <div class="context-recall-item" data-task-id="${escapeHtml(r.taskId)}">
                    <div class="context-recall-item-header">
                        <span class="context-recall-task-name">${escapeHtml(r.taskName)}</span>
                        <span class="context-recall-match-type ${r.matchType}">${matchTypeLabel(r.matchType)}</span>
                    </div>
                    <div class="context-recall-snippet">${highlightTokens(escapeHtml(r.snippet), r.matchedTokens)}</div>
                </div>
            `).join('')}
        </div>
    `;

    const closeBtn = card.querySelector('.context-recall-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => { card.style.display = 'none'; });
    }

    // 태스크 이름 클릭 → 해당 태스크로 이동
    card.querySelectorAll('.context-recall-task-name').forEach(nameEl => {
        (nameEl as HTMLElement).style.cursor = 'pointer';
        nameEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = ((nameEl as HTMLElement).closest('.context-recall-item') as HTMLElement)?.dataset.taskId;
            if (taskId) {
                card.style.display = 'none';
                document.dispatchEvent(new CustomEvent('context-recall-navigate', { detail: { taskId } }));
            }
        });
    });

    // 스니펫/항목 클릭 → 스니펫 텍스트 삽입
    card.querySelectorAll('.context-recall-item').forEach(item => {
        item.addEventListener('click', () => {
            const snippet = (item.querySelector('.context-recall-snippet') as HTMLElement)?.textContent || '';
            if (snippet.trim()) {
                card.style.display = 'none';
                document.dispatchEvent(new CustomEvent('context-recall-insert', { detail: { text: snippet.trim() } }));
            }
        });
    });

    currentRecallAnchor = anchor;
    positionCard(card, anchor);
    card.style.display = 'block';

    // visualViewport 리스너 등록 (키보드 높이 변화 대응, 한 번만)
    if (!vvListenerRegistered && window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            if (recallCardEl && recallCardEl.style.display !== 'none' && currentRecallAnchor) {
                positionCard(recallCardEl, currentRecallAnchor);
            }
        });
        vvListenerRegistered = true;
    }
}

export function hideRecallCard(): void {
    if (recallCardEl) {
        recallCardEl.style.display = 'none';
    }
    currentRecallAnchor = null;
}

function positionCard(card: HTMLElement, anchor: HTMLElement): void {
    const isMobileView = window.innerWidth < 768;

    if (isMobileView) {
        // 모바일: body에 fixed 하단 시트
        if (card.parentElement !== document.body) {
            document.body.appendChild(card);
        }
        card.style.position = 'fixed';
        card.style.left = '8px';
        card.style.right = '8px';
        const vv = window.visualViewport;
        const keyboardOffset = vv ? window.innerHeight - vv.height : 0;
        card.style.bottom = (keyboardOffset + 8) + 'px';
        card.style.top = 'auto';
        card.style.maxWidth = 'none';
    } else {
        // 데스크톱: textarea-wrapper 내부 우측 상단 (Google Docs 스타일)
        const wrapper = anchor.closest('.textarea-wrapper') as HTMLElement;
        if (!wrapper) return;

        if (card.parentElement !== wrapper) {
            wrapper.appendChild(card);
        }
        wrapper.style.position = 'relative';

        card.style.position = 'absolute';
        card.style.right = '12px';
        card.style.top = '12px';
        card.style.left = 'auto';
        card.style.bottom = 'auto';
        card.style.maxWidth = '280px';
    }
}

function matchTypeLabel(type: RecallResult['matchType']): string {
    switch (type) {
        case 'keyword': return '키워드';
        case 'tag-bridge': return '태그';
        case 'cooccurrence': return '연관';
        case 'synonym': return '유의어';
    }
}

function highlightTokens(html: string, tokens: string[]): string {
    let result = html;
    for (const token of tokens) {
        if (token.length < 2) continue;
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        result = result.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
    }
    return result;
}

function escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ============================================================================
// 데이터 영속성
// ============================================================================

export async function loadContextRecallData(apiUrl: string): Promise<void> {
    try {
        const response = await fetch(`${apiUrl}/context-recall`);
        if (!response.ok) return;

        const data = await response.json();

        if (data.encrypted && isCryptoInitialized()) {
            isE2EProject = true;
            const { decryptContextRecallData } = await import('./crypto');
            const decrypted = await decryptContextRecallData(data.encrypted);
            applyLoadedData(decrypted);
        } else if (data && !data.encrypted) {
            applyLoadedData(data);
        }
    } catch (error) {
        console.error('[ContextRecall] Failed to load data:', error);
    }
}

function applyLoadedData(data: any): void {
    if (data.cooccurrence && typeof data.cooccurrence === 'object') {
        recallState.cooccurrence.clear();
        for (const [key, val] of Object.entries(data.cooccurrence)) {
            recallState.cooccurrence.set(key, val as number);
        }
        rebuildCooccurrenceIndex();
    }

    if (data.synonyms && typeof data.synonyms === 'object') {
        recallState.synonyms.clear();
        for (const [word, syns] of Object.entries(data.synonyms)) {
            recallState.synonyms.set(word, new Set(syns as string[]));
        }
    }

    console.log(`[ContextRecall] Data loaded: ${recallState.cooccurrence.size} co-occurrences, ${recallState.synonyms.size} synonym groups`);
}

export function scheduleRecallSave(): void {
    if (recallSaveTimer) clearTimeout(recallSaveTimer);
    recallSaveTimer = setTimeout(() => saveContextRecallData(), CONTEXT_RECALL_SAVE_DEBOUNCE_MS);
}

async function saveContextRecallData(): Promise<void> {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;
    const apiUrl = `/api/files/${projectId}`;

    const payload = serializeRecallData();

    try {
        if (isE2EProject && isCryptoInitialized()) {
            const { encryptContextRecallData } = await import('./crypto');
            const encrypted = await encryptContextRecallData(payload);
            await fetch(`${apiUrl}/context-recall`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ encrypted }),
            });
        } else {
            await fetch(`${apiUrl}/context-recall`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
        }
    } catch (error) {
        console.error('[ContextRecall] Failed to save data:', error);
    }
}

function serializeRecallData(): Record<string, any> {
    const cooccurrence: Record<string, number> = {};
    for (const [key, val] of recallState.cooccurrence) {
        cooccurrence[key] = val;
    }

    const synonyms: Record<string, string[]> = {};
    for (const [word, syns] of recallState.synonyms) {
        synonyms[word] = [...syns];
    }

    return { cooccurrence, synonyms };
}

// ============================================================================
// 디바운스 검색 핸들러
// ============================================================================

let searchTimer: ReturnType<typeof setTimeout> | null = null;

/** 커서 위치 기반으로 현재 타이핑 중인 줄 추출 */
function extractCursorContext(text: string, cursorPos: number): string {
    const lineStart = text.lastIndexOf('\n', cursorPos - 1) + 1;
    const lineEnd = text.indexOf('\n', cursorPos);
    const currentLine = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
    return currentLine.trim();
}

export function onEditorInput(text: string, currentTaskId: string, anchor: HTMLElement, cursorPos?: number): void {
    if (!initialized) return;

    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        const pos = cursorPos ?? text.length;
        const queryText = extractCursorContext(text, pos);
        if (queryText.trim().length < 2) {
            hideRecallCard();
            return;
        }
        const results = searchContextRecall(queryText, currentTaskId);
        showRecallCard(results, anchor);
    }, CONTEXT_RECALL_DEBOUNCE_MS);
}

export function isRecallInitialized(): boolean {
    return initialized;
}

export function getRecallState(): ContextRecallState {
    return recallState;
}
