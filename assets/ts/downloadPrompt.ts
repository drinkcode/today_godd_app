/**
 * Electron 데스크톱 앱 다운로드 유도 모달
 *
 * 웹 브라우저에서 음성 인식 기능 클릭 시
 * 네이티브 앱 다운로드를 안내합니다.
 */

const DOWNLOAD_BASE = 'https://github.com/drinkcode/today_godd_app/releases/download/v1.0.2';

interface DownloadLink {
    os: string;
    label: string;
    url: string;
    icon: string;
}

const DOWNLOAD_LINKS: DownloadLink[] = [
    {
        os: 'win',
        label: 'Windows',
        url: `${DOWNLOAD_BASE}/Setup.1.0.2.exe`,
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801"/></svg>',
    },
    {
        os: 'mac',
        label: 'macOS',
        url: `${DOWNLOAD_BASE}/ohhaengsi-setup-1.0.0.zip`,
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>',
    },
    {
        os: 'linux',
        label: 'Linux',
        url: `${DOWNLOAD_BASE}/gantt-desktop-1.0.0.tar.gz`,
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.368 1.884 1.43.868.065 1.544-.267 1.733-.84.096-.28.142-.57.228-.868.193-.633.445-1.264.47-2.047.078-.035.204-.064.247-.2a.625.625 0 00-.144-.678c-.098-.1-.25-.163-.39-.193a3.858 3.858 0 00-.292-1.175 6.725 6.725 0 00-.656-1.135c-.565-.81-.928-1.633-1.228-2.55-.096-.3-.19-.6-.273-.9-.058-.21-.134-.39-.105-.606.104-.723.447-1.405.447-2.163 0-.26-.037-.515-.104-.768-.106-.4-.273-.739-.512-1.041-.303-.39-.716-.672-1.2-.867-.478-.2-1.022-.313-1.605-.313z"/></svg>',
    },
];

function detectOS(): string {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return 'win';
    if (ua.includes('mac')) return 'mac';
    if (ua.includes('linux')) return 'linux';
    return 'win';
}

let currentOverlay: HTMLElement | null = null;

export function showDownloadPrompt(): void {
    if (currentOverlay) return;

    const detectedOS = detectOS();

    const overlay = document.createElement('div');
    overlay.className = 'download-prompt-overlay';

    const modal = document.createElement('div');
    modal.className = 'download-prompt-modal';

    modal.innerHTML = `
        <div class="download-prompt-header">
            <div class="download-prompt-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--theme-primary, #4a90d9)" stroke-width="1.5">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" y1="19" x2="12" y2="23"/>
                    <line x1="8" y1="23" x2="16" y2="23"/>
                </svg>
            </div>
            <h3 class="download-prompt-title">데스크톱 앱이 필요합니다</h3>
            <p class="download-prompt-desc">
                음성 인식은 온디바이스 AI 모델을 사용하여<br>
                개인정보를 보호하며 오프라인에서도 동작합니다.<br>
                데스크톱 앱을 설치하면 사용할 수 있습니다.
            </p>
        </div>
        <div class="download-prompt-links">
            ${DOWNLOAD_LINKS.map(link => `
                <a class="download-prompt-link${link.os === detectedOS ? ' recommended' : ''}" href="${link.url}" target="_blank" rel="noopener">
                    <span class="download-prompt-link-icon">${link.icon}</span>
                    <span class="download-prompt-link-label">${link.label}</span>
                    ${link.os === detectedOS ? '<span class="download-prompt-link-badge">추천</span>' : ''}
                </a>
            `).join('')}
        </div>
        <button class="download-prompt-close">닫기</button>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    currentOverlay = overlay;

    // 닫기 이벤트
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeDownloadPrompt();
    });
    modal.querySelector('.download-prompt-close')?.addEventListener('click', closeDownloadPrompt);
    document.addEventListener('keydown', handleEsc);
}

function handleEsc(e: KeyboardEvent): void {
    if (e.key === 'Escape') closeDownloadPrompt();
}

export function closeDownloadPrompt(): void {
    if (currentOverlay) {
        currentOverlay.remove();
        currentOverlay = null;
    }
    document.removeEventListener('keydown', handleEsc);
}
