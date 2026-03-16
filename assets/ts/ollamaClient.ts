/**
 * Ollama 로컬 LLM 클라이언트
 * 브라우저에서 localhost:11434로 직접 통신
 * 모델 카탈로그 + OS별 원클릭 설치 + 모델 pull
 */

// ── 타입 ──────────────────────────────────────────────────────

export interface OllamaModelInfo {
    id: string;
    label: string;
    short: string;
}

interface OllamaChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

interface OllamaCatalogModel {
    name: string;
    label: string;
    params: string;
    size: string;
    vramRequired: string;   // GPU VRAM 권장 (표시용)
    vramGB: number;         // GPU VRAM 권장 (숫자, GB) — 추천용
    category: string;
    features: string[];
    koreanSupport: boolean;
}

// ── 모델 카탈로그 ────────────────────────────────────────────

const OLLAMA_CATALOG: OllamaCatalogModel[] = [
    // 범용 — 경량
    { name: 'gemma3:4b', label: 'Gemma 3', params: '4B', size: '2.5 GB', vramRequired: '4 GB', vramGB: 4, category: '범용', features: ['멀티모달', '128K 컨텍스트', '140개 언어'], koreanSupport: true },
    { name: 'llama3.2:3b', label: 'Llama 3.2', params: '3B', size: '1.9 GB', vramRequired: '4 GB', vramGB: 4, category: '범용', features: ['초경량', 'Meta'], koreanSupport: false },
    { name: 'llama3.1:8b', label: 'Llama 3.1', params: '8B', size: '4.7 GB', vramRequired: '6 GB', vramGB: 6, category: '범용', features: ['범용', 'Meta'], koreanSupport: false },
    { name: 'mistral:7b', label: 'Mistral', params: '7B', size: '4.1 GB', vramRequired: '6 GB', vramGB: 6, category: '범용', features: ['빠름', 'Mistral AI'], koreanSupport: false },
    { name: 'phi4:14b', label: 'Phi 4', params: '14B', size: '8.4 GB', vramRequired: '10 GB', vramGB: 10, category: '범용', features: ['추론 특화', 'Microsoft'], koreanSupport: false },
    { name: 'llama3.1:70b', label: 'Llama 3.1', params: '70B', size: '40 GB', vramRequired: '48 GB', vramGB: 48, category: '범용', features: ['고성능', 'Meta'], koreanSupport: false },

    // 한국어 우수
    { name: 'qwen3.5:4b', label: 'Qwen 3.5', params: '4B', size: '2.6 GB', vramRequired: '4 GB', vramGB: 4, category: '범용', features: ['한국어 우수', 'Alibaba'], koreanSupport: true },
    { name: 'qwen3.5:9b', label: 'Qwen 3.5', params: '9B', size: '5.5 GB', vramRequired: '8 GB', vramGB: 8, category: '범용', features: ['한국어 우수', 'Alibaba'], koreanSupport: true },

    // 추론
    { name: 'deepseek-r1:7b', label: 'DeepSeek R1', params: '7B', size: '4.7 GB', vramRequired: '6 GB', vramGB: 6, category: '추론', features: ['체인오브씽킹', '수학/논리'], koreanSupport: false },
    { name: 'deepseek-r1:14b', label: 'DeepSeek R1', params: '14B', size: '9.0 GB', vramRequired: '10 GB', vramGB: 10, category: '추론', features: ['체인오브씽킹', '수학/논리'], koreanSupport: false },

    // 코딩
    { name: 'qwen2.5-coder:7b', label: 'Qwen Coder', params: '7B', size: '4.7 GB', vramRequired: '6 GB', vramGB: 6, category: '코딩', features: ['코드 생성', 'Alibaba'], koreanSupport: false },

    // 멀티모달
    { name: 'gemma3:12b', label: 'Gemma 3', params: '12B', size: '7.6 GB', vramRequired: '10 GB', vramGB: 10, category: '멀티모달', features: ['이미지+텍스트', '128K', 'Google'], koreanSupport: true },
    { name: 'gemma3:27b', label: 'Gemma 3', params: '27B', size: '16.9 GB', vramRequired: '20 GB', vramGB: 20, category: '멀티모달', features: ['이미지+텍스트', '128K', 'Google'], koreanSupport: true },
];

