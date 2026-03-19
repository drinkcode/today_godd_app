/**
 * 이미지 업로드 모듈
 *
 * 이 파일은 간트 차트 애플리케이션에서 이미지 업로드 기능을 제공합니다.
 * 파일 선택, 클립보드 붙여넣기, 드래그 앤 드롭을 통한 이미지 업로드를 지원합니다.
 */

import { MAX_FILE_SIZE, MAX_VIDEO_FILE_SIZE } from './constants';
import type { EditorLike } from './monacoAdapter';
import { isE2EEnabled, encryptImageFile } from './crypto';
import { decryptRenderedImages } from './imageDecrypt';

/**
 * 업로드 응답 인터페이스
 */
interface UploadResponse {
    /** 파일 MIME 타입 */
    content_type: string;
    /** 업로드된 파일의 고유 ID */
    file_id: string;
    /** 파일명 */
    filename: string;
    /** 파일 크기 (바이트) */
    size: number;
    /** 업로드 성공 여부 */
    success: boolean;
    /** 업로드 시간 */
    uploaded_at: string;
}

/**
 * 이미지 업로더 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 이미지 업로드 기능 제공
 */
const createImageUploader = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    /** 업로드 API 엔드포인트 */
    const uploadUrl = 'https://fileupload.godd.app/api/upload';
    /** 다운로드 기본 URL */
    const downloadBaseUrl = 'https://fileupload.godd.app/api/files';

    /* ===== Public API (반환할 메서드들) ===== */

    return {
        /**
         * 이미지 파일 업로드
         * @param {File} file - 업로드할 파일 객체
         * @returns {Promise<UploadResponse>} 업로드 결과
         */
        uploadImage: async (file: File, token?: string): Promise<UploadResponse> => {
            const formData = new FormData();
            formData.append('file', file);

            const headers: HeadersInit = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(uploadUrl, {
                method: 'POST',
                headers,
                body: formData
            });

            if (!response.ok) {
                let detail = response.statusText;
                try {
                    const body = await response.text();
                    if (body) detail = body;
                } catch { /* ignore */ }

                if (response.status === 413) {
                    throw new Error('저장 용량을 초과했습니다. 관리자에게 문의하세요.');
                } else if (response.status === 401) {
                    throw new Error('업로드 인증에 실패했습니다. 페이지를 새로고침 해주세요.');
                }
                throw new Error(`업로드 실패 (${response.status}): ${detail}`);
            }

            return await response.json();
        },

        /**
         * 파일 ID로 이미지 URL 생성
         * @param {string} fileId - 파일 ID
         * @returns {string} 이미지 다운로드 URL
         */
        getImageUrl: (fileId: string): string => {
            return `${downloadBaseUrl}/${fileId}/download`;
        },

        /**
         * 마크다운 이미지 문법 생성
         * @param {string} filename - 파일명
         * @param {string} url - 이미지 URL
         * @returns {string} 마크다운 이미지 문법
         */
        createMarkdownImage: (filename: string, url: string): string => {
            return `![${filename}](${url})`;
        }
    };
};

/* ===== 전역 인스턴스 ===== */

/** 이미지 업로더 인스턴스 */
export const imageUploader = createImageUploader();

/* ===== 유틸리티 함수 ===== */

/**
 * 에디터의 커서 위치에 텍스트 삽입
 * @param {EditorLike} editor - 대상 에디터 (HTMLTextAreaElement 또는 MonacoEditorAdapter)
 * @param {string} text - 삽입할 텍스트
 */
function insertTextAtCursor(editor: EditorLike, text: string): void {
    const startPos = editor.selectionStart;
    const endPos = editor.selectionEnd;
    const beforeText = editor.value.substring(0, startPos);
    const afterText = editor.value.substring(endPos);

    // 커서 위치에 텍스트 삽입
    editor.value = beforeText + text + afterText;

    // 커서를 삽입된 텍스트 뒤로 이동
    editor.setSelectionRange(startPos + text.length, startPos + text.length);
    editor.focus();
}

