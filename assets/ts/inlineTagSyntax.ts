/**
 * 인라인 태그 마크다운 확장
 *
 * ==텍스트=={#tag1 #tag2} 커스텀 문법을 marked.js 확장으로 구현합니다.
 * 미리보기에서 하이라이트 + 태그 칩으로 렌더링되며,
 * 태그는 자동 추출되어 task.tags[]에 병합됩니다.
 */

declare const marked: {
    use: (options: any) => void;
} | undefined;

// marked.js inline extension
export const inlineTagExtension = {
    name: 'inlineTag',
    level: 'inline' as const,
    start(src: string) {
        return src.indexOf('==');
    },
    tokenizer(this: any, src: string) {
        if (src.substring(0, 2) !== '==') return undefined;
        if (src.length > 2 && src[2] === '{') return undefined; // =={는 닫는 구분자

        let depth = 0;
        let pos = 2; // 여는 == 이후부터

        while (pos < src.length - 1) {
            if (src[pos] === '=' && src[pos + 1] === '=') {
                if (pos + 3 < src.length && src[pos + 2] === '{' && src[pos + 3] === '#') {
                    // 닫는 구분자 =={#...}
                    if (depth === 0) {
                        // 매칭되는 닫는 구분자 발견
                        const text = src.substring(2, pos);
                        if (!text) return undefined;
                        const tagMatch = src.substring(pos + 2).match(
                            /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/
                        );
                        if (!tagMatch) return undefined;
                        const token = {
                            type: 'inlineTag',
                            raw: src.substring(0, pos + 2 + tagMatch[0].length),
                            text,
                            tags: tagMatch[1].split(/\s+/).map((t: string) => t.replace(/^#/, '')),
                            tokens: [] as any[],
                        };
                        this.lexer.inlineTokens(token.text, token.tokens);
                        return token;
                    }
                    // 내부 블록의 닫는 구분자 → 깊이 감소 + 건너뛰기
                    depth--;
                    const skip = src.substring(pos + 2).match(
                        /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/
                    );
                    pos = pos + 2 + (skip ? skip[0].length : 1);
                } else {
                    // 여는 구분자 == → 깊이 증가
                    depth++;
                    pos += 2;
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
 * description 문자열에서 모든 =={#tag1 #tag2} 닫는 패턴의 태그를 추출합니다.
 * 중첩 구문에서도 모든 블록의 태그를 추출합니다.
 */
const CLOSING_TAG_REGEX = /==\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/g;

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
 * 에디터에서 선택된 텍스트를 ==선택=={#} 구문으로 감싸고,
 * 태그 입력 위치에 커서를 배치합니다.
 * HTMLTextAreaElement와 MonacoEditorAdapter 모두 지원합니다.
 */
export function wrapSelectionWithTagSyntax(editor: { value: string; selectionStart: number; selectionEnd: number; setRangeText(text: string, start: number, end: number, selectMode?: string): void; focus(): void; setSelectionRange(start: number, end: number): void }): void {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);

    if (!selectedText.trim()) return; // 선택 없으면 무시

    const wrapped = `==${selectedText}=={#}`;
    const cursorPos = start + wrapped.length - 1; // } 앞, # 뒤에 커서

    editor.setRangeText(wrapped, start, end, 'end');
    editor.focus();
    editor.setSelectionRange(cursorPos, cursorPos); // {#|} 위치
}
