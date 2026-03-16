/**
 * AI 채팅 패널 — 에디터 모드 우측 AI 어시스턴트
 */

import { state } from './config';
import { postgresApi } from './postgresApi';
import { insertTextAtCursor, getEditorSelection, getCurrentEditorTaskId } from './editorMode';
import DOMPurify from 'dompurify';
import {
    checkOllamaConnection,
    fetchOllamaModels,
    isOllamaAvailable,
    streamOllamaChat,
    getOllamaUrl,
    setOllamaUrl,
    showOllamaInstallGuide,
    setOnModelsChanged,
} from './ollamaClient';

// ── 모델 레지스트리 ──────────────────────────────────────────

interface ModelInfo {
    id: string;
    label: string;
    short: string;
}

interface ProviderGroup {
    provider: string;
    providerKey: string;
    models: ModelInfo[];
}

let MODEL_GROUPS: ProviderGroup[] = [
    {
        provider: 'Anthropic',
        providerKey: 'anthropic',
        models: [
            { id: 'claude-opus-4-6-20260204', label: 'Claude Opus 4.6', short: 'Opus 4.6' },
            { id: 'claude-sonnet-4-6-20260204', label: 'Claude Sonnet 4.6', short: 'Sonnet 4.6' },
            { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', short: 'Haiku 4.5' },
        ],
    },
    {
        provider: 'OpenAI',
        providerKey: 'openai',
        models: [
            { id: 'gpt-4.1', label: 'GPT-4.1', short: 'GPT-4.1' },
            { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini', short: '4.1 Mini' },
            { id: 'gpt-4.1-nano', label: 'GPT-4.1 Nano', short: '4.1 Nano' },
            { id: 'o3', label: 'o3', short: 'o3' },
            { id: 'o4-mini', label: 'o4 Mini', short: 'o4 Mini' },
        ],
    },
    {
        provider: 'Google',
        providerKey: 'google',
        models: [
            { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', short: '2.5 Pro' },
            { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', short: '2.5 Flash' },
        ],
    },
];

// ── 상태 ────────────────────────────────────────────────────

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

let chatHistory: ChatMessage[] = [];
let isStreaming = false;
let selectedModel = localStorage.getItem('ai-selected-model') || 'claude-sonnet-4-6-20260204';
let currentAbortController: AbortController | null = null;
let dropdownEl: HTMLElement | null = null;
let settingsEl: HTMLElement | null = null;

// ── 모델 유틸 ───────────────────────────────────────────────

function getProviderForModel(modelId: string): string {
    for (const group of MODEL_GROUPS) {
        if (group.models.some(m => m.id === modelId)) return group.providerKey;
    }
    return 'anthropic';
}

function getModelInfo(modelId: string): ModelInfo | undefined {
    for (const group of MODEL_GROUPS) {
        const found = group.models.find(m => m.id === modelId);
        if (found) return found;
    }
    return undefined;
}

// ── Ollama 모델 동적 관리 ────────────────────────────────────

function updateOllamaModels(models: ModelInfo[]): void {
    MODEL_GROUPS = MODEL_GROUPS.filter(g => g.providerKey !== 'ollama');
    if (models.length > 0) {
        MODEL_GROUPS.unshift({
            provider: 'Ollama (로컬)',
            providerKey: 'ollama',
            models,
        });
    }
}

// ── 클라이언트 시스템 프롬프트 (Ollama용) ─────────────────────

function buildSystemPrompt(context: Record<string, any>): string {
    const parts: string[] = [
        '당신은 프로젝트 관리 AI 어시스턴트입니다.',
        '사용자의 간트 차트 프로젝트에 대해 도움을 줍니다.',
        '마크다운 형식으로 답변하세요.',
    ];

    const currentTask = context.currentTask;
    if (currentTask && currentTask.name) {
        let taskInfo = `현재 편집 중인 태스크: "${currentTask.name}"`;
        if (currentTask.description) taskInfo += `\n설명: ${currentTask.description}`;
        if (currentTask.tags && currentTask.tags.length > 0) taskInfo += `\n태그: ${currentTask.tags.join(', ')}`;
        parts.push(taskInfo);
    }

    if (context.editorSelection) {
        parts.push(`에디터에서 선택된 텍스트: "${context.editorSelection}"`);
    }

    if (context.taskSummary && context.taskSummary.length > 0) {
        const summary = context.taskSummary
            .slice(0, 20)
            .map((t: any) => `- ${t.name}`)
            .join('\n');
        parts.push(`프로젝트의 태스크 목록:\n${summary}`);
    }

    return parts.join('\n\n');
}

// ── API 키 localStorage 관리 ────────────────────────────────

function getApiKey(providerKey: string): string | null {
    const val = localStorage.getItem(`gantt_ai_key_${providerKey}`);
    return val && val.trim() ? val.trim() : null;
}

function setApiKey(providerKey: string, key: string): void {
    const trimmed = key.trim();
    if (trimmed) {
        localStorage.setItem(`gantt_ai_key_${providerKey}`, trimmed);
    } else {
        localStorage.removeItem(`gantt_ai_key_${providerKey}`);
    }
}

function clearApiKey(providerKey: string): void {
    localStorage.removeItem(`gantt_ai_key_${providerKey}`);
}

// ── 마크다운 렌더링 ─────────────────────────────────────────

function renderMarkdown(text: string): string {
    let html = text
        .replace(/```(\w*)\n([\s\S]*?)```/g, (_m, lang, code) =>
            `<pre><code class="lang-${lang}">${escapeHtml(code)}</code></pre>`)
        .replace(/`([^`]+)`/g, (_m, code) => `<code>${escapeHtml(code)}</code>`)
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
        .replace(/^[*-] (.+)$/gm, '<li>$1</li>')
        .replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>');

    if (!html.startsWith('<')) html = '<p>' + html + '</p>';
    return DOMPurify.sanitize(html);
}

function escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ── 드롭다운 컴포넌트 ───────────────────────────────────────

function createModelDropdown(): void {
    const trigger = document.getElementById('aiModelDropdownTrigger');
    if (!trigger) return;

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDropdown();
    });
}

function toggleDropdown(): void {
    if (dropdownEl) {
        closeDropdown();
        return;
    }

    const trigger = document.getElementById('aiModelDropdownTrigger');
    trigger?.classList.add('open');

    dropdownEl = document.createElement('div');
    dropdownEl.className = 'ai-model-dropdown';

    // Ollama 미설치 시 상단에 설치 안내
    const ollamaGroup = MODEL_GROUPS.find(g => g.providerKey === 'ollama');
    if (!isOllamaAvailable() || !ollamaGroup) {
        const header = document.createElement('div');
        header.className = 'ai-dropdown-ollama-header';

        const notice = document.createElement('div');
        notice.className = 'ai-model-api-notice safe';
        notice.textContent = '🔒 내 컴퓨터에서 실행 — 데이터가 외부로 전송되지 않습니다';
        header.appendChild(notice);

        const installBtn = document.createElement('div');
        installBtn.className = 'ai-dropdown-footer';
        installBtn.textContent = 'Ollama 로컬 AI 설치하기 →';
        installBtn.addEventListener('click', () => {
            closeDropdown();
            showOllamaInstallGuide();
        });
        header.appendChild(installBtn);
        dropdownEl.appendChild(header);
    }

    let apiNoticeShown = false;
    let localNoticeShown = false;
    for (const group of MODEL_GROUPS) {
        const label = document.createElement('div');
        label.className = 'ai-model-group-label';
        label.textContent = group.provider;
        dropdownEl.appendChild(label);

        if (group.providerKey === 'ollama' && !localNoticeShown) {
            localNoticeShown = true;
            const notice = document.createElement('div');
            notice.className = 'ai-model-api-notice safe';
            notice.textContent = '🔒 내 컴퓨터에서 실행 — 데이터가 외부로 전송되지 않습니다';
            dropdownEl.appendChild(notice);
        } else if (group.providerKey !== 'ollama' && !apiNoticeShown) {
            apiNoticeShown = true;
            const notice = document.createElement('div');
            notice.className = 'ai-model-api-notice';
            notice.textContent = '⚠ 클라우드 API — 대화 내용이 외부 서버로 전송됩니다';
            dropdownEl.appendChild(notice);
        }

        for (const model of group.models) {
            const item = document.createElement('div');
            item.className = 'ai-model-item' + (model.id === selectedModel ? ' selected' : '');
            item.textContent = model.label;
            item.addEventListener('click', () => {
                selectedModel = model.id;
                localStorage.setItem('ai-selected-model', model.id);
                localStorage.setItem('ai-selected-model-label', model.short);
                const labelEl = document.getElementById('aiModelLabel');
                if (labelEl) labelEl.textContent = model.short;
                closeDropdown();
            });
            dropdownEl.appendChild(item);
        }
    }

    // Ollama 연결된 상태: 추가 모델 설치 링크
    if (isOllamaAvailable()) {
        const footer = document.createElement('div');
        footer.className = 'ai-dropdown-footer';
        footer.textContent = ollamaGroup && ollamaGroup.models.length > 0
            ? '로컬 모델 추가 설치 →'
            : '로컬 AI 모델 설치하기 →';
        footer.addEventListener('click', () => {
            closeDropdown();
            showOllamaInstallGuide();
        });
        dropdownEl.appendChild(footer);
    }

    document.body.appendChild(dropdownEl);

    // 트리거 기준으로 위치 계산
    const triggerEl = document.getElementById('aiModelDropdownTrigger');
    if (triggerEl) {
        const rect = triggerEl.getBoundingClientRect();
        dropdownEl.style.top = (rect.bottom + 4) + 'px';
        dropdownEl.style.right = (window.innerWidth - rect.right) + 'px';
    }

    // 클릭 아웃사이드 닫기
    setTimeout(() => {
        document.addEventListener('click', onClickOutsideDropdown);
        document.addEventListener('keydown', onEscapeDropdown);
    }, 0);
}

function closeDropdown(): void {
    if (dropdownEl) {
        dropdownEl.remove();
        dropdownEl = null;
    }
    const trigger = document.getElementById('aiModelDropdownTrigger');
    trigger?.classList.remove('open');
    document.removeEventListener('click', onClickOutsideDropdown);
    document.removeEventListener('keydown', onEscapeDropdown);
}

function onClickOutsideDropdown(e: MouseEvent): void {
    if (dropdownEl && !dropdownEl.contains(e.target as Node)) {
        closeDropdown();
    }
}

function onEscapeDropdown(e: KeyboardEvent): void {
    if (e.key === 'Escape') closeDropdown();
}

// ── 설정 팝오버 ─────────────────────────────────────────────

function createSettingsButton(): void {
    const btn = document.getElementById('aiSettingsBtn');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDropdown();
        toggleSettingsPopover();
    });
}

function toggleSettingsPopover(): void {
    if (settingsEl) {
        closeSettingsPopover();
        return;
    }

    settingsEl = document.createElement('div');
    settingsEl.className = 'ai-settings-popover';

    const title = document.createElement('div');
    title.className = 'ai-settings-title';
    title.textContent = 'API 키 설정';
    settingsEl.appendChild(title);

    const providers = [
        { key: 'anthropic', label: 'Anthropic', placeholder: 'sk-ant-...' },
        { key: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
        { key: 'google', label: 'Google', placeholder: 'AIza...' },
    ];

    for (const prov of providers) {
        const section = document.createElement('div');
        section.className = 'ai-settings-provider';

        const label = document.createElement('div');
        label.className = 'ai-settings-provider-label';
        label.textContent = prov.label;
        section.appendChild(label);

        const row = document.createElement('div');
        row.className = 'ai-settings-input-row';

        const input = document.createElement('input');
        input.type = 'password';
        input.className = 'ai-settings-input';
        input.placeholder = prov.placeholder;
        const existingKey = getApiKey(prov.key);
        if (existingKey) input.value = existingKey;

        input.addEventListener('blur', () => {
            setApiKey(prov.key, input.value);
            updateKeyStatus(status, prov.key);
        });

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'ai-settings-clear-btn';
        clearBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        clearBtn.addEventListener('click', () => {
            clearApiKey(prov.key);
            input.value = '';
            updateKeyStatus(status, prov.key);
        });

        row.appendChild(input);
        row.appendChild(clearBtn);
        section.appendChild(row);

        const status = document.createElement('div');
        status.className = 'ai-key-status';
        updateKeyStatus(status, prov.key);
        section.appendChild(status);

        settingsEl.appendChild(section);
    }

    // ── Ollama 섹션 ──
    const ollamaDivider = document.createElement('div');
    ollamaDivider.className = 'ai-settings-divider';
    settingsEl.appendChild(ollamaDivider);

    const ollamaSection = document.createElement('div');
    ollamaSection.className = 'ai-ollama-section';

    const ollamaLabel = document.createElement('div');
    ollamaLabel.className = 'ai-settings-provider-label';
    ollamaLabel.textContent = 'Ollama (로컬 AI)';
    ollamaSection.appendChild(ollamaLabel);

    const ollamaRow = document.createElement('div');
    ollamaRow.className = 'ai-ollama-url-row';

    const ollamaInput = document.createElement('input');
    ollamaInput.type = 'text';
    ollamaInput.className = 'ai-settings-input';
    ollamaInput.placeholder = 'http://localhost:11434';
    ollamaInput.value = getOllamaUrl();
    ollamaInput.addEventListener('blur', () => {
        setOllamaUrl(ollamaInput.value);
    });

    const testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.className = 'ai-ollama-test-btn';
    testBtn.textContent = '연결 테스트';

    ollamaRow.appendChild(ollamaInput);
    ollamaRow.appendChild(testBtn);
    ollamaSection.appendChild(ollamaRow);

    const ollamaStatus = document.createElement('div');
    ollamaStatus.className = 'ai-ollama-status';
    updateOllamaStatus(ollamaStatus);
    ollamaSection.appendChild(ollamaStatus);

    testBtn.addEventListener('click', async () => {
        testBtn.textContent = '확인 중...';
        testBtn.disabled = true;
        setOllamaUrl(ollamaInput.value);
        const ok = await checkOllamaConnection();
        if (ok) {
            const models = await fetchOllamaModels();
            updateOllamaModels(models);
        }
        updateOllamaStatus(ollamaStatus);
        testBtn.textContent = '연결 테스트';
        testBtn.disabled = false;
    });

    // 설치 안내 링크
    if (!isOllamaAvailable()) {
        const installLink = document.createElement('div');
        installLink.className = 'ai-ollama-install-link';
        installLink.textContent = '설치 안내 보기';
        installLink.addEventListener('click', () => {
            closeSettingsPopover();
            showOllamaInstallGuide();
        });
        ollamaSection.appendChild(installLink);

        // 서버 배포 환경에서 CORS 안내
        const isRemote = !['localhost', '127.0.0.1'].some(h => window.location.hostname === h);
        if (isRemote) {
            const corsGuide = document.createElement('div');
            corsGuide.className = 'ai-ollama-cors-guide';
            const origin = window.location.origin;
            corsGuide.innerHTML = `
                <div class="ai-ollama-cors-title">CORS 설정 필요</div>
                <div class="ai-ollama-cors-desc">서버 배포 환경에서 로컬 Ollama를 사용하려면<br>Ollama 실행 시 CORS를 허용해야 합니다.</div>
                <div class="ai-ollama-cors-commands">
                    <div class="ai-ollama-cors-os"><strong>Windows (PowerShell):</strong></div>
                    <code class="ai-ollama-cors-cmd">$env:OLLAMA_ORIGINS = "${origin}"; ollama serve</code>
                    <div class="ai-ollama-cors-os"><strong>Windows (CMD):</strong></div>
                    <code class="ai-ollama-cors-cmd">set OLLAMA_ORIGINS=${origin} && ollama serve</code>
                    <div class="ai-ollama-cors-os"><strong>macOS / Linux:</strong></div>
                    <code class="ai-ollama-cors-cmd">OLLAMA_ORIGINS=${origin} ollama serve</code>
                </div>
                <div class="ai-ollama-cors-note">Ollama가 이미 실행 중이면 트레이에서 종료 후 위 명령어로 재시작하세요.</div>
            `;
            ollamaSection.appendChild(corsGuide);
        }
    }

    settingsEl.appendChild(ollamaSection);

    const hint = document.createElement('div');
    hint.className = 'ai-settings-hint';
    hint.textContent = '키는 이 브라우저에만 저장되며 서버에 저장되지 않습니다.';
    settingsEl.appendChild(hint);

    document.body.appendChild(settingsEl);

    // 설정 버튼 기준으로 위치 계산
    const settingsBtn = document.getElementById('aiSettingsBtn');
    if (settingsBtn) {
        const rect = settingsBtn.getBoundingClientRect();
        settingsEl.style.top = (rect.bottom + 4) + 'px';
        settingsEl.style.right = (window.innerWidth - rect.right) + 'px';
    }

    setTimeout(() => {
        document.addEventListener('click', onClickOutsideSettings);
        document.addEventListener('keydown', onEscapeSettings);
    }, 0);
}

function updateKeyStatus(el: HTMLElement, providerKey: string): void {
    const hasKey = !!getApiKey(providerKey);
    el.innerHTML = `<span class="ai-key-dot ${hasKey ? 'set' : 'unset'}"></span><span>${hasKey ? '설정됨' : '미설정'}</span>`;
}

function updateOllamaStatus(el: HTMLElement): void {
    const available = isOllamaAvailable();
    el.innerHTML = `<span class="ai-key-dot ${available ? 'set' : 'unset'}"></span><span>${available ? '연결됨' : '연결 실패'}</span>`;
}

function closeSettingsPopover(): void {
    if (settingsEl) {
        settingsEl.remove();
        settingsEl = null;
    }
    document.removeEventListener('click', onClickOutsideSettings);
    document.removeEventListener('keydown', onEscapeSettings);
}

function onClickOutsideSettings(e: MouseEvent): void {
    if (settingsEl && !settingsEl.contains(e.target as Node)) {
        closeSettingsPopover();
    }
}

function onEscapeSettings(e: KeyboardEvent): void {
    if (e.key === 'Escape') closeSettingsPopover();
}

// ── 환영 상태 ───────────────────────────────────────────────

function showWelcomeState(): void {
    const container = document.getElementById('aiChatMessages');
    if (!container || container.children.length > 0) return;

    const welcome = document.createElement('div');
    welcome.className = 'ai-welcome';
    welcome.innerHTML = `
        <div class="ai-welcome-icon">✨</div>
        <div class="ai-welcome-title">AI 어시스턴트</div>
        <div class="ai-welcome-subtitle">태스크 설명 작성, 일정 조율, 아이디어 정리 등<br>무엇이든 도와드릴게요</div>
        <div class="ai-welcome-prompts">
            <button class="ai-welcome-prompt" data-prompt="이 태스크의 설명을 작성해주세요">📝 태스크 설명 작성</button>
            <button class="ai-welcome-prompt" data-prompt="이 태스크를 하위 작업으로 분류해주세요">📋 하위 작업 분류</button>
            <button class="ai-welcome-prompt" data-prompt="일정을 추정해주세요">⏰ 일정 추정</button>
        </div>
    `;

    welcome.querySelectorAll('.ai-welcome-prompt').forEach(btn => {
        btn.addEventListener('click', () => {
            const prompt = (btn as HTMLElement).dataset.prompt || '';
            const input = document.getElementById('aiChatInput') as HTMLTextAreaElement;
            if (input) {
                input.value = prompt;
                input.focus();
            }
        });
    });

    container.appendChild(welcome);
}

// ── 초기화 ──────────────────────────────────────────────────

export function initAIChat(): void {
    const sendBtn = document.getElementById('aiSendBtn');
    const input = document.getElementById('aiChatInput') as HTMLTextAreaElement;

    if (sendBtn) {
        sendBtn.addEventListener('click', () => handleSend());
    }

    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        });

        input.addEventListener('input', () => {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        });
    }

    createModelDropdown();
    createSettingsButton();
    showWelcomeState();

    // 저장된 모델 라벨 복원
    const savedModel = getModelInfo(selectedModel);
    if (savedModel) {
        const labelEl = document.getElementById('aiModelLabel');
        if (labelEl) labelEl.textContent = savedModel.short;
    }

    // Ollama 모델 갱신 콜백 등록
    setOnModelsChanged((models) => {
        updateOllamaModels(models);
        // Ollama 모델 로드 후 저장된 모델 라벨 재복원
        const info = getModelInfo(selectedModel);
        if (info) {
            const lbl = document.getElementById('aiModelLabel');
            if (lbl) lbl.textContent = info.short;
        }
    });

    // Ollama 연결 확인 (비차단)
    checkOllamaConnection().then(available => {
        if (available) {
            fetchOllamaModels().then(models => updateOllamaModels(models));
        }
    });
}

// ── 메시지 전송 ─────────────────────────────────────────────

async function handleSend(): Promise<void> {
    const input = document.getElementById('aiChatInput') as HTMLTextAreaElement;
    if (!input || isStreaming) return;

    const message = input.value.trim();
    if (!message) return;

    input.value = '';
    input.style.height = 'auto';

    chatHistory.push({ role: 'user', content: message });
    appendMessage('user', message);

    await requestAIResponse(message);
}

const SEND_ICON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>';
const STOP_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';

function setSendBtnStop(sendBtn: HTMLButtonElement): void {
    sendBtn.innerHTML = STOP_ICON_SVG;
    sendBtn.classList.add('stop');
    sendBtn.title = '중지';
    sendBtn.disabled = false;
    sendBtn.onclick = () => currentAbortController?.abort();
}

function setSendBtnNormal(sendBtn: HTMLButtonElement): void {
    sendBtn.innerHTML = SEND_ICON_SVG;
    sendBtn.classList.remove('stop');
    sendBtn.title = '전송 (Enter)';
    sendBtn.onclick = null;
    sendBtn.disabled = false;
}

async function requestAIResponse(_userMessage: string): Promise<void> {
    const model = selectedModel;
    const sendBtn = document.getElementById('aiSendBtn') as HTMLButtonElement;

    isStreaming = true;
    currentAbortController = new AbortController();
    if (sendBtn) setSendBtnStop(sendBtn);

    const typingEl = showTypingIndicator();
    const context = buildContext();
    let thinkingEl: HTMLElement | null = null;

    // 프로바이더 판별
    const providerKey = getProviderForModel(model);

    if (providerKey === 'ollama') {
        // ── Ollama 직접 호출 (서버 프록시 우회) ──
        const systemPrompt = buildSystemPrompt(context);
        const msgEl = appendMessage('assistant', '');
        let fullResponse = '';
        typingEl.remove();

        try {
            await streamOllamaChat(
                model,
                chatHistory,
                systemPrompt,
                (chunk) => {
                    if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
                    fullResponse += chunk;
                    updateMessageContent(msgEl, fullResponse);
                },
                () => {
                    if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
                    chatHistory.push({ role: 'assistant', content: fullResponse });
                    addActionButtons(msgEl, fullResponse);
                },
                (err) => {
                    if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
                    if (err.name === 'AbortError') {
                        if (fullResponse) {
                            chatHistory.push({ role: 'assistant', content: fullResponse });
                            addActionButtons(msgEl, fullResponse);
                        }
                        return;
                    }
                    if (fullResponse) {
                        chatHistory.push({ role: 'assistant', content: fullResponse });
                        addActionButtons(msgEl, fullResponse);
                    }
                    appendMessage('assistant', `오류: ${err.message}`);
                },
                (thinking) => {
                    if (!thinkingEl) thinkingEl = showThinkingBlock();
                    updateThinkingContent(thinkingEl, thinking);
                },
                currentAbortController.signal,
            );
        } catch (error: any) {
            if (error.name !== 'AbortError') {
                appendMessage('assistant', `오류: ${error.message}`);
            }
        } finally {
            isStreaming = false;
            currentAbortController = null;
            if (sendBtn) setSendBtnNormal(sendBtn);
        }
        return;
    }

    // ── 클라우드 API (서버 프록시) ──
    const userApiKey = getApiKey(providerKey);

    try {
        const projectId = postgresApi.getCurrentProject();
        const body: Record<string, any> = {
            project_id: projectId,
            model,
            messages: chatHistory,
            context,
        };
        if (userApiKey) body.api_key = userApiKey;

        const response = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: currentAbortController.signal,
        });

        typingEl.remove();

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let fullResponse = '';
        const msgEl = appendMessage('assistant', '');

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;
                    try {
                        const parsed = JSON.parse(data);
                        // thinking 블록 처리
                        if (parsed.thinking) {
                            if (!thinkingEl) thinkingEl = showThinkingBlock();
                            updateThinkingContent(thinkingEl, parsed.thinking);
                            continue;
                        }
                        // content 처리
                        const text = parsed.content || parsed.delta?.content || '';
                        if (text) {
                            if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
                            fullResponse += text;
                            updateMessageContent(msgEl, fullResponse);
                        }
                    } catch {
                        fullResponse += data;
                        updateMessageContent(msgEl, fullResponse);
                    }
                }
            }
        }

        if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
        chatHistory.push({ role: 'assistant', content: fullResponse });
        addActionButtons(msgEl, fullResponse);

    } catch (error: any) {
        typingEl.remove();
        if (thinkingEl) { finalizeThinking(thinkingEl); thinkingEl = null; }
        if (error.name === 'AbortError') {
            // 중지: 부분 응답이 있으면 유지
        } else {
            appendMessage('assistant', `오류: ${error.message}`);
        }
    } finally {
        isStreaming = false;
        currentAbortController = null;
        if (sendBtn) setSendBtnNormal(sendBtn);
    }
}

// ── 컨텍스트 ────────────────────────────────────────────────

function buildContext(): Record<string, any> {
    const context: Record<string, any> = {};

    const taskId = getCurrentEditorTaskId();
    if (taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            context.currentTask = {
                name: task.name,
                description: task.description || '',
                tags: task.tags || [],
                startDate: task.startDate,
                endDate: task.endDate,
                assignee: task.assignee,
                progress: task.progress,
            };
        }
    }

    const selection = getEditorSelection();
    if (selection) {
        context.editorSelection = selection;
    }

    context.taskSummary = state.tasks
        .filter(t => !t.isGroup)
        .slice(0, 50)
        .map(t => ({
            name: t.name,
            tags: t.tags || [],
            startDate: t.startDate,
            endDate: t.endDate,
            progress: t.progress,
        }));

    return context;
}

// ── DOM 조작 ────────────────────────────────────────────────

function appendMessage(role: 'user' | 'assistant', content: string): HTMLElement {
    const container = document.getElementById('aiChatMessages');
    if (!container) return document.createElement('div');

    const welcome = container.querySelector('.ai-welcome');
    if (welcome) welcome.remove();

    const msgEl = document.createElement('div');
    msgEl.className = `ai-message ${role}`;

    if (role === 'assistant' && content) {
        const mdDiv = document.createElement('div');
        mdDiv.className = 'md-content';
        mdDiv.innerHTML = renderMarkdown(content);
        msgEl.appendChild(mdDiv);
    } else {
        msgEl.textContent = content;
    }

    container.appendChild(msgEl);
    container.scrollTop = container.scrollHeight;
    return msgEl;
}

function updateMessageContent(el: HTMLElement, content: string): void {
    let mdDiv = el.querySelector('.md-content') as HTMLElement | null;
    if (!mdDiv) {
        mdDiv = document.createElement('div');
        mdDiv.className = 'md-content';
        el.appendChild(mdDiv);
    }
    mdDiv.innerHTML = renderMarkdown(content);

    const container = document.getElementById('aiChatMessages');
    if (container) container.scrollTop = container.scrollHeight;
}

function addActionButtons(msgEl: HTMLElement, content: string): void {
    const actions = document.createElement('div');
    actions.className = 'ai-message-actions';

    const insertBtn = document.createElement('button');
    insertBtn.textContent = '에디터에 삽입';
    insertBtn.addEventListener('click', () => {
        insertTextAtCursor(content);
    });

    const copyBtn = document.createElement('button');
    copyBtn.textContent = '복사';
    copyBtn.addEventListener('click', async () => {
        await navigator.clipboard.writeText(content);
        copyBtn.textContent = '복사됨!';
        setTimeout(() => { copyBtn.textContent = '복사'; }, 2000);
    });

    actions.appendChild(insertBtn);
    actions.appendChild(copyBtn);
    msgEl.appendChild(actions);
}

function showTypingIndicator(): HTMLElement {
    const container = document.getElementById('aiChatMessages');
    const el = document.createElement('div');
    el.className = 'ai-typing-indicator';
    el.innerHTML = '<span></span><span></span><span></span><span class="ai-typing-text">생각하는 중...</span>';
    container?.appendChild(el);
    if (container) container.scrollTop = container.scrollHeight;
    return el;
}

// ── Thinking 접기/펼치기 ────────────────────────────────────

function showThinkingBlock(): HTMLElement {
    const container = document.getElementById('aiChatMessages');
    const el = document.createElement('details');
    el.className = 'ai-thinking-block';
    el.setAttribute('open', '');
    el.innerHTML = `
        <summary class="ai-thinking-summary">
            <span class="ai-thinking-spinner"></span>
            <span>생각하는 중...</span>
        </summary>
        <div class="ai-thinking-content"></div>
    `;
    container?.appendChild(el);
    if (container) container.scrollTop = container.scrollHeight;
    return el;
}

function updateThinkingContent(el: HTMLElement, text: string): void {
    const contentEl = el.querySelector('.ai-thinking-content');
    if (contentEl) contentEl.textContent += text;
    const container = document.getElementById('aiChatMessages');
    if (container) container.scrollTop = container.scrollHeight;
}

function finalizeThinking(el: HTMLElement): void {
    const summary = el.querySelector('.ai-thinking-summary');
    if (summary) {
        const spinner = summary.querySelector('.ai-thinking-spinner');
        if (spinner) spinner.remove();
        const textSpan = summary.querySelector('span');
        if (textSpan) textSpan.textContent = '생각 과정 보기';
    }
    el.removeAttribute('open');
}

export function clearChatHistory(): void {
    chatHistory = [];
    const container = document.getElementById('aiChatMessages');
    if (container) container.innerHTML = '';
    showWelcomeState();
}
