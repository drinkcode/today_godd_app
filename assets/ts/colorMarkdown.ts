/**
 * 색상 마크다운 확장
 *
 * - 색상 제목: `#R 제목`, `##B 제목`, `###G 제목`, `####O 제목`
 * - 색상 텍스트: `*R*텍스트*R*` → <strong> with color
 * - 하이라이트 제목: `#HR 제목`, `##HB 제목` 등 → 배경색 하이라이트
 * - 하이라이트 텍스트: `*HR*텍스트*HR*` → <mark> with background color
 *
 * 색상 코드는 대소문자 구분 없음.
 */

declare const marked: {
    use: (options: any) => void;
} | undefined;

const COLOR_MAP: Record<string, string> = {
    R: '#C0392B',
    B: '#26619C',
    G: '#E6A817',
    O: '#2A9D8F',
    P: '#6B5B95',
};

const HIGHLIGHT_MAP: Record<string, string> = {
    R: '#F9D5D3',
    B: '#D0E1F9',
    G: '#FDF2C5',
    O: '#D0F0EB',
    P: '#E2DDF0',
};

const colorHeadingExtension = {
    name: 'colorHeading',
    level: 'block' as const,
    start(src: string) {
        return src.match(/^#{1,4}[RrBbGgOoPp]\s/m)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^(#{1,4})([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
        if (!match) return undefined;
        const token = {
            type: 'colorHeading',
            raw: match[0],
            depth: match[1].length,
            colorCode: match[2].toUpperCase(),
            text: match[3].trim(),
            tokens: [] as any[],
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
    },
    renderer(this: any, token: any) {
        const color = COLOR_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth} style="color:${color}">${inner}</h${token.depth}>\n`;
    },
};

const colorTextExtension = {
    name: 'colorText',
    level: 'inline' as const,
    start(src: string) {
        return src.match(/\*[RrBbGgOoPp]\*/)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^\*([RrBbGgOoPp])\*([\s\S]+?)\*([RrBbGgOoPp])\*/);
        if (!match) return undefined;
        if (match[1].toUpperCase() !== match[3].toUpperCase()) return undefined;
        const token = {
            type: 'colorText',
            raw: match[0],
            colorCode: match[1].toUpperCase(),
            text: match[2],
            tokens: [] as any[],
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
    },
    renderer(this: any, token: any) {
        const color = COLOR_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<strong style="color:${color}">${inner}</strong>`;
    },
};

const highlightHeadingExtension = {
    name: 'highlightHeading',
    level: 'block' as const,
    start(src: string) {
        return src.match(/^#{1,4}[Hh][RrBbGgOoPp]\s/m)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^(#{1,4})[Hh]([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
        if (!match) return undefined;
        const token = {
            type: 'highlightHeading',
            raw: match[0],
            depth: match[1].length,
            colorCode: match[2].toUpperCase(),
            text: match[3].trim(),
            tokens: [] as any[],
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
    },
    renderer(this: any, token: any) {
        const bg = HIGHLIGHT_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth}><span style="background-color:${bg};padding:0 4px;border-radius:3px">${inner}</span></h${token.depth}>\n`;
    },
};

const highlightTextExtension = {
    name: 'highlightText',
    level: 'inline' as const,
    start(src: string) {
        return src.match(/\*[Hh][RrBbGgOoPp]\*/)?.index;
    },
    tokenizer(this: any, src: string) {
        const match = src.match(/^\*[Hh]([RrBbGgOoPp])\*([\s\S]+?)\*[Hh]([RrBbGgOoPp])\*/);
        if (!match) return undefined;
        if (match[1].toUpperCase() !== match[3].toUpperCase()) return undefined;
        const token = {
            type: 'highlightText',
            raw: match[0],
            colorCode: match[1].toUpperCase(),
            text: match[2],
            tokens: [] as any[],
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
    },
    renderer(this: any, token: any) {
        const bg = HIGHLIGHT_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<mark style="background-color:${bg};padding:0 2px;border-radius:2px">${inner}</mark>`;
    },
};

export function registerColorExtensions(): void {
    if (typeof marked !== 'undefined' && marked.use) {
        marked.use({ extensions: [
            colorHeadingExtension, colorTextExtension,
            highlightHeadingExtension, highlightTextExtension,
        ] });
    }
}