// ── 상태 ──────────────────────────────────────────────────────

const OLLAMA_URL_KEY = 'gantt_ollama_url';
const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

let ollamaAvailable = false;
let cachedModels: OllamaModelInfo[] = [];

// ── URL 관리 ─────────────────────────────────────────────────

export function getOllamaUrl(): string {
    return localStorage.getItem(OLLAMA_URL_KEY)?.trim() || DEFAULT_OLLAMA_URL;
}

export function setOllamaUrl(url: string): void {
    const trimmed = url.trim();
    if (trimmed && trimmed !== DEFAULT_OLLAMA_URL) {
        localStorage.setItem(OLLAMA_URL_KEY, trimmed);
    } else {
        localStorage.removeItem(OLLAMA_URL_KEY);
    }
    ollamaAvailable = false;
    cachedModels = [];
}

// ── 연결 확인 ────────────────────────────────────────────────

export async function checkOllamaConnection(): Promise<boolean> {
    try {
        const url = getOllamaUrl();
        const res = await fetch(`${url}/api/tags`, {
            method: 'GET',
            signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) {
            ollamaAvailable = false;
            cachedModels = [];
            return false;
        }
        const data = await res.json();
        ollamaAvailable = true;
        cachedModels = parseModels(data);
        return true;
    } catch {
        ollamaAvailable = false;
        cachedModels = [];
        return false;
    }
}

export function isOllamaAvailable(): boolean {
    return ollamaAvailable;
}

// ── 모델 조회 ────────────────────────────────────────────────

function parseModels(data: any): OllamaModelInfo[] {
    const models = data?.models;
    if (!Array.isArray(models)) return [];

    return models.map((m: any) => {
        const name: string = m.name || '';
        const displayName = name.replace(/:latest$/, '');
        return {
            id: name,
            label: displayName,
            short: displayName,
        };
    });
}

export async function fetchOllamaModels(): Promise<OllamaModelInfo[]> {
    if (cachedModels.length > 0) return cachedModels;
    await checkOllamaConnection();
    return cachedModels;
}

export function getCachedOllamaModels(): OllamaModelInfo[] {
    return cachedModels;
}

// ── OS 감지 + 설치파일 다운로드 ──────────────────────────────

function detectOS(): 'windows' | 'mac' | 'linux' {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return 'windows';
    if (ua.includes('mac')) return 'mac';
    return 'linux';
}

function getOSLabel(): string {
    const os = detectOS();
    switch (os) {
        case 'windows': return 'Windows';
        case 'mac': return 'macOS';
        case 'linux': return 'Linux';
    }
}

function getOllamaDownloadUrl(): string {
    const os = detectOS();
    switch (os) {
        case 'windows': return 'https://ollama.com/download/OllamaSetup.exe';
        case 'mac': return 'https://ollama.com/download/Ollama-darwin.zip';
        case 'linux': return 'https://ollama.com/download/ollama-linux-amd64.tgz';
    }
}

export function downloadOllamaInstaller(): void {
    window.open(getOllamaDownloadUrl(), '_blank');
}

// ── 클라이언트 사양 감지 + 모델 추천 ─────────────────────────

interface ClientSpecs {
    sysRamGB: number;   // 시스템 RAM (GB)
    cpuCores: number;   // 논리 코어 수
    gpuName: string;    // GPU 이름 (WebGL)
    vramGB: number;     // 추정 VRAM (GB), 0이면 감지 불가
    hasGpu: boolean;    // 전용 GPU 유무
}

// GPU 이름에서 VRAM 추정 (주요 모델 매핑)
const GPU_VRAM_MAP: [RegExp, number][] = [
    // NVIDIA — 최신순
    [/RTX\s*50\s*90/i, 32], [/RTX\s*50\s*80/i, 16], [/RTX\s*50\s*70\s*Ti/i, 16], [/RTX\s*50\s*70/i, 12],
    [/RTX\s*50\s*60\s*Ti/i, 16], [/RTX\s*50\s*60/i, 8],
    [/RTX\s*40\s*90/i, 24], [/RTX\s*40\s*80/i, 16], [/RTX\s*40\s*70\s*Ti\s*S/i, 16], [/RTX\s*40\s*70\s*Ti/i, 12],
    [/RTX\s*40\s*70\s*S/i, 12], [/RTX\s*40\s*70/i, 12], [/RTX\s*40\s*60\s*Ti/i, 8], [/RTX\s*40\s*60/i, 8],
    [/RTX\s*30\s*90/i, 24], [/RTX\s*30\s*80\s*Ti/i, 12], [/RTX\s*30\s*80/i, 10], [/RTX\s*30\s*70\s*Ti/i, 8],
    [/RTX\s*30\s*70/i, 8], [/RTX\s*30\s*60\s*Ti/i, 8], [/RTX\s*30\s*60/i, 12],
    [/RTX\s*20\s*80\s*Ti/i, 11], [/RTX\s*20\s*80/i, 8], [/RTX\s*20\s*70/i, 8], [/RTX\s*20\s*60/i, 6],
    [/GTX\s*16\s*80/i, 6], [/GTX\s*16\s*60/i, 6], [/GTX\s*16\s*50/i, 4],
    [/GTX\s*10\s*80/i, 8], [/GTX\s*10\s*70/i, 8], [/GTX\s*10\s*60/i, 6],
    // Apple Silicon
    [/Apple\s*M4\s*Ultra/i, 192], [/Apple\s*M4\s*Max/i, 64], [/Apple\s*M4\s*Pro/i, 24], [/Apple\s*M4/i, 16],
    [/Apple\s*M3\s*Ultra/i, 192], [/Apple\s*M3\s*Max/i, 64], [/Apple\s*M3\s*Pro/i, 18], [/Apple\s*M3/i, 16],
    [/Apple\s*M2\s*Ultra/i, 192], [/Apple\s*M2\s*Max/i, 64], [/Apple\s*M2\s*Pro/i, 16], [/Apple\s*M2/i, 8],
    [/Apple\s*M1\s*Ultra/i, 128], [/Apple\s*M1\s*Max/i, 64], [/Apple\s*M1\s*Pro/i, 16], [/Apple\s*M1/i, 8],
    // AMD
    [/RX\s*7900\s*XT/i, 20], [/RX\s*7900/i, 24], [/RX\s*7800/i, 16], [/RX\s*7700/i, 12], [/RX\s*7600/i, 8],
    [/RX\s*6900/i, 16], [/RX\s*6800/i, 16], [/RX\s*6700/i, 12], [/RX\s*6600/i, 8],
];

function detectClientSpecs(): ClientSpecs {
    const sysRamGB = (navigator as any).deviceMemory || 0;
    const cpuCores = navigator.hardwareConcurrency || 0;

    // GPU 이름 감지
    let gpuName = '';
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
            const ext = (gl as any).getExtension('WEBGL_debug_renderer_info');
            if (ext) {
                gpuName = (gl as any).getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
            }
        }
    } catch {
        // 무시
    }

    // VRAM 추정
    let vramGB = 0;
    let hasGpu = false;
    if (gpuName) {
        const isIntegrated = /Intel|UHD|Iris|HD Graphics/i.test(gpuName) && !/Arc/i.test(gpuName);
        hasGpu = !isIntegrated;

        for (const [pattern, vram] of GPU_VRAM_MAP) {
            if (pattern.test(gpuName)) {
                vramGB = vram;
                break;
            }
        }

        // Apple Silicon은 통합 메모리 (시스템 RAM 공유)
        if (/Apple\s*M/i.test(gpuName) && vramGB === 0) {
            vramGB = 8; // 기본 Apple Silicon
            hasGpu = true;
        }
    }

    return { sysRamGB, cpuCores, gpuName, vramGB, hasGpu };
}

