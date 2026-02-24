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

import { registerInlineTagExtension } from './inlineTagSyntax';
import { registerColorExtensions } from './colorMarkdown';
import { decryptRenderedImages } from './imageDecrypt';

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

  if (typeof marked !== 'undefined') {
    if (typeof hljs !== 'undefined') {
      marked.setOptions({
        highlight: (code: string, lang: string) => {
          if (lang && hljs.getLanguage(lang)) {
            return hljs.highlight(code, { language: lang }).value;
          }
          return code;
        },
      });
    }
    registerInlineTagExtension();
    registerColorExtensions();

    const processed = convertYouTubeLinks(raw);
    el.innerHTML = marked.parse(processed);
    decryptRenderedImages(el);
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
