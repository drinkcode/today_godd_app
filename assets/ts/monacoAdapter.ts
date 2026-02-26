/**
 * Monaco Editor Adapter
 *
 * textarea와 동일한 API를 노출하여 기존 코드(modal.ts, imageUpload.ts,
 * inlineTagSyntax.ts)가 최소 변경으로 동작하도록 합니다.
 *
 * 핵심 전략:
 * - 숨겨진 원본 textarea에 항상 값을 동기화
 * - input/scroll 이벤트를 textarea에 dispatch하여 기존 리스너 유지
 */

import { isMobile } from './mobileEditor';

/* ==========================================================================
   공유 인터페이스 — textarea와 MonacoEditorAdapter 공통 API
   ========================================================================== */

/**
 * imageUpload.ts, inlineTagSyntax.ts 등에서 textarea 대신 사용할 수 있는
 * 공통 에디터 인터페이스입니다.
 */
export interface EditorLike {
    value: string;
    selectionStart: number;
    selectionEnd: number;
    setRangeText(text: string, start: number, end: number, selectMode?: string): void;
    setSelectionRange(start: number, end: number): void;
    focus(): void;
}

/* ==========================================================================
   타입 선언
   ========================================================================== */

type MonacoLib = typeof import('monaco-editor');
type MonacoEditor = import('monaco-editor').editor.IStandaloneCodeEditor;

/* ==========================================================================
   Monaco CDN 로드
   ========================================================================== */

let monacoReadyPromise: Promise<MonacoLib> | null = null;

/**
 * CDN에서 Monaco를 lazy-load합니다.
 * 싱글턴 Promise로 캐시되어 최초 한 번만 로드합니다.
 */
export function loadMonaco(): Promise<MonacoLib> {
    if (monacoReadyPromise) return monacoReadyPromise;

    monacoReadyPromise = new Promise<MonacoLib>((resolve, reject) => {
        const amdRequire = (window as any).require;
        if (!amdRequire) {
            reject(new Error('Monaco loader not found. Check CDN script in root.html.heex'));
            return;
        }
        amdRequire.config({
            paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' }
        });
        amdRequire(['vs/editor/editor.main'], () => {
            resolve((window as any).monaco as MonacoLib);
        });
    });

    return monacoReadyPromise;
}

/**
 * Monaco를 사용해야 하는지 판단합니다.
 * 모바일에서는 성능/UX상 textarea를 유지합니다.
 */
export function shouldUseMonaco(): boolean {
    return !isMobile();
}

/* ==========================================================================
   MonacoEditorAdapter
   ========================================================================== */

/**
 * Monaco Editor를 감싸고 textarea 호환 API를 제공하는 어댑터.
 *
 * 사용하는 기존 코드의 패턴:
 * - textarea.value (읽기/쓰기)
 * - textarea.selectionStart / selectionEnd
 * - textarea.setRangeText(text, start, end)
 * - textarea.setSelectionRange(start, end)
 * - textarea.focus()
 * - textarea 'input' event → split 미리보기
 * - textarea 'scroll' event → 스크롤 동기화
 */
export class MonacoEditorAdapter {
    private editor: MonacoEditor | null = null;
    private container: HTMLElement;
    private hiddenTextarea: HTMLTextAreaElement;
    private _suppressSync = false;

    public disabled: boolean = false;

    constructor(container: HTMLElement, hiddenTextarea: HTMLTextAreaElement) {
        this.container = container;
        this.hiddenTextarea = hiddenTextarea;
    }

    /**
     * Monaco 에디터 인스턴스를 생성합니다.
     * openEditTaskModal() 등에서 loadMonaco() 완료 후 호출합니다.
     */
    async init(monacoLib: MonacoLib, initialValue: string): Promise<void> {
        this.editor = monacoLib.editor.create(this.container, {
            value: initialValue,
            language: 'markdown',
            theme: 'vs',
            minimap: { enabled: false },
            wordWrap: 'on',
            lineNumbers: 'off',
            folding: false,
            scrollBeyondLastLine: false,
            renderLineHighlight: 'none',
            overviewRulerLanes: 0,
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            fontSize: 14,
            lineHeight: 22,
            fontFamily: "'Noto Sans KR', sans-serif",
            padding: { top: 12, bottom: 12 },
            automaticLayout: true,
            quickSuggestions: false,
            suggestOnTriggerCharacters: false,
            wordBasedSuggestions: 'off',
            parameterHints: { enabled: false },
            scrollbar: {
                vertical: 'auto',
                horizontal: 'hidden',
                verticalScrollbarSize: 8,
            },
        });

        // 마크다운 문법 자동 감싸기: 선택 텍스트가 있을 때 특정 문자 입력 시 감싸기
        const SURROUND_PAIRS: Record<string, [string, string]> = {
            '*': ['*', '*'],
            '~': ['~~', '~~'],
            '`': ['`', '`'],
            '$': ['$', '$'],
        };

        this.editor.onKeyDown((e) => {
            const selection = this.editor!.getSelection();
            if (!selection || selection.isEmpty()) return;

            const key = e.browserEvent.key;
            const pair = SURROUND_PAIRS[key];
            if (!pair) return;

            e.preventDefault();
            e.stopPropagation();

            const model = this.editor!.getModel()!;
            const selectedText = model.getValueInRange(selection);
            const [open, close] = pair;

            this.editor!.executeEdits('surround', [{
                range: selection,
                text: open + selectedText + close,
                forceMoveMarkers: true,
            }]);
        });

        // 웹페이지 복사-붙여넣기: text/html 클립보드 감지 → HTML 소스 삽입
        this.container.addEventListener('paste', (e: ClipboardEvent) => {
            const htmlData = e.clipboardData?.getData('text/html');
            if (!htmlData) return;
            // 최소한의 HTML 구조가 있는지 확인 (단순 서식 텍스트 제외)
            if (!/<(html|head|body|style|div|table|section)/i.test(htmlData)) return;

            e.preventDefault();
            e.stopPropagation();

            this.editor!.executeEdits('paste-html', [{
                range: this.editor!.getSelection()!,
                text: htmlData,
                forceMoveMarkers: true,
            }]);
        }, true);

        // 내용 변경 시 hidden textarea 동기화 + input 이벤트 dispatch
        this.editor.onDidChangeModelContent(() => {
            if (this._suppressSync) return;
            this.hiddenTextarea.value = this.editor!.getValue();
            this.hiddenTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        });

        // 스크롤 변경 시 scroll 이벤트 dispatch (split 스크롤 동기화용)
        this.editor.onDidScrollChange(() => {
            this.hiddenTextarea.dispatchEvent(new Event('scroll', { bubbles: false }));
        });
    }

