/**
 * LaTeX 수식 확장
 *
 * - 블록 수식: $$...$$ → <div class="math-block"> (중앙 정렬, display mode)
 * - 인라인 수식: $...$ → <span class="math-inline"> (텍스트 내 삽입)
 */

declare const marked: {
    use: (options: any) => void;
} | undefined;

declare const katex: {
    renderToString: (tex: string, options?: { displayMode?: boolean; throwOnError?: boolean }) => string;
} | undefined;

const blockMathExtension = {
    name: 'blockMath',
    level: 'block' as const,
    start(src: string) {
        return src.match(/^\$\$/m)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^\$\$([\s\S]+?)\$\$/);
        if (!match) return undefined;
        return {
            type: 'blockMath',
            raw: match[0],
            tex: match[1].trim(),
        };
    },
    renderer(this: any, token: any) {
        if (typeof katex !== 'undefined') {
            try {
                return `<div class="math-block">${katex.renderToString(token.tex, { displayMode: true, throwOnError: false })}</div>\n`;
            } catch (e) { /* fallback below */ }
        }
        return `<div class="math-block"><code>$$${token.tex}$$</code></div>\n`;
    },
};

const inlineMathExtension = {
    name: 'inlineMath',
    level: 'inline' as const,
    start(src: string) {
        return src.match(/\$/)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^\$([^\$\n]+?)\$/);
        if (!match) return undefined;
        return {
            type: 'inlineMath',
            raw: match[0],
            tex: match[1].trim(),
        };
    },
    renderer(this: any, token: any) {
        if (typeof katex !== 'undefined') {
            try {
                return `<span class="math-inline">${katex.renderToString(token.tex, { displayMode: false, throwOnError: false })}</span>`;
            } catch (e) { /* fallback below */ }
        }
        return `<span class="math-inline"><code>$${token.tex}$</code></span>`;
    },
};

export function registerMathExtensions(): void {
    if (typeof marked !== 'undefined' && marked.use) {
        marked.use({ extensions: [blockMathExtension, inlineMathExtension] });
    }
}