/**
 * 업로드 진행 상황 표시
 * @param {HTMLElement} container - 진행 표시를 추가할 컨테이너
 * @param {string} message - 표시할 메시지
 * @param {'loading' | 'error' | 'success'} type - 진행 상태 타입
 * @returns {HTMLElement} 생성된 진행 표시 요소
 */
function showUploadProgress(container: HTMLElement, message: string, type: 'loading' | 'error' | 'success' = 'loading'): HTMLElement {
    // 기존 진행 표시 제거
    const existing = container.querySelector('.upload-progress');
    if (existing) {
        existing.remove();
    }
    
    const progress = document.createElement('div');
    progress.className = `upload-progress ${type}`;
    
    if (type === 'loading') {
        // 로딩 스피너와 함께 표시
        progress.innerHTML = `<div class="upload-spinner"></div><span>${message}</span>`;
    } else {
        progress.innerHTML = `<span>${message}</span>`;
    }
    
    container.appendChild(progress);
    
    // 로딩이 아닌 경우 3초 후 자동 제거
    if (type !== 'loading') {
        setTimeout(() => progress.remove(), 3000);
    }
    
    return progress;
}

/* ===== 이미지 업로드 처리 함수 ===== */

/**
 * 이미지 파일 업로드 처리
 * @param {File} file - 업로드할 파일
 * @param {EditorLike} editor - 마크다운을 삽입할 에디터
 * @param {HTMLElement} container - UI 컨테이너
 */
export async function handleImageUpload(file: File, editor: EditorLike, container: HTMLElement): Promise<void> {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
        showUploadProgress(container, '이미지 또는 영상 파일만 업로드 가능합니다.', 'error');
        return;
    }

    const sizeLimit = isVideo ? MAX_VIDEO_FILE_SIZE : MAX_FILE_SIZE;
    if (file.size > sizeLimit) {
        const limitMB = sizeLimit / (1024 * 1024);
        showUploadProgress(container, `파일 크기는 ${limitMB}MB 이하여야 합니다.`, 'error');
        return;
    }

    const e2e = isE2EEnabled();
    const mediaType = isVideo ? '영상' : '이미지';
    const progress = showUploadProgress(container, e2e ? `${mediaType} 암호화 및 업로드 중...` : `${mediaType} 업로드 중...`, 'loading');

    try {
        let mediaUrl: string;
        const filename = file.name;

        // 현재 프로젝트의 파일 업로드 토큰 가져오기 (localStorage 캐시 → 백엔드 fetch)
        const { postgresApi } = await import('./postgresApi');
        const projectId = postgresApi.getCurrentProject();
        const fileUploadToken = projectId ? await postgresApi.fetchFileUploadToken(projectId) : undefined;

        if (e2e) {
            // E2E: 클라이언트에서 암호화 후 업로드
            const arrayBuffer = await file.arrayBuffer();
            const { encrypted, key } = await encryptImageFile(arrayBuffer);
            const encryptedFile = new File(
                [encrypted],
                `enc_${Date.now()}.bin`,
                { type: 'application/octet-stream' }
            );
            const response = await imageUploader.uploadImage(encryptedFile, fileUploadToken);
            if (!response.success) throw new Error('업로드 실패');
            mediaUrl = `${imageUploader.getImageUrl(response.file_id)}#enckey=${key}`;
        } else {
            // 비E2E: 기존 평문 업로드
            const response = await imageUploader.uploadImage(file, fileUploadToken);
            if (!response.success) throw new Error('업로드 실패');
            mediaUrl = imageUploader.getImageUrl(response.file_id);
        }

        // 영상: video: 접두어로 이미지와 구분
        const altText = isVideo ? `video:${filename}` : filename;
        const markdown = imageUploader.createMarkdownImage(altText, mediaUrl);

        // 커서 위치에 마크다운 삽입
        const beforeText = editor.value.substring(0, editor.selectionStart);
        const needsNewlineBefore = beforeText.length > 0 && !beforeText.endsWith('\n');
        insertTextAtCursor(editor, (needsNewlineBefore ? '\n' : '') + markdown + '\n');

        progress.remove();
        showUploadProgress(container, `${mediaType} 업로드 완료!`, 'success');

        // 마크다운 모드인 경우 미리보기 업데이트
        const preview = container.querySelector('.markdown-preview:not([style*="display: none"])') as HTMLElement;
        if (preview) {
            preview.innerHTML = (window as any).marked.parse(editor.value || '');
            decryptRenderedImages(preview);
        }
    } catch (error) {
        progress.remove();
        showUploadProgress(container, `${mediaType} 업로드 실패: ` + (error as Error).message, 'error');
    }
}

