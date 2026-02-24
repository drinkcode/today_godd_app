/**
 * 암호화된 이미지 복호화 렌더링 모듈
 *
 * marked.parse() 후 호출하여, #enckey= 가 포함된 <img> 태그를
 * 다운로드 → 복호화 → blob URL로 교체합니다.
 */

import { decryptImageFile } from './crypto';

/** 이미 처리된 URL을 캐싱 (중복 fetch/decrypt 방지) */
const blobUrlCache = new Map<string, string>();

/**
 * 렌더링된 HTML 컨테이너 내의 암호화된 이미지를 복호화하여 표시
 */
export async function decryptRenderedImages(container: HTMLElement): Promise<void> {
    const images = container.querySelectorAll('img');

    const tasks: Promise<void>[] = [];
    for (const img of images) {
        const src = img.getAttribute('src') || '';
        const hashIdx = src.indexOf('#enckey=');
        if (hashIdx === -1) continue;

        const url = src.substring(0, hashIdx);
        const key = src.substring(hashIdx + 8);

        // 캐시된 blob URL이 있으면 즉시 적용
        const cacheKey = `${url}:${key}`;
        if (blobUrlCache.has(cacheKey)) {
            img.src = blobUrlCache.get(cacheKey)!;
            continue;
        }

        // 로딩 표시
        img.removeAttribute('src');
        img.alt = '🔓 복호화 중...';
        img.style.minHeight = '60px';
        img.style.opacity = '0.5';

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
                    img.src = blobUrl;
                    img.alt = '';
                    img.style.minHeight = '';
                    img.style.opacity = '';
                } catch (e) {
                    console.error('[ImageDecrypt] 이미지 복호화 실패:', e);
                    img.alt = '이미지 복호화 실패';
                    img.style.opacity = '1';
                    img.style.minHeight = '';
                }
            })()
        );
    }

    await Promise.all(tasks);
}
