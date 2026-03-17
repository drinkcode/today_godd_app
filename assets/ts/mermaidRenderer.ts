/**
 * Mermaid 다이어그램 렌더링 유틸리티
 *
 * marked.parse() 결과에서 <pre><code class="language-mermaid"> 블록을 찾아
 * <div class="mermaid"> 로 교체 후 mermaid.run() 호출
 */

declare const mermaid: {
    initialize: (config: Record<string, unknown>) => void;
    run: (config?: { nodes?: NodeListOf<Element> }) => Promise<void>;
} | undefined;

let mermaidInitialized = false;

function ensureMermaidInit(): void {
    if (!mermaidInitialized && typeof mermaid !== 'undefined') {
        mermaid.initialize({ startOnLoad: false, theme: 'default' });
        mermaidInitialized = true;
    }
}

export function renderMermaidBlocks(container: HTMLElement): void {
    const mermaidBlocks = container.querySelectorAll('pre code.language-mermaid');
    if (mermaidBlocks.length === 0) return;

    mermaidBlocks.forEach((codeEl) => {
        const pre = codeEl.parentElement;
        if (!pre) return;
        const div = document.createElement('div');
        div.className = 'mermaid';
        div.textContent = codeEl.textContent || '';
        pre.replaceWith(div);
    });

    if (typeof mermaid !== 'undefined') {
        ensureMermaidInit();
        mermaid.run({ nodes: container.querySelectorAll('.mermaid') });
    }
}