/* ===== 이미지 업로드 초기화 함수 ===== */

/**
 * 이미지 업로드 기능 초기화
 * @param {EditorLike} editor - 대상 에디터 (HTMLTextAreaElement 또는 MonacoEditorAdapter)
 * @param {HTMLButtonElement} uploadBtn - 업로드 버튼
 * @param {HTMLInputElement} fileInput - 파일 입력 요소
 * @param {HTMLElement} container - UI 컨테이너
 * @param {HTMLElement} [pasteTarget] - 붙여넣기 이벤트를 수신할 추가 DOM 노드 (Monaco DOM)
 * @description 파일 선택, 클립보드 붙여넣기, 드래그 앤 드롭 이벤트 핸들러 설정
 */
export function initImageUpload(getEditor: () => EditorLike | Promise<EditorLike>, uploadBtn: HTMLButtonElement, fileInput: HTMLInputElement, container: HTMLElement): void {
    // 클립보드 이미지 붙여넣기 처리 함수
    const handlePaste = async (e: ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            // 클립보드 항목이 이미지 또는 영상인지 확인
            if (item.type.startsWith('image/') || item.type.startsWith('video/')) {
                e.preventDefault(); // 기본 붙여넣기 동작 방지

                const blob = item.getAsFile();
                if (blob) {
                    const ext = item.type.startsWith('video/') ? 'mp4' : 'png';
                    const prefix = item.type.startsWith('video/') ? 'clipboard-video' : 'clipboard-image';
                    const file = new File([blob], `${prefix}-${Date.now()}.${ext}`, {
                        type: blob.type,
                        lastModified: Date.now()
                    });

                    await handleImageUpload(file, await getEditor(), container);
                }
                break;
            }
        }
    };

    // 파일 업로드 버튼 클릭 핸들러
    uploadBtn.addEventListener('click', () => {
        fileInput.click();
    });

    // 파일 선택 시 핸들러 (다중 파일 지원)
    fileInput.addEventListener('change', async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (files && files.length > 0) {
            const editor = await getEditor();
            for (let i = 0; i < files.length; i++) {
                if (files[i].type.startsWith('image/') || files[i].type.startsWith('video/')) {
                    await handleImageUpload(files[i], editor, container);
                }
            }
            fileInput.value = ''; // 입력 초기화
        }
    });

    // 붙여넣기 핸들러: container에 capture phase로 등록
    // → Monaco 내부보다 먼저 이벤트를 수신하여 이미지 붙여넣기 처리
    container.addEventListener('paste', handlePaste as EventListener, { capture: true });

    // 드래그 앤 드롭 핸들러
    let dragCounter = 0; // 드래그 상태 추적용 카운터

    container.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragCounter++;
        container.classList.add('drag-over');
    });

    container.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dragCounter--;
        // 모든 드래그가 나가면 스타일 제거
        if (dragCounter === 0) {
            container.classList.remove('drag-over');
        }
    });

    container.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    container.addEventListener('drop', async (e) => {
        e.preventDefault();
        dragCounter = 0;
        container.classList.remove('drag-over');

        const files = e.dataTransfer?.files;
        if (files && files.length > 0) {
            const editor = await getEditor();
            // 여러 파일 처리
            for (let i = 0; i < files.length; i++) {
                if (files[i].type.startsWith('image/') || files[i].type.startsWith('video/')) {
                    await handleImageUpload(files[i], editor, container);
                }
            }
        }
    });
}