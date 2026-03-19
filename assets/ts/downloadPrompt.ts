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
    url: string | null;
    icon: string;
    disabled?: boolean;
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
        url: null,
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>',
        disabled: true,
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
            ${DOWNLOAD_LINKS.map(link => link.disabled
                ? `<span class="download-prompt-link disabled">
                    <span class="download-prompt-link-icon">${link.icon}</span>
                    <span class="download-prompt-link-label">${link.label}</span>
                    <span class="download-prompt-link-badge" style="background:var(--color-gray-200,#e5e7eb);color:var(--color-gray-500,#6b7280)">곧 출시</span>
                </span>`
                : `<a class="download-prompt-link${link.os === detectedOS ? ' recommended' : ''}" href="${link.url}" target="_blank" rel="noopener">
                    <span class="download-prompt-link-icon">${link.icon}</span>
                    <span class="download-prompt-link-label">${link.label}</span>
                    ${link.os === detectedOS ? '<span class="download-prompt-link-badge">추천</span>' : ''}
                </a>`
            ).join('')}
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
