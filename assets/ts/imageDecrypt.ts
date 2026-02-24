/**
 * 암호화된 미디어(이미지/영상) 복호화 렌더링 모듈
 *
 * marked.parse() 후 호출하여:
 * 1. <img alt="video:..."> → <video> 변환
 * 2. #enckey= 가 포함된 <img>/<video> 태그를 복호화
 */

import { decryptImageFile } from './crypto';

/** 이미 처리된 URL을 캐싱 (중복 fetch/decrypt 방지) */
const blobUrlCache = new Map<string, string>();

/**
 * 마크다운이 생성한 <img alt="video:..."> 을 <video controls> 로 변환
 */
function convertVideoElements(container: HTMLElement): void {
    const images = container.querySelectorAll('img');
    for (const img of images) {
        const alt = img.getAttribute('alt') || '';
        if (!alt.startsWith('video:')) continue;

        const src = img.getAttribute('src') || '';
        const video = document.createElement('video');
        video.controls = true;
        video.preload = 'metadata';
        video.style.maxWidth = '100%';
        video.setAttribute('src', src);
        img.replaceWith(video);
    }
}

/**
 * 렌더링된 HTML 컨테이너 내의 암호화된 미디어를 복호화하여 표시
 */
export async function decryptRenderedImages(container: HTMLElement): Promise<void> {
    // 1. video: 접두어 img → video 태그 변환
    convertVideoElements(container);

    // 2. img + video 모두에서 #enckey= 처리
    const mediaElements: (HTMLImageElement | HTMLVideoElement)[] = [
        ...container.querySelectorAll('img'),
        ...container.querySelectorAll('video'),
    ];

    const tasks: Promise<void>[] = [];
    for (const el of mediaElements) {
        const src = el.getAttribute('src') || '';
        const hashIdx = src.indexOf('#enckey=');
        if (hashIdx === -1) continue;

        const url = src.substring(0, hashIdx);
        const key = src.substring(hashIdx + 8);

        // 캐시된 blob URL이 있으면 즉시 적용
        const cacheKey = `${url}:${key}`;
        if (blobUrlCache.has(cacheKey)) {
            el.setAttribute('src', blobUrlCache.get(cacheKey)!);
            continue;
        }

        // 로딩 표시
        const isVideo = el.tagName === 'VIDEO';
        if (!isVideo) {
            (el as HTMLImageElement).removeAttribute('src');
            (el as HTMLImageElement).alt = '🔓 복호화 중...';
        }
        el.style.minHeight = '60px';
        el.style.opacity = '0.5';

        tasks.push(
            (async () => {
                try {
                    const response = await fetch(url);
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const encryptedData = await response.arrayBuffer();
                    const decrypted = await decryptImageFile(encryptedData, key);
                    const blob = new Blob([decrypted]);
                    const blobUrl = URL.createObjectURL(blob);
                    blobUrlCache.set(cacheKey, blobUrl);
                    el.setAttribute('src', blobUrl);
                    if (!isVideo) (el as HTMLImageElement).alt = '';
                    el.style.minHeight = '';
                    el.style.opacity = '';
                } catch (e) {
                    console.error('[MediaDecrypt] 복호화 실패:', e);
                    if (!isVideo) (el as HTMLImageElement).alt = '복호화 실패';
                    el.style.opacity = '1';
                    el.style.minHeight = '';
                }
            })()
        );
    }

    await Promise.all(tasks);
}
