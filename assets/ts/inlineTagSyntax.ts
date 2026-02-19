/**
 * 인라인 태그 마크다운 확장
 *
 * [텍스트]{#tag1 #tag2} 커스텀 문법을 marked.js 확장으로 구현합니다.
 * 미리보기에서 하이라이트 + 태그 칩으로 렌더링되며,
 * 태그는 자동 추출되어 task.tags[]에 병합됩니다.
 */

declare const marked: {
    use: (options: any) => void;
} | undefined;

/** 에디터 호환 인터페이스 (textarea, MonacoEditorAdapter 공용) */
export interface TagEditorLike {
    value: string;
    selectionStart: number;
    selectionEnd: number;
    setRangeText(text: string, start: number, end: number, selectMode?: string): void;
    focus(): void;
    setSelectionRange(start: number, end: number): void;
}

/** 태그 매칭 정규식 (한글, 영문, 슬래시 계층 지원) */
const TAG_PATTERN = /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/;

// marked.js inline extension — [text]{#tag} 문법
export const inlineTagExtension = {
    name: 'inlineTag',
    level: 'inline' as const,
    start(src: string) {
        return src.indexOf('[');
    },
    tokenizer(this: any, src: string) {
        if (src[0] !== '[') return undefined;

        let depth = 0;
        let pos = 1; // '[' 이후부터

        while (pos < src.length) {
            const ch = src[pos];

            if (ch === '\\') {
                pos += 2;
                continue;
            }

            if (ch === '[') {
                depth++;
                pos++;
            } else if (ch === ']') {
                const afterClose = src.substring(pos + 1);
                const tagMatch = afterClose.match(TAG_PATTERN);

                if (depth === 0) {
                    if (tagMatch) {
                        const text = src.substring(1, pos);
                        if (!text) return undefined;
                        const token = {
                            type: 'inlineTag',
                            raw: src.substring(0, pos + 1 + tagMatch[0].length),
                            text,
                            tags: tagMatch[1].split(/\s+/).map((t: string) => t.replace(/^#/, '')),
                            tokens: [] as any[],
                        };
                        this.lexer.inlineTokens(token.text, token.tokens);
                        return token;
                    } else {
                        pos++;
                    }
                } else {
                    if (tagMatch) {
                        depth--;
                        pos = pos + 1 + tagMatch[0].length;
                    } else {
                        depth--;
                        pos++;
                    }
                }
            } else {
                pos++;
            }
        }
        return undefined;
    },
    renderer(this: any, token: any) {
        const tagChips = token.tags
            .map((t: string) => {
                const leaf = t.split('/').pop();
                return `<span class="inline-tag-chip" data-tag="${t}" title="${t}">${leaf}</span>`;
            })
            .join('');
        const innerHtml = this.parser.parseInline(token.tokens);
        return `<mark class="inline-tagged" data-tags="${token.tags.join(',')}">${innerHtml}<sup class="inline-tag-badges">${tagChips}</sup></mark>`;
    }
};

/**
 * marked.js에 인라인 태그 확장을 등록합니다.
 * 여러 번 호출해도 안전합니다.
 */
export function registerInlineTagExtension(): void {
    if (typeof marked !== 'undefined' && marked.use) {
        marked.use({ extensions: [inlineTagExtension] });
    }
}

/**
 * description 문자열에서 모든 ]{#tag1 #tag2} 닫는 패턴의 태그를 추출합니다.
 */
const CLOSING_TAG_REGEX = /\]\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/g;

export function extractInlineTags(markdown: string): string[] {
    const tags = new Set<string>();
    let match;
    while ((match = CLOSING_TAG_REGEX.exec(markdown)) !== null) {
        match[1].split(/\s+/).forEach(t => tags.add(t.replace(/^#/, '')));
    }
    CLOSING_TAG_REGEX.lastIndex = 0;
    return Array.from(tags);
}

/**
 * 에디터에서 선택된 텍스트를 [선택]{#} 구문으로 감싸고,
 * 태그 입력 위치에 커서를 배치합니다.
 */
export function wrapSelectionWithTagSyntax(editor: TagEditorLike): void {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);

    if (!selectedText.trim()) return;

    const wrapped = `[${selectedText}]{#}`;
    const cursorPos = start + wrapped.length - 1;

    editor.setRangeText(wrapped, start, end, 'end');
    editor.focus();
    editor.setSelectionRange(cursorPos, cursorPos);
}

/**
 * 커서/선택 위치를 기준으로 감싸고 있는 인라인 태그 구문을 찾아 제거합니다.
 * [텍스트]{#tag1 #tag2} 를 텍스트만 남기고 제거합니다.
 * @returns true: 해제 성공, false: 태그 구문을 찾지 못함
 */
export function unwrapTagSyntax(editor: TagEditorLike): boolean {
    const value = editor.value;
    const cursor = editor.selectionStart;

    const pattern = /\[([^\]]*)\]\{#[^}]*\}/g;
    let match;
    while ((match = pattern.exec(value)) !== null) {
        const blockStart = match.index;
        const blockEnd = blockStart + match[0].length;
        if (cursor >= blockStart && cursor <= blockEnd) {
            const innerText = match[1];
            editor.setRangeText(innerText, blockStart, blockEnd, 'end');
            editor.focus();
            editor.setSelectionRange(blockStart, blockStart + innerText.length);
            return true;
        }
    }

    return false;
}

/**
 * 선택된 텍스트의 인라인 태그 구문을 토글합니다.
 * - 태그 구문 내부에 있으면: 태그 제거 (unwrap)
 * - 선택된 텍스트가 있으면: 태그 구문으로 감싸기 (wrap)
 */
export function toggleTagSyntax(editor: TagEditorLike): void {
    if (unwrapTagSyntax(editor)) return;
    wrapSelectionWithTagSyntax(editor);
}
