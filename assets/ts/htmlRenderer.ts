/**
 * HTML/MHTML 콘텐츠 감지 및 렌더링
 *
 * - HTML 소스코드 자동 감지 → sandboxed iframe 렌더링
 * - MHTML (MIME 인코딩) 파싱 → HTML + 임베디드 리소스 추출 → iframe 렌더링
 * - iframe sandbox로 스크립트 차단 + CSS 격리
 */

/** 콘텐츠가 HTML인지 감지 */
export function isHtmlContent(content: string): boolean {
    const trimmed = content.trim();
    return /^<!DOCTYPE\s+html/i.test(trimmed) ||
           /^<html[\s>]/i.test(trimmed) ||
           (/<head[\s>]/i.test(trimmed) && /<body[\s>]/i.test(trimmed));
}

/** 콘텐츠가 MHTML인지 감지 */
export function isMhtmlContent(content: string): boolean {
    const trimmed = content.trim();
    return /^(From:|MIME-Version:|Content-Type:\s*multipart\/related)/im.test(trimmed);
}

/** MHTML → HTML 변환 (MIME 파싱) */
export function parseMhtml(content: string): string {
    // boundary 추출
    const boundaryMatch = content.match(/boundary="?([^"\r\n]+)"?/i);
    if (!boundaryMatch) {
        // boundary 없으면 HTML 부분만 추출 시도
        const htmlMatch = content.match(/<html[\s\S]*<\/html>/i);
        return htmlMatch ? htmlMatch[0] : content;
    }

    const boundary = boundaryMatch[1].trim();
    const parts = content.split(new RegExp(`--${escapeRegExp(boundary)}`));

    let htmlPart = '';
    const resources: Map<string, string> = new Map();

    for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed || trimmed === '--') continue;

        // 헤더와 본문 분리 (빈 줄로 구분)
        const headerBodySplit = trimmed.indexOf('\r\n\r\n');
        const headerBodySplitLF = trimmed.indexOf('\n\n');
        const splitIndex = headerBodySplit !== -1 ? headerBodySplit : headerBodySplitLF;
        if (splitIndex === -1) continue;

        const headerSection = trimmed.substring(0, splitIndex);
        const bodyStartOffset = headerBodySplit !== -1 ? 4 : 2;
        const body = trimmed.substring(splitIndex + bodyStartOffset);

        const headers = parseHeaders(headerSection);
        const contentType = headers['content-type'] || '';
        const encoding = headers['content-transfer-encoding'] || '';
        const location = headers['content-location'] || '';

        if (contentType.includes('text/html')) {
            // HTML 파트
            htmlPart = encoding.toLowerCase() === 'base64'
                ? decodeBase64(body)
                : decodeQuotedPrintable(body, encoding);
        } else if (location && body.trim()) {
            // 리소스 파트 (이미지, CSS 등)
            const mimeType = contentType.split(';')[0].trim();
            if (encoding.toLowerCase() === 'base64') {
                const cleanBase64 = body.replace(/\s/g, '');
                resources.set(location, `data:${mimeType};base64,${cleanBase64}`);
            }
        }
    }

    if (!htmlPart) {
        // HTML 파트를 못 찾으면 원본에서 추출 시도
        const htmlMatch = content.match(/<html[\s\S]*<\/html>/i);
        return htmlMatch ? htmlMatch[0] : content;
    }

    // HTML 내 리소스 참조를 data URI로 치환
    for (const [url, dataUri] of resources) {
        const escaped = escapeRegExp(url);
        htmlPart = htmlPart.replace(new RegExp(escaped, 'g'), dataUri);
    }

    return htmlPart;
}

/** HTML을 sandboxed iframe으로 렌더링 */
export function renderHtmlPreview(container: HTMLElement, html: string): void {
    container.innerHTML = '';

    const iframe = document.createElement('iframe');
    iframe.className = 'html-preview-frame';
    iframe.setAttribute('sandbox', 'allow-same-origin');
    iframe.srcdoc = html;

    container.appendChild(iframe);

    iframe.onload = () => {
        try {
            const height = iframe.contentDocument?.documentElement?.scrollHeight;
            if (height) iframe.style.height = height + 'px';
        } catch (e) {
            // cross-origin 접근 실패 시 기본 높이 유지
        }
    };
}

/* ==========================================================================
   내부 유틸리티
   ========================================================================== */

function escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseHeaders(headerSection: string): Record<string, string> {
    const headers: Record<string, string> = {};
    const lines = headerSection.split(/\r?\n/);
    let currentKey = '';
    let currentValue = '';

    for (const line of lines) {
        if (/^\s/.test(line)) {
            // 연속 헤더 (folded header)
            currentValue += ' ' + line.trim();
        } else {
            if (currentKey) {
                headers[currentKey.toLowerCase()] = currentValue;
            }
            const colonIndex = line.indexOf(':');
            if (colonIndex !== -1) {
                currentKey = line.substring(0, colonIndex).trim();
                currentValue = line.substring(colonIndex + 1).trim();
            }
        }
    }
    if (currentKey) {
        headers[currentKey.toLowerCase()] = currentValue;
    }
    return headers;
}

function decodeBase64(data: string): string {
    try {
        const cleaned = data.replace(/\s/g, '');
        return atob(cleaned);
    } catch {
        return data;
    }
}

function decodeQuotedPrintable(data: string, encoding: string): string {
    if (encoding.toLowerCase() !== 'quoted-printable') return data;
    return data
        .replace(/=\r?\n/g, '') // soft line breaks
        .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}
