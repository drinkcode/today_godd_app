/// <reference path="types.ts" />

/**
 * 이미지 업로드 모듈
 * 
 * 이 파일은 간트 차트 애플리케이션에서 이미지 업로드 기능을 제공합니다.
 * 파일 선택, 클립보드 붙여넣기, 드래그 앤 드롭을 통한 이미지 업로드를 지원합니다.
 */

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
        uploadImage: async (file: File): Promise<UploadResponse> => {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(uploadUrl, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`업로드 실패: ${response.statusText}`);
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
const imageUploader = createImageUploader();

/* ===== 유틸리티 함수 ===== */

/**
 * 텍스트 에리어의 커서 위치에 텍스트 삽입
 * @param {HTMLTextAreaElement} textarea - 대상 텍스트 에리어
 * @param {string} text - 삽입할 텍스트
 */
function insertTextAtCursor(textarea: HTMLTextAreaElement, text: string): void {
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const beforeText = textarea.value.substring(0, startPos);
    const afterText = textarea.value.substring(endPos);
    
    // 커서 위치에 텍스트 삽입
    textarea.value = beforeText + text + afterText;
    
    // 커서를 삽입된 텍스트 뒤로 이동
    textarea.setSelectionRange(startPos + text.length, startPos + text.length);
    textarea.focus();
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
 * @param {HTMLTextAreaElement} textarea - 마크다운을 삽입할 텍스트 에리어
 * @param {HTMLElement} container - UI 컨테이너
 */
async function handleImageUpload(file: File, textarea: HTMLTextAreaElement, container: HTMLElement): Promise<void> {
    // 이미지 파일 유효성 검사
    if (!file.type.startsWith('image/')) {
        showUploadProgress(container, '이미지 파일만 업로드 가능합니다.', 'error');
        return;
    }
    
    // 파일 크기 제한 검사 (10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        showUploadProgress(container, '파일 크기는 10MB 이하여야 합니다.', 'error');
        return;
    }
    
    const progress = showUploadProgress(container, '이미지 업로드 중...', 'loading');
    
    try {
        const response = await imageUploader.uploadImage(file);
        
        if (response.success) {
            const imageUrl = imageUploader.getImageUrl(response.file_id);
            const markdown = imageUploader.createMarkdownImage(response.filename, imageUrl);
            
            // 커서 위치에 마크다운 삽입
            insertTextAtCursor(textarea, markdown);
            
            progress.remove();
            showUploadProgress(container, '이미지 업로드 완료!', 'success');
            
            // 마크다운 모드인 경우 미리보기 업데이트
            const preview = container.querySelector('.markdown-preview:not([style*="display: none"])') as HTMLElement;
            if (preview) {
                preview.innerHTML = (window as any).marked.parse(textarea.value || '');
            }
        } else {
            throw new Error('업로드 실패');
        }
    } catch (error) {
        progress.remove();
        showUploadProgress(container, '이미지 업로드 실패: ' + (error as Error).message, 'error');
    }
}

/* ===== 이미지 업로드 초기화 함수 ===== */

/**
 * 이미지 업로드 기능 초기화
 * @param {HTMLTextAreaElement} textarea - 대상 텍스트 에리어
 * @param {HTMLButtonElement} uploadBtn - 업로드 버튼
 * @param {HTMLInputElement} fileInput - 파일 입력 요소
 * @param {HTMLElement} container - UI 컨테이너
 * @description 파일 선택, 클립보드 붙여넣기, 드래그 앤 드롭 이벤트 핸들러 설정
 */
function initImageUpload(textarea: HTMLTextAreaElement, uploadBtn: HTMLButtonElement, fileInput: HTMLInputElement, container: HTMLElement): void {
    // 파일 업로드 버튼 클릭 핸들러
    uploadBtn.addEventListener('click', () => {
        fileInput.click();
    });
    
    // 파일 선택 시 핸들러
    fileInput.addEventListener('change', async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (files && files.length > 0) {
            await handleImageUpload(files[0], textarea, container);
            fileInput.value = ''; // 입력 초기화
        }
    });
    
    // 클립보드 붙여넣기 핸들러
    textarea.addEventListener('paste', async (e: ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            // 클립보드 항목이 이미지인지 확인
            if (item.type.startsWith('image/')) {
                e.preventDefault(); // 기본 붙여넣기 동작 방지
                
                const blob = item.getAsFile();
                if (blob) {
                    // Blob에서 File 객체 생성
                    const file = new File([blob], `clipboard-image-${Date.now()}.png`, {
                        type: blob.type,
                        lastModified: Date.now()
                    });
                    
                    await handleImageUpload(file, textarea, container);
                }
                break; // 첫 번째 이미지만 처리
            }
        }
    });
    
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
            // 여러 파일 처리
            for (let i = 0; i < files.length; i++) {
                if (files[i].type.startsWith('image/')) {
                    await handleImageUpload(files[i], textarea, container);
                }
            }
        }
    });
}