    /* ===== textarea 호환 프로퍼티 ===== */

    get value(): string {
        return this.editor ? this.editor.getValue() : this.hiddenTextarea.value;
    }

    set value(newValue: string) {
        if (this.editor) {
            this._suppressSync = true;
            const model = this.editor.getModel();
            if (model) {
                const fullRange = model.getFullModelRange();
                this.editor.executeEdits('adapter', [{
                    range: fullRange,
                    text: newValue,
                    forceMoveMarkers: true,
                }]);
            }
            this._suppressSync = false;
        }
        this.hiddenTextarea.value = newValue;
    }

    get selectionStart(): number {
        if (!this.editor) return this.hiddenTextarea.selectionStart;
        const model = this.editor.getModel();
        const sel = this.editor.getSelection();
        if (!model || !sel) return 0;
        return model.getOffsetAt(sel.getStartPosition());
    }

    get selectionEnd(): number {
        if (!this.editor) return this.hiddenTextarea.selectionEnd;
        const model = this.editor.getModel();
        const sel = this.editor.getSelection();
        if (!model || !sel) return 0;
        return model.getOffsetAt(sel.getEndPosition());
    }

    /* ===== textarea 호환 메서드 ===== */

    setSelectionRange(start: number, end: number): void {
        if (!this.editor) {
            this.hiddenTextarea.setSelectionRange(start, end);
            return;
        }
        const model = this.editor.getModel();
        if (!model) return;
        const startPos = model.getPositionAt(start);
        const endPos = model.getPositionAt(end);
        this.editor.setSelection({
            startLineNumber: startPos.lineNumber,
            startColumn: startPos.column,
            endLineNumber: endPos.lineNumber,
            endColumn: endPos.column,
        });
    }

    setRangeText(text: string, start: number, end: number): void {
        if (!this.editor) {
            this.hiddenTextarea.setRangeText(text, start, end);
            return;
        }
        const model = this.editor.getModel();
        if (!model) return;
        const startPos = model.getPositionAt(start);
        const endPos = model.getPositionAt(end);
        this.editor.executeEdits('adapter', [{
            range: {
                startLineNumber: startPos.lineNumber,
                startColumn: startPos.column,
                endLineNumber: endPos.lineNumber,
                endColumn: endPos.column,
            },
            text: text,
            forceMoveMarkers: true,
        }]);
        this.hiddenTextarea.value = this.editor.getValue();
        this.hiddenTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    focus(): void {
        if (this.editor) {
            this.editor.focus();
        } else {
            this.hiddenTextarea.focus();
        }
    }

    /* ===== 스크롤 API (split 동기화용) ===== */

    get scrollTop(): number {
        return this.editor ? this.editor.getScrollTop() : this.hiddenTextarea.scrollTop;
    }

    set scrollTop(val: number) {
        if (this.editor) {
            this.editor.setScrollTop(val);
        } else {
            this.hiddenTextarea.scrollTop = val;
        }
    }

    get scrollHeight(): number {
        return this.editor ? this.editor.getScrollHeight() : this.hiddenTextarea.scrollHeight;
    }

    get clientHeight(): number {
        return this.editor
            ? this.editor.getLayoutInfo().height
            : this.hiddenTextarea.clientHeight;
    }

    /* ===== Monaco 전용 API ===== */

    /** Monaco 인스턴스 직접 접근 (paste 이벤트 등) */
    getMonacoEditor(): MonacoEditor | null {
        return this.editor;
    }

    /** 숨겨진 textarea 접근 */
    getTextarea(): HTMLTextAreaElement {
        return this.hiddenTextarea;
    }

    /** 컨테이너 요소 접근 */
    getContainer(): HTMLElement {
        return this.container;
    }

    /** 에디터 표시/숨김 */
    setVisible(visible: boolean): void {
        this.container.style.display = visible ? 'block' : 'none';
        if (visible && this.editor) {
            // DOM reflow 후 layout 재계산 (split 모드 전환 시 필요)
            requestAnimationFrame(() => {
                this.editor?.layout();
            });
        }
    }

    /** 읽기 전용 모드 */
    setReadOnly(readOnly: boolean): void {
        this.disabled = readOnly;
        this.editor?.updateOptions({ readOnly });
    }

    /** 레이아웃 갱신 */
    layout(): void {
        this.editor?.layout();
    }

    /** 메모리 해제 — 모달 닫을 때 반드시 호출 */
    dispose(): void {
        if (this.editor) {
            this.editor.dispose();
            this.editor = null;
        }
    }
}
