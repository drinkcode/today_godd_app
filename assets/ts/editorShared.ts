/**
 * 에디터 공유 모듈 — 모달 에디터와 에디터 모드에서 공통으로 사용하는 함수
 */

import { convertYouTubeLinks } from './utils';
import { decryptRenderedImages } from './imageDecrypt';
import { renderMermaidBlocks } from './mermaidRenderer';
import { isHtmlContent, isMhtmlContent, parseMhtml, renderHtmlPreview } from './htmlRenderer';

declare const marked: {
    parse: (markdown: string) => string;
    setOptions: (options: any) => void;
    use: (options: any) => void;
} | undefined;

declare const hljs: {
    highlight: (code: string, options: { language: string }) => { value: string };
    getLanguage: (lang: string) => any;
    highlightElement: (element: HTMLElement) => void;
} | undefined;

/**
 * 마크다운 텍스트를 HTML로 렌더링하여 요소에 삽입합니다.
 * YouTube 링크 변환, 연속 빈 줄 처리, 코드 하이라이팅을 포함합니다.
 */
export function renderMarkdownPreview(element: HTMLElement, rawContent: string): void {
    if (isMhtmlContent(rawContent)) {
        renderHtmlPreview(element, parseMhtml(rawContent));
        return;
    }
    if (isHtmlContent(rawContent)) {
        renderHtmlPreview(element, rawContent);
        return;
    }

    let content = convertYouTubeLinks(rawContent);
    content = content.replace(/\n\n(\n+)/g, (match) => {
        const extra = match.length - 2;
        let result = '\n\n';
        for (let i = 0; i < extra; i++) result += '&nbsp;\n\n';
        return result;
    });
    element.innerHTML = marked ? marked.parse(content) : content;
    decryptRenderedImages(element);
    renderMermaidBlocks(element);
    if (typeof hljs !== 'undefined') {
        element.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block as HTMLElement);
        });
    }
}

/**
 * marked.js 초기 설정
 */
export function initMarkedOptions(): void {
    if (marked) {
        marked.setOptions({
            breaks: true,
            gfm: true,
            sanitize: false,
            highlight: function(code: string, lang: string) {
                if (hljs && lang && hljs.getLanguage(lang)) {
                    try {
                        return hljs.highlight(code, { language: lang }).value;
                    } catch (err) {
                        console.error('Highlight.js error:', err);
                    }
                }
                return code;
            }
        });
    }
}
