/**
 * Task Detail Page — markdown rendering only (read-only view)
 *
 * Standalone bundle: loaded only on /project/:pid/t/:tid/:slug pages
 */

declare const marked: {
  parse: (markdown: string) => string;
  setOptions: (options: any) => void;
  use: (options: any) => void;
} | undefined;

import DOMPurify from 'dompurify';
import { registerInlineTagExtension } from './inlineTagSyntax';
import { registerColorExtensions } from './colorMarkdown';
import { decryptRenderedImages } from './imageDecrypt';
import { renderMermaidBlocks } from './mermaidRenderer';
import { registerMathExtensions } from './mathRenderer';
import { isHtmlContent, isMhtmlContent, parseMhtml, renderHtmlPreview } from './htmlRenderer';

declare const hljs: {
  highlight: (code: string, options: { language: string }) => { value: string };
  getLanguage: (lang: string) => any;
} | undefined;

/* ==========================================================================
   Markdown rendering
   ========================================================================== */

function renderMarkdownContent(): void {
  const el = document.getElementById('taskDescriptionContent');
  if (!el) return;

  const raw = el.dataset.raw || '';
  if (!raw) return;

  // HTML/MHTML 감지 → sandboxed iframe 렌더링
  if (isMhtmlContent(raw)) {
    renderHtmlPreview(el, parseMhtml(raw));
    return;
  }
  if (isHtmlContent(raw)) {
    renderHtmlPreview(el, raw);
    return;
  }

  if (typeof marked !== 'undefined') {
    marked.setOptions({
      breaks: true,
      gfm: true,
      highlight: typeof hljs !== 'undefined'
        ? (code: string, lang: string) => {
            if (lang && hljs!.getLanguage(lang)) {
              return hljs!.highlight(code, { language: lang }).value;
            }
            return code;
          }
        : undefined,
    });
    registerInlineTagExtension();
    registerColorExtensions();
    registerMathExtensions();

    let processed = convertYouTubeLinks(raw);
    processed = processed.replace(/\n\n(\n+)/g, (match) => {
      const extra = match.length - 2;
      let result = '\n\n';
      for (let i = 0; i < extra; i++) result += '&nbsp;\n\n';
      return result;
    });
    el.innerHTML = DOMPurify.sanitize(marked.parse(processed), {
      ALLOWED_TAGS: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
        'strong', 'em', 'u', 's', 'mark', 'code', 'pre',
        'ul', 'ol', 'li', 'blockquote', 'a', 'img',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'div', 'span', 'sup', 'sub', 'iframe'
      ],
      ALLOWED_ATTR: [
        'href', 'src', 'alt', 'title', 'class', 'style',
        'data-tag', 'data-tags', 'frameborder', 'allowfullscreen', 'allow'
      ],
      ALLOW_DATA_ATTR: true
    });
    decryptRenderedImages(el);
    renderMermaidBlocks(el);
    if (typeof hljs !== 'undefined') {
      el.querySelectorAll('pre code').forEach((block) => {
        (hljs as any).highlightElement(block as HTMLElement);
      });
    }
  }
}

function convertYouTubeLinks(text: string): string {
  const lines = text.split('\n');
  return lines.map(line => {
    const trimmed = line.trim();
    const patterns = [
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];

    for (const pattern of patterns) {
      const match = trimmed.match(pattern);
      if (match && match[1] && trimmed.match(/^https?:\/\//)) {
        return `<div class="youtube-embed-container"><iframe src="https://www.youtube.com/embed/${match[1]}" frameborder="0" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
      }
    }
    return line;
  }).join('\n');
}

/* ==========================================================================
   Init
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  renderMarkdownContent();
});