function getRecommendedModels(specs: ClientSpecs): Set<string> {
    const recommended = new Set<string>();

    // 사용 가능한 메모리 결정:
    // GPU VRAM이 감지되면 VRAM 기준, 아니면 시스템 RAM으로 폴백 (느리지만 가능)
    let availableGB: number;
    if (specs.vramGB > 0) {
        availableGB = specs.vramGB;
    } else if (specs.sysRamGB > 0) {
        // 시스템 RAM의 절반 정도를 모델에 할당 가능 (OS 등 사용분 제외)
        availableGB = Math.floor(specs.sysRamGB * 0.6);
    } else {
        // 감지 불가 시 보수적 추정
        availableGB = specs.cpuCores >= 8 ? 8 : 4;
    }

    const runnable = OLLAMA_CATALOG.filter(m => m.vramGB <= availableGB);

    // 한국어 지원 모델 중 가장 큰 것
    const bestKorean = runnable.filter(m => m.koreanSupport).sort((a, b) => b.vramGB - a.vramGB)[0];
    if (bestKorean) recommended.add(bestKorean.name);

    // 범용 모델 중 가장 큰 것
    const bestGeneral = runnable.filter(m => m.category === '범용' && !m.koreanSupport).sort((a, b) => b.vramGB - a.vramGB)[0];
    if (bestGeneral) recommended.add(bestGeneral.name);

    // 코딩 모델
    const bestCoding = runnable.filter(m => m.category === '코딩').sort((a, b) => b.vramGB - a.vramGB)[0];
    if (bestCoding) recommended.add(bestCoding.name);

    // 추천이 0개면 가장 작은 모델이라도 추천
    if (recommended.size === 0 && OLLAMA_CATALOG.length > 0) {
        const smallest = [...OLLAMA_CATALOG].sort((a, b) => a.vramGB - b.vramGB)[0];
        recommended.add(smallest.name);
    }

    return recommended;
}

// ── 모델 pull (다운로드 설치) ────────────────────────────────

export async function pullOllamaModel(
    modelName: string,
    onProgress: (status: string, percent: number) => void,
    onDone: () => void,
    onError: (err: Error) => void,
): Promise<void> {
    const url = getOllamaUrl();

    try {
        const res = await fetch(`${url}/api/pull`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: modelName, stream: true }),
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(errText || `HTTP ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                    const parsed = JSON.parse(trimmed);
                    const status = parsed.status || '';
                    let percent = 0;
                    if (parsed.total && parsed.completed) {
                        percent = Math.round((parsed.completed / parsed.total) * 100);
                    }
                    if (status === 'success') {
                        // 설치 완료 — 모델 목록 갱신
                        await checkOllamaConnection();
                        onDone();
                        return;
                    }
                    onProgress(status, percent);
                } catch {
                    // 무시
                }
            }
        }

        // 스트림 종료 후 buffer에 남은 데이터 처리
        if (buffer.trim()) {
            try {
                const parsed = JSON.parse(buffer.trim());
                if (parsed.status === 'success') {
                    await checkOllamaConnection();
                    onDone();
                    return;
                }
                const percent = parsed.total && parsed.completed
                    ? Math.round((parsed.completed / parsed.total) * 100) : 0;
                onProgress(parsed.status || '', percent);
            } catch { /* 무시 */ }
        }

        await checkOllamaConnection();
        onDone();
    } catch (err: any) {
        onError(err instanceof Error ? err : new Error(String(err)));
    }
}

// ── 스트리밍 채팅 ────────────────────────────────────────────

export async function streamOllamaChat(
    model: string,
    messages: { role: string; content: string }[],
    systemPrompt: string,
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (err: Error) => void,
    onThinking?: (text: string) => void,
    signal?: AbortSignal,
): Promise<void> {
    const url = getOllamaUrl();

    const ollamaMessages: OllamaChatMessage[] = [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
        })),
    ];

    try {
        const res = await fetch(`${url}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model,
                messages: ollamaMessages,
                stream: true,
            }),
            signal,
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(errText || `Ollama HTTP ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let buffer = '';
        let inThinking = false;

        const processContent = (content: string) => {
            if (!content) return;
            // DeepSeek R1 등은 <think>...</think> 태그로 thinking 포함
            if (content.includes('<think>')) inThinking = true;
            if (inThinking && onThinking) {
                const cleaned = content.replace(/<\/?think>/g, '');
                if (cleaned) onThinking(cleaned);
                if (content.includes('</think>')) inThinking = false;
            } else {
                onChunk(content);
            }
        };

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                    const parsed = JSON.parse(trimmed);
                    processContent(parsed.message?.content || '');
                    if (parsed.done === true) {
                        onDone();
                        return;
                    }
                } catch {
                    // 무시
                }
            }
        }

        if (buffer.trim()) {
            try {
                const parsed = JSON.parse(buffer.trim());
                processContent(parsed.message?.content || '');
            } catch {
                // 무시
            }
        }

        onDone();
    } catch (err: any) {
        onError(err instanceof Error ? err : new Error(String(err)));
    }
}

// ── 설치 가이드 + 모델 카탈로그 오버레이 ─────────────────────

let guideOverlay: HTMLElement | null = null;
// updateOllamaModels 콜백 — aiChat.ts에서 등록
let onModelsChanged: ((models: OllamaModelInfo[]) => void) | null = null;

export function setOnModelsChanged(cb: (models: OllamaModelInfo[]) => void): void {
    onModelsChanged = cb;
}

export function showOllamaInstallGuide(): void {
    if (guideOverlay) return;

    guideOverlay = document.createElement('div');
    guideOverlay.className = 'ai-ollama-install-guide';

    const content = document.createElement('div');
    content.className = 'ai-ollama-install-content';
    guideOverlay.appendChild(content);

    // 배경 클릭으로 닫기
    guideOverlay.addEventListener('click', (e) => {
        if (e.target === guideOverlay) closeGuide();
    });

    document.body.appendChild(guideOverlay);
    renderCatalog(content);
}

function closeGuide(): void {
    if (guideOverlay) {
        guideOverlay.remove();
        guideOverlay = null;
    }
}

// ── 모델 카탈로그 ────────────────────────────────────────────

function renderCatalog(container: HTMLElement): void {
    const categories = ['전체', '추천', '범용', '코딩', '멀티모달', '추론'];
    const installedNames = new Set(cachedModels.map(m => m.id));

    // 클라이언트 사양 감지
    const specs = detectClientSpecs();
    const recommendedNames = getRecommendedModels(specs);

    let specsHtml = '';
    if (specs.gpuName) {
        const gpuShort = specs.gpuName.substring(0, 45);
        specsHtml += `GPU: ${gpuShort}`;
        if (specs.vramGB > 0) specsHtml += ` (VRAM ${specs.vramGB} GB)`;
    } else {
        specsHtml += 'GPU 감지 불가';
    }
    if (!specs.hasGpu) specsHtml += ' · CPU 모드로 실행 (느림)';

    // Ollama 상태
    const ollamaStatusHtml = ollamaAvailable
        ? '<span class="ai-key-dot set"></span><span>Ollama 연결됨</span>'
        : '<span class="ai-key-dot unset"></span><span>Ollama 미설치 — 모델 선택 시 자동 설치됩니다</span>';

    container.innerHTML = `
        <div class="ai-ollama-install-header">
            <div>
                <h3>로컬 AI 모델</h3>
            </div>
            <button class="ai-ollama-install-close" type="button">&times;</button>
        </div>
        <div class="ai-ollama-status-bar">${ollamaStatusHtml}</div>
        <div class="ai-ollama-specs-bar">
            <span class="ai-ollama-specs-label">내 PC:</span>
            <span class="ai-ollama-specs-value">${specsHtml}</span>
        </div>
        <div class="ai-ollama-catalog-tabs"></div>
        <div class="ai-ollama-catalog-list"></div>
        <div class="ai-ollama-catalog-hint">
            GPU VRAM이 부족해도 시스템 RAM으로 실행 가능합니다 (속도 저하)<br>
            설치 완료 후 AI 채팅 드롭다운에서 모델을 선택하세요
        </div>
        ${!['localhost', '127.0.0.1'].some(h => window.location.hostname === h) ? `
        <div class="ai-ollama-cors-guide">
            <div class="ai-ollama-cors-title">CORS 설정 안내</div>
            <div class="ai-ollama-cors-desc">이 앱은 서버에서 제공되고 있어 로컬 Ollama 연결 시 CORS 설정이 필요합니다.</div>
            <div class="ai-ollama-cors-commands">
                <div class="ai-ollama-cors-os"><strong>Windows (PowerShell):</strong></div>
                <code class="ai-ollama-cors-cmd">$env:OLLAMA_ORIGINS = "${window.location.origin}"; ollama serve</code>
                <div class="ai-ollama-cors-os"><strong>Windows (CMD):</strong></div>
                <code class="ai-ollama-cors-cmd">set OLLAMA_ORIGINS=${window.location.origin} && ollama serve</code>
                <div class="ai-ollama-cors-os"><strong>macOS / Linux:</strong></div>
                <code class="ai-ollama-cors-cmd">OLLAMA_ORIGINS=${window.location.origin} ollama serve</code>
            </div>
            <div class="ai-ollama-cors-note">Ollama가 이미 실행 중이면 트레이에서 종료 후 위 명령어로 재시작하세요.</div>
        </div>` : ''}
    `;

    container.querySelector('.ai-ollama-install-close')?.addEventListener('click', closeGuide);

    // 탭
    const tabsEl = container.querySelector('.ai-ollama-catalog-tabs')!;
    const listEl = container.querySelector('.ai-ollama-catalog-list')!;

    let activeCategory = '전체';

    function renderTabs(): void {
        tabsEl.innerHTML = '';
        for (const cat of categories) {
            const tab = document.createElement('button');
            tab.className = 'ai-ollama-catalog-tab' + (cat === activeCategory ? ' active' : '');
            tab.textContent = cat;
            tab.addEventListener('click', () => {
                activeCategory = cat;
                renderTabs();
                renderModelList();
            });
            tabsEl.appendChild(tab);
        }
    }

    function renderModelList(): void {
        listEl.innerHTML = '';
        let filtered: OllamaCatalogModel[];
        if (activeCategory === '전체') {
            filtered = OLLAMA_CATALOG;
        } else if (activeCategory === '추천') {
            filtered = OLLAMA_CATALOG.filter(m => recommendedNames.has(m.name));
        } else {
            filtered = OLLAMA_CATALOG.filter(m => m.category === activeCategory);
        }

        for (const model of filtered) {
            const isInstalled = installedNames.has(model.name) || installedNames.has(model.name.replace(/:latest$/, ''));
            const isRecommended = recommendedNames.has(model.name);
            const availableVram = specs.vramGB > 0 ? specs.vramGB : (specs.sysRamGB > 0 ? Math.floor(specs.sysRamGB * 0.6) : 999);
            const tooHeavy = model.vramGB > availableVram;

            const card = document.createElement('div');
            card.className = 'ai-ollama-model-card' + (tooHeavy ? ' too-heavy' : '');

            // 특징 태그 HTML
            let tagsHtml = '';
            if (isRecommended) {
                tagsHtml += '<span class="ai-ollama-model-tag recommended">추천</span>';
            }
            tagsHtml += model.features.map(f =>
                `<span class="ai-ollama-model-tag">${f}</span>`
            ).join('');
            if (model.koreanSupport) {
                tagsHtml += '<span class="ai-ollama-model-tag korean">한국어</span>';
            }
            if (tooHeavy) {
                tagsHtml += '<span class="ai-ollama-model-tag warning">사양 부족</span>';
            }

            card.innerHTML = `
                <div class="ai-ollama-model-info">
                    <div class="ai-ollama-model-name">${model.label} <span class="ai-ollama-model-params">${model.params}</span></div>
                    <div class="ai-ollama-model-specs">${model.size} 다운로드 · GPU VRAM ${model.vramRequired} 권장${tooHeavy ? ' (내 GPU: ' + (specs.vramGB > 0 ? specs.vramGB + ' GB' : '감지 불가') + ')' : ''}</div>
                    <div class="ai-ollama-model-tags">${tagsHtml}</div>
                </div>
                <div class="ai-ollama-model-action">
                    ${isInstalled
                        ? '<span class="ai-ollama-model-installed">설치됨</span>'
                        : '<button class="ai-ollama-model-install-btn" type="button">설치</button>'
                    }
                    <div class="ai-ollama-model-progress" style="display:none">
                        <div class="ai-ollama-model-progress-bar"><div class="ai-ollama-model-progress-fill"></div></div>
                        <span class="ai-ollama-model-progress-text">0%</span>
                    </div>
                </div>
            `;

            if (!isInstalled) {
                const installBtn = card.querySelector('.ai-ollama-model-install-btn') as HTMLButtonElement;
                const progressEl = card.querySelector('.ai-ollama-model-progress') as HTMLElement;
                const progressFill = card.querySelector('.ai-ollama-model-progress-fill') as HTMLElement;
                const progressText = card.querySelector('.ai-ollama-model-progress-text') as HTMLElement;

                let waitingForOllama = false;

                installBtn.addEventListener('click', async () => {
                    // Ollama 미연결 → 먼저 연결 확인 시도
                    if (!ollamaAvailable) {
                        installBtn.textContent = '연결 확인 중...';
                        installBtn.disabled = true;
                        const connected = await checkOllamaConnection();
                        installBtn.disabled = false;

                        if (connected) {
                            // Ollama 이미 설치/실행 중 → 상태 갱신 후 모델 pull로 진행
                            installBtn.classList.remove('waiting');
                            const statusBar = container.querySelector('.ai-ollama-status-bar');
                            if (statusBar) statusBar.innerHTML = '<span class="ai-key-dot set"></span><span>Ollama 연결됨</span>';
                            if (onModelsChanged) onModelsChanged(cachedModels);
                        } else {
                            // 연결 실패 → Ollama 설치파일 다운로드
                            if (!waitingForOllama) {
                                downloadOllamaInstaller();
                                waitingForOllama = true;
                            }
                            installBtn.textContent = 'Ollama 설치 후 다시 클릭';
                            installBtn.classList.add('waiting');
                            return;
                        }
                    }

                    // Ollama 연결됨 → 모델 pull
                    installBtn.style.display = 'none';
                    progressEl.style.display = 'flex';

                    await pullOllamaModel(
                        model.name,
                        (status, percent) => {
                            progressFill.style.width = percent + '%';
                            if (status.startsWith('pulling')) {
                                progressText.textContent = `다운로드 ${percent}%`;
                            } else if (status === 'verifying sha256 digest') {
                                progressText.textContent = '검증 중...';
                            } else if (status.startsWith('writing')) {
                                progressText.textContent = '설치 중...';
                            } else {
                                progressText.textContent = percent + '%';
                            }
                        },
                        () => {
                            installedNames.add(model.name);
                            progressEl.style.display = 'none';
                            const actionEl = card.querySelector('.ai-ollama-model-action')!;
                            actionEl.innerHTML = '<span class="ai-ollama-model-installed">설치됨</span>';
                            if (onModelsChanged) onModelsChanged(cachedModels);
                        },
                        (err) => {
                            progressEl.style.display = 'none';
                            installBtn.style.display = '';
                            installBtn.textContent = '재시도';
                            alert(`모델 설치 실패: ${err.message}`);
                        },
                    );
                });
            }

            listEl.appendChild(card);
        }
    }

    renderTabs();
    renderModelList();
}
