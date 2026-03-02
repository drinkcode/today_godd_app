import type { Task } from './types';
import { state } from './config';
import { formatDate, convertYouTubeLinks, getTaskDetailUrl } from './utils';
import { markDirtyTask, generateUniqueId, getDefaultValues, getSearchEngine } from './data';
import { renderGantt } from './render';
import { colorManager } from './colorManager';
import { initImageUpload } from './imageUpload';
import { MOBILE_BREAKPOINT } from './constants';
import { openDefaultValueModal, initDefaultValueModalEventListeners, closeDefaultValueModal } from './defaultValueModal';
import { isMobile, loadTaskInEditor } from './mobileEditor';
import { canEditTask } from './permissions';
import { initTagInput, renderTagChips } from './tagInput';
import { registerInlineTagExtension, extractInlineTags, wrapSelectionWithTagSyntax, toggleTagSyntax } from './inlineTagSyntax';
import { renderTagSidebar } from './tagSidebar';
import { registerColorExtensions } from './colorMarkdown';
import { MonacoEditorAdapter, loadMonaco, shouldUseMonaco } from './monacoAdapter';
import { decryptRenderedImages } from './imageDecrypt';
import { renderMermaidBlocks } from './mermaidRenderer';
import { registerMathExtensions } from './mathRenderer';
import { isHtmlContent, isMhtmlContent, parseMhtml, renderHtmlPreview } from './htmlRenderer';
import { onEditorInput, hideRecallCard, isRecallInitialized } from './contextRecall';

/* ==========================================================================
   CDN 라이브러리 타입 선언
   ========================================================================== */

/**
 * marked.js - 마크다운 파서 (CDN에서 로드)
 */
declare const marked: {
    parse: (markdown: string) => string;
    setOptions: (options: any) => void;
    use: (options: any) => void;
} | undefined;

/**
 * highlight.js - 코드 문법 하이라이터 (CDN에서 로드)
 */
declare const hljs: {
    highlight: (code: string, options: { language: string }) => { value: string };
    getLanguage: (lang: string) => any;
    highlightElement: (element: HTMLElement) => void;
} | undefined;

/* ==========================================================================
   모달 다이얼로그 시스템

   이 파일은 Gantt 차트 애플리케이션의 모달 다이얼로그 관련 기능을 담당합니다.

   주요 기능:
   - 작업/그룹 편집 모달 (마크다운 지원)
   - 기본값 설정 모달
   - 전체 화면 편집 모드
   - 키보드 단축키 지원 (Ctrl+E: 마크다운 토글, Ctrl+S: 저장, ESC: 자동 저장 후 닫기)
   - 색상 선택기 통합
   - 이미지 업로드 통합
   - 알림 시스템
   ========================================================================== */

/* ==========================================================================
   전역 설정 및 초기화
   ========================================================================== */

/**
 * marked.js 전역 설정
 * 마크다운 파서를 초기화하고 줄바꿈과 GitHub Flavored Markdown을 활성화합니다.
 */
if (typeof marked !== 'undefined') {
    marked.setOptions({
        breaks: true,  // 단일 \n으로 줄바꿈 활성화
        gfm: true,     // GitHub Flavored Markdown 활성화
        sanitize: false, // HTML 태그 허용 (YouTube 임베드를 위해)
        highlight: function(code: string, lang: string) {
            // Highlight.js를 사용하여 코드 하이라이팅
            if (hljs && lang && hljs.getLanguage(lang)) {
                try {
                    return hljs.highlight(code, { language: lang }).value;
                } catch (err) {
                    console.error('Highlight.js error:', err);
                }
            }
            return code; // 기본값으로 원본 코드 반환
        }
    });
    registerInlineTagExtension();
    registerColorExtensions();
    registerMathExtensions();
}

/* ==========================================================================
   작업/그룹 편집 모달 관련 함수
   ========================================================================== */

/**
 * 날짜 범위의 기간(일수)을 계산하여 표시합니다.
 */
function updateTaskDuration(startId: string, endId: string, durationId: string): void {
    const startVal = (document.getElementById(startId) as HTMLInputElement)?.value;
    const endVal = (document.getElementById(endId) as HTMLInputElement)?.value;
    const el = document.getElementById(durationId);
    if (!el) return;
    if (!startVal || !endVal) { el.textContent = ''; return; }
    const days = Math.round((new Date(endVal).getTime() - new Date(startVal).getTime()) / 86400000) + 1;
    el.textContent = days > 0 ? `${days}일` : '';
}

let isDateRangeExpanded = false;

/**
 * 종료일 표시/숨김 토글 (단일 날짜 ↔ 기간 모드)
 */
function toggleDateRange(expand: boolean, prefix: string = 'edit'): void {
    isDateRangeExpanded = expand;
    const endInput = document.getElementById(`${prefix}TaskEnd`) as HTMLInputElement;
    const toggleBtn = document.getElementById(`${prefix}DateRangeToggle`);
    if (!endInput || !toggleBtn) return;

    if (expand) {
        endInput.classList.remove('task-date-end-collapsed');
        endInput.classList.add('task-date-end-expanded');
        toggleBtn.classList.add('expanded');
    } else {
        endInput.classList.add('task-date-end-collapsed');
        endInput.classList.remove('task-date-end-expanded');
        toggleBtn.classList.remove('expanded');
        // 접을 때 종료일 = 시작일로 동기화
        const startInput = document.getElementById(`${prefix}TaskStart`) as HTMLInputElement;
        if (startInput?.value) endInput.value = startInput.value;
    }
}

function formatDateISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/**
 * 작업 또는 그룹 편집 모달을 엽니다.
 * @param {string} taskId - 편집할 작업 또는 그룹의 ID
 * @returns {void}
 */
export function openEditTaskModal(taskId: string, readOnly: boolean = false): void {
    // 모바일에서는 인라인 에디터 사용
    if (isMobile()) {
        loadTaskInEditor(taskId);
        return;
    }

    // 작업 찾기
    const task: Task | undefined = state.tasks.find(t => t.id === taskId);
    if (!task) {
        console.error('편집할 작업을 찾을 수 없습니다. ID:', taskId);
        return;
    }

    // 권한 기반 읽기 전용 판단
    if (!canEditTask(task) && !readOnly) {
        readOnly = true;
    }

    // 모달 요소 가져오기
    const modal = document.getElementById('taskEditModal') as HTMLElement;
    if (!modal) {
        console.error('#taskEditModal 요소를 찾을 수 없습니다!');
        return;
    }
    // 모달 내부 요소들 가져오기
    const modalTitle = document.getElementById('modalTitle') as HTMLElement;
    const taskIdInput = document.getElementById('editTaskId') as HTMLInputElement;
    const taskNameInput = document.getElementById('editTaskName') as HTMLInputElement;
    const taskStartDateInput = document.getElementById('editTaskStart') as HTMLInputElement;
    const taskEndDateInput = document.getElementById('editTaskEnd') as HTMLInputElement;
    const taskDescriptionTextarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    const taskColorInput = document.getElementById('editTaskColor') as HTMLInputElement;
    const colorPreviewElement = document.getElementById('colorPreview') as HTMLElement;
    const taskDatesGroupElement = document.getElementById('editTaskDatesGroup') as HTMLElement;
    const pinToTodayCheckbox = document.getElementById('editPinToToday') as HTMLInputElement;
    const pinToTopCheckbox = document.getElementById('editPinToTop') as HTMLInputElement;
    const isGroupCheckbox = document.getElementById('editIsGroup') as HTMLInputElement;

    // 읽기 전용 모드 설정
    const sidebar = modal.querySelector('.modal-edit-sidebar') as HTMLElement;
    if (readOnly) {
        // 모달 제목 변경
        modalTitle.textContent = task.isGroup ? '그룹 보기' : '작업 보기';

        // 이름/내용 비활성화
        taskNameInput.disabled = true;
        taskDescriptionTextarea.disabled = true;

        // 사이드바(날짜/색상/태그 등) 숨김
        if (sidebar) sidebar.style.display = 'none';

        // 모달에 읽기 전용 클래스 추가
        modal.setAttribute('data-readonly', 'true');
    } else {
        // 편집 모드 설정
        modalTitle.textContent = task.isGroup ? '그룹 편집' : '작업 편집';

        // 모든 입력 필드 활성화
        taskNameInput.disabled = false;
        taskStartDateInput.disabled = false;
        taskEndDateInput.disabled = false;
        taskDescriptionTextarea.disabled = false;
        taskColorInput.disabled = false;
        pinToTodayCheckbox.disabled = false;
        pinToTopCheckbox.disabled = false;

        // 사이드바 표시
        if (sidebar) sidebar.style.display = '';

        // 읽기 전용 클래스 제거
        modal.removeAttribute('data-readonly');
    }

    // 폼 필드 값 설정
    taskIdInput.value = task.id;
    taskNameInput.value = task.name;

    // 그룹/작업에 따라 날짜 필드 표시/숨김 처리
    if (task.isGroup) {
        taskDatesGroupElement.style.display = 'none';
    } else {
        taskDatesGroupElement.style.display = 'block';
        taskStartDateInput.value = task.start || '';
        taskEndDateInput.value = task.end || '';
        // start === end → 단일 날짜 모드(접힘), 다르면 기간 모드(펼침)
        const sameDay = !task.start || !task.end || task.start === task.end;
        toggleDateRange(!sameDay, 'edit');
        updateTaskDuration('editTaskStart', 'editTaskEnd', 'editTaskDuration');
    }

    // 설명 및 색상 설정
    taskDescriptionTextarea.value = task.description || '';
    const defaultColors = getDefaultValues();
    taskColorInput.value = task.color || (task.isGroup ? defaultColors.groupColor : defaultColors.taskColor);
    colorPreviewElement.style.backgroundColor = taskColorInput.value;
    const hexLabelInit = document.getElementById('colorHexLabel');
    if (hexLabelInit) hexLabelInit.textContent = taskColorInput.value.toUpperCase();

    // pinToToday 체크박스 설정
    if (pinToTodayCheckbox) {
        pinToTodayCheckbox.checked = task.pinToToday || false;
    }

    // pinToTop 체크박스 설정
    if (pinToTopCheckbox) {
        pinToTopCheckbox.checked = task.pinToTop || false;
    }

    // isGroup 체크박스 설정
    if (isGroupCheckbox) {
        isGroupCheckbox.checked = task.isGroup || false;
        isGroupCheckbox.disabled = readOnly;
    }

    // 색상 UI 동기화 함수
    const syncColorUI = (color: string) => {
        colorPreviewElement.style.backgroundColor = color;
        const hexLabel = document.getElementById('colorHexLabel');
        if (hexLabel) hexLabel.textContent = color.toUpperCase();
    };
    syncColorUI(taskColorInput.value);

    // 네이티브 색상 input 변경
    taskColorInput.oninput = function() {
        const val = (this as HTMLInputElement).value;
        syncColorUI(val);
        if (!readOnly) scheduleDesktopAutoSave();
    };

    // 현재 색상 클릭 → 네이티브 피커 열기
    const colorCurrent = document.getElementById('colorCurrent');
    if (colorCurrent) {
        colorCurrent.onclick = () => { if (!readOnly) taskColorInput.click(); };
    }

    // 상세 페이지 링크 업데이트
    const detailLink = document.getElementById('modalDetailPageLink') as HTMLAnchorElement;
    if (detailLink) {
        const projectMatch = window.location.pathname.match(/\/project\/([^/]+)/);
        if (projectMatch) {
            detailLink.href = getTaskDetailUrl(projectMatch[1], task.id, task.name);
            detailLink.textContent = '상세 페이지 열기 ↗';
            detailLink.style.display = '';
        } else {
            detailLink.style.display = 'none';
        }
    }

    // 모달 표시
    modal.style.display = 'flex';

    // 시작일 변경: 단일 모드면 종료일 자동 동기화
    taskStartDateInput.addEventListener('change', () => {
        if (!isDateRangeExpanded) {
            taskEndDateInput.value = taskStartDateInput.value;
        }
        updateTaskDuration('editTaskStart', 'editTaskEnd', 'editTaskDuration');
        if (!readOnly) scheduleDesktopAutoSave();
    });
    taskEndDateInput.addEventListener('change', () => {
        updateTaskDuration('editTaskStart', 'editTaskEnd', 'editTaskDuration');
        if (!readOnly) scheduleDesktopAutoSave();
    });

    // ~ 토글 버튼: 기간 모드 펼침/접힘
    const dateRangeToggle = document.getElementById('editDateRangeToggle');
    if (dateRangeToggle) {
        dateRangeToggle.onclick = () => {
            if (readOnly) return;
            toggleDateRange(!isDateRangeExpanded, 'edit');
            updateTaskDuration('editTaskStart', 'editTaskEnd', 'editTaskDuration');
        };
    }

    // 프리셋 버튼 핸들러
    document.querySelectorAll('#editTaskDatesGroup .task-date-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            if (readOnly) return;
            const preset = (btn as HTMLElement).dataset.preset;

            if (preset === 'today') {
                // "오늘" → 단일 날짜 모드
                const today = formatDateISO(new Date());
                taskStartDateInput.value = today;
                taskEndDateInput.value = today;
                toggleDateRange(false, 'edit');
            } else {
                // 기간 프리셋 → 기간 모드로 확장
                const days = parseInt((btn as HTMLElement).dataset.days || '7');
                const startDate = taskStartDateInput.value ? new Date(taskStartDateInput.value) : new Date();
                if (!taskStartDateInput.value) taskStartDateInput.value = formatDateISO(startDate);
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + days - 1);
                taskEndDateInput.value = formatDateISO(endDate);
                toggleDateRange(true, 'edit');
            }
            updateTaskDuration('editTaskStart', 'editTaskEnd', 'editTaskDuration');
        });
    });

    // 색상 팔레트 렌더링
    colorManager.renderColorPalette();

    // 태그 입력 초기화
    const tagsChips = document.getElementById('tagsChips') as HTMLElement;
    const tagsInput = document.getElementById('editTagsInput') as HTMLInputElement;
    const tagsAutocomplete = document.getElementById('tagsAutocomplete') as HTMLElement;
    const editTagsGroup = document.getElementById('editTagsGroup') as HTMLElement;

    if (tagsChips && tagsInput && tagsAutocomplete) {
        // 현재 편집 중인 태그를 모달 내부에서 관리
        let modalTags = [...(task.tags || [])];
        modal.dataset.modalTagsJson = JSON.stringify(modalTags);

        if (readOnly) {
            renderTagChips(tagsChips, modalTags, null);
            tagsInput.style.display = 'none';
        } else {
            tagsInput.style.display = '';
            initTagInput(
                tagsInput,
                tagsChips,
                tagsAutocomplete,
                () => modalTags,
                (newTags) => {
                    modalTags = newTags;
                    modal.dataset.modalTagsJson = JSON.stringify(newTags);
                    scheduleDesktopAutoSave();
                }
            );
        }

        // 태그가 없고 읽기 전용이면 태그 영역 숨김
        if (readOnly && modalTags.length === 0 && editTagsGroup) {
            editTagsGroup.style.display = 'none';
        } else if (editTagsGroup) {
            editTagsGroup.style.display = '';
        }
    }

    // 담당자 드롭다운 초기화
    const assigneeGroup = document.getElementById('editAssigneeGroup') as HTMLElement;
    const assigneeSelect = document.getElementById('editAssignee') as HTMLSelectElement;
    if (assigneeGroup && assigneeSelect && state.projectMembers.length > 0) {
        assigneeGroup.style.display = '';
        assigneeSelect.innerHTML = '<option value="">없음</option>' +
            state.projectMembers.map(m =>
                `<option value="${m.id}" ${task.assigneeMemberId === m.id ? 'selected' : ''}>${m.name}</option>`
            ).join('');
        if (!readOnly) {
            assigneeSelect.addEventListener('change', () => scheduleDesktopAutoSave());
        } else {
            assigneeSelect.disabled = true;
        }
    }

    // 자동 저장 이벤트 바인딩 (읽기 전용이 아닐 때만)
    if (!readOnly) {
        taskNameInput.addEventListener('input', () => scheduleDesktopAutoSave());
        // Context Recall + 자동저장 리스너 (named function으로 모달 닫을 때 제거)
        if (descRecallHandler) {
            taskDescriptionTextarea.removeEventListener('input', descRecallHandler);
        }
        descRecallHandler = () => {
            scheduleDesktopAutoSave();
            if (suppressRecallOnInsert) return;
            if (isRecallInitialized()) {
                const text = taskDescriptionTextarea.value;
                const cursorPos = taskDescriptionTextarea.selectionStart;
                const currentTaskId = (document.getElementById('editTaskId') as HTMLInputElement)?.value;
                if (currentTaskId && text) {
                    onEditorInput(text, currentTaskId, taskDescriptionTextarea, cursorPos);
                }
            }
        };
        taskDescriptionTextarea.addEventListener('input', descRecallHandler);
        pinToTodayCheckbox?.addEventListener('change', () => scheduleDesktopAutoSave());
        pinToTopCheckbox?.addEventListener('change', () => scheduleDesktopAutoSave());
        isGroupCheckbox?.addEventListener('change', () => {
            // 그룹 ↔ 작업 전환 시 날짜 필드 표시/숨김
            if (isGroupCheckbox.checked) {
                taskDatesGroupElement.style.display = 'none';
            } else {
                taskDatesGroupElement.style.display = 'block';
            }
            scheduleDesktopAutoSave();
        });
    }

    // Monaco 에디터 초기화 (데스크톱 전용)
    if (shouldUseMonaco()) {
        const monacoContainer = document.getElementById('editTaskDescriptionMonaco') as HTMLElement;
        if (monacoContainer) {
            // 이전 인스턴스 정리
            if (currentDesktopAdapter) {
                currentDesktopAdapter.dispose();
                currentDesktopAdapter = null;
            }

            const wrapper = taskDescriptionTextarea.closest('.textarea-wrapper') as HTMLElement;
            currentDesktopAdapter = new MonacoEditorAdapter(monacoContainer, taskDescriptionTextarea);

            loadMonaco().then(async (monacoLib) => {
                if (!currentDesktopAdapter) return; // 모달이 이미 닫힌 경우
                await currentDesktopAdapter.init(monacoLib, task.description || '');
                currentDesktopAdapter.setReadOnly(readOnly);
                // textarea 숨기고 Monaco 표시
                if (wrapper) wrapper.classList.add('monaco-active');
                // 현재 미리보기 모드(기본값)이면 Monaco를 숨긴 채 유지
                if (isMarkdownMode) {
                    monacoContainer.style.display = 'none';
                } else {
                    monacoContainer.style.display = 'block';
                }

            }).catch((err) => {
                console.warn('Monaco 로드 실패, textarea fallback:', err);
                // fallback: textarea 그대로 사용
                currentDesktopAdapter = null;
            });
        }
    }

    // 마크다운 및 전체 화면 토글 버튼 초기화
    const markdownToggleBtn = document.getElementById('markdownToggleBtn') as HTMLButtonElement;
    const fullscreenToggleBtn = document.getElementById('fullscreenToggleBtn') as HTMLButtonElement;
    const imageUploadBtn = document.getElementById('imageUploadBtn') as HTMLButtonElement;
    const taskDescriptionPreview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;

    // Split 토글 버튼
    const splitToggleBtn = document.getElementById('splitToggleBtn') as HTMLButtonElement;

    // 읽기 전용 모드에서는 편집 버튼들 숨기기
    if (readOnly) {
        if (imageUploadBtn) imageUploadBtn.style.display = 'none';
        if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = 'none';
        if (splitToggleBtn) splitToggleBtn.style.display = 'none';
        // 잠금 상태일 때는 편집 모드로 변환되지 않게 하고 토글 버튼을 숨김 (사용자 요청)
        if (markdownToggleBtn) markdownToggleBtn.style.display = 'none';
    } else {
        if (imageUploadBtn) imageUploadBtn.style.display = '';
        if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = '';
        if (splitToggleBtn) splitToggleBtn.style.display = '';
        if (markdownToggleBtn) markdownToggleBtn.style.display = '';
    }

    // 마크다운 토글 버튼 초기화
    if (markdownToggleBtn && taskDescriptionPreview && taskDescriptionTextarea) {
        initMarkdownToggle(taskDescriptionTextarea, taskDescriptionPreview, markdownToggleBtn);
        // 키보드 단축키 툴팁 설정
        markdownToggleBtn.title = '마크다운 미리보기 (Ctrl+E)';

        // 기본으로 미리보기 모드 활성화 (사용자 요청: 기본으로 미리보기 모드)
        if (currentMarkdownToggle) {
            currentMarkdownToggle();
        }
    }

    // Split 토글 버튼 클릭 핸들러
    if (splitToggleBtn && taskDescriptionTextarea && taskDescriptionPreview && !readOnly) {
        splitToggleBtn.onclick = () => {
            const wrapper = taskDescriptionTextarea.closest('.textarea-wrapper') as HTMLElement;
            if (wrapper) {
                toggleSplitMode(taskDescriptionTextarea, taskDescriptionPreview, wrapper);
            }
        };
    }

    // 스크롤 동기화 버튼 클릭 핸들러
    const splitScrollSyncBtn = document.getElementById('splitScrollSyncBtn') as HTMLButtonElement;
    if (splitScrollSyncBtn) {
        splitScrollSyncBtn.onclick = () => toggleScrollSync();
    }

    // 전체 화면 토글 버튼 초기화
    if (fullscreenToggleBtn && taskDescriptionTextarea && !readOnly) {
        initFullscreenToggle(taskDescriptionTextarea, fullscreenToggleBtn);
    }

    // 이미지 업로드 기능 초기화 (한 번만 실행, 읽기 전용이 아닐 때만)
    if (!isImageUploadInitialized && !readOnly) {
        const imageFileInput = document.getElementById('imageFileInput') as HTMLInputElement;
        const textareaWrapper = document.querySelector('.textarea-wrapper') as HTMLElement;

        if (imageUploadBtn && imageFileInput && textareaWrapper && taskDescriptionTextarea) {
            initImageUpload(() => currentDesktopAdapter || taskDescriptionTextarea, imageUploadBtn, imageFileInput, textareaWrapper);
            isImageUploadInitialized = true;
        }
    }

    // 태그 래핑 툴바 버튼 이벤트
    const tagWrapBtn = document.getElementById('tagWrapBtn') as HTMLButtonElement;
    if (tagWrapBtn) {
        // mousedown에서 preventDefault → Monaco focus 유지
        tagWrapBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
        });
        tagWrapBtn.onclick = () => {
            if (isMarkdownMode) return; // 미리보기 모드에서는 비활성
            if (currentDesktopAdapter) {
                toggleTagSyntax(currentDesktopAdapter as any);
            } else {
                toggleTagSyntax(taskDescriptionTextarea);
            }
        };
        if (readOnly) {
            tagWrapBtn.style.display = 'none';
        } else {
            tagWrapBtn.style.display = '';
        }
    }

    // 마크다운 문법 도움말 버튼
    const markdownHelpBtn = document.getElementById('markdownHelpBtn') as HTMLButtonElement;
    if (markdownHelpBtn) {
        markdownHelpBtn.onclick = () => toggleMarkdownHelp(markdownHelpBtn);
    }

    // 미리보기 인라인 태그 칩 클릭 핸들러
    if (taskDescriptionPreview) {
        taskDescriptionPreview.addEventListener('click', (e) => {
            const chip = (e.target as HTMLElement).closest('.inline-tag-chip');
            if (chip) {
                const tag = (chip as HTMLElement).dataset.tag;
                if (tag) {
                    import('./tagSidebar').then(m => m.selectTag(tag));
                }
            }
        });
    }

    // Context Recall 뒤로가기 버튼 상태 갱신
    updateBackBtn();
}

/**
 * 작업 편집 모달을 닫습니다.
 * 닫기 전에 자동으로 변경사항을 저장합니다.
 * @returns {Promise<void>}
 */
async function closeEditTaskModal(): Promise<void> {
    const modal = document.getElementById('taskEditModal') as HTMLElement;

    // 디바운스 타이머 취소 후 즉시 저장
    if (desktopAutoSaveTimer) {
        clearTimeout(desktopAutoSaveTimer);
        desktopAutoSaveTimer = null;
    }

    // 읽기 전용 모드가 아닐 때만 변경사항 저장
    const isReadOnly = modal?.getAttribute('data-readonly') === 'true';
    if (!isReadOnly) {
        await saveTaskChanges();
    }

    // 간트 차트 및 태그 사이드바 갱신
    renderGantt();
    if (state.isTagSidebarOpen) {
        renderTagSidebar();
    }

    // 모달 숨기기
    if (modal) modal.style.display = 'none';

    // Context Recall 카드 숨기기 + 리스너 제거
    hideRecallCard();
    if (descRecallHandler) {
        const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
        if (textarea) textarea.removeEventListener('input', descRecallHandler);
        descRecallHandler = null;
    }

    // 마크다운 모드 초기화
    isMarkdownMode = false;
    currentMarkdownToggle = null;

    // Split 모드 초기화
    isSplitMode = false;
    const wrapper = document.querySelector('#taskEditModal .textarea-wrapper') as HTMLElement;
    if (wrapper) {
        wrapper.classList.remove('split-mode');
        wrapper.classList.remove('monaco-active');
    }

    // 스크롤 동기화 초기화
    isScrollSynced = false;
    const syncBtn = document.getElementById('splitScrollSyncBtn');
    if (syncBtn) {
        syncBtn.style.display = 'none';
        syncBtn.classList.remove('active');
    }

    // Monaco 어댑터 정리
    if (currentDesktopAdapter) {
        currentDesktopAdapter.dispose();
        currentDesktopAdapter = null;
    }
    const monacoContainer = document.getElementById('editTaskDescriptionMonaco');
    if (monacoContainer) monacoContainer.style.display = 'none';

    // 텍스트 영역과 미리보기 초기화
    const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
    if (textarea && preview) {
        textarea.style.display = 'block';
        preview.style.display = 'none';
    }

    // 추가 설정(Bottom Sheet) 초기화
    const extraSettings = document.getElementById('taskEditExtraSettings');
    const extraSettingsBackdrop = document.getElementById('taskEditExtraSettingsBackdrop');
    if (extraSettings) extraSettings.classList.remove('show');
    if (extraSettingsBackdrop) extraSettingsBackdrop.classList.remove('show');

    // 수동 닫기 시 recall 네비게이션 스택 초기화
    if (!isRecallNavigating) {
        recallNavStack.length = 0;
        updateBackBtn();
    }
}

/**
 * 작업 변경사항을 자동 저장합니다.
 * @returns {Promise<void>}
 */
async function saveTaskChanges(): Promise<void> {
    // 폼 필드에서 값 가져오기
    const taskId = (document.getElementById('editTaskId') as HTMLInputElement).value;
    const taskName = (document.getElementById('editTaskName') as HTMLInputElement).value;
    const taskStartDate = (document.getElementById('editTaskStart') as HTMLInputElement).value;
    let taskEndDate = (document.getElementById('editTaskEnd') as HTMLInputElement).value;
    // 단일 날짜 모드: 종료일 빈 경우 시작일로 채움
    if (!taskEndDate && taskStartDate) taskEndDate = taskStartDate;
    const taskDescription = currentDesktopAdapter
        ? currentDesktopAdapter.value
        : (document.getElementById('editTaskDescription') as HTMLTextAreaElement).value;
    const taskColor = (document.getElementById('editTaskColor') as HTMLInputElement).value;
    const pinToTodayCheckbox = (document.getElementById('editPinToToday') as HTMLInputElement);
    const pinToToday = pinToTodayCheckbox ? pinToTodayCheckbox.checked : false;
    const pinToTopCheckbox = (document.getElementById('editPinToTop') as HTMLInputElement);
    const pinToTop = pinToTopCheckbox ? pinToTopCheckbox.checked : false;
    const isGroupCheckbox = (document.getElementById('editIsGroup') as HTMLInputElement);
    const isGroup = isGroupCheckbox ? isGroupCheckbox.checked : false;
    const assigneeSelect = document.getElementById('editAssignee') as HTMLSelectElement;
    const assigneeMemberId = assigneeSelect?.value
        ? parseInt(assigneeSelect.value, 10)
        : (state.tasks.find(t => t.id === taskId)?.assigneeMemberId ?? null);

    // 전체 화면 모드인 경우 전체 화면에서 값 가져와 원본에 복사
    if (isFullscreenMode) {
        const fullscreenValue = currentFullscreenAdapter
            ? currentFullscreenAdapter.value
            : (document.getElementById('fullscreenDescription') as HTMLTextAreaElement)?.value || '';
        (document.getElementById('editTaskDescription') as HTMLTextAreaElement).value = fullscreenValue;
        if (currentDesktopAdapter) {
            currentDesktopAdapter.value = fullscreenValue;
        }
    }

    // 수정할 작업 찾기
    const taskIndex: number = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;
    const taskToUpdate: Task = state.tasks[taskIndex];

    // 이름이 비어있으면 description 첫 줄을 이름으로 사용
    let finalName = taskName.trim();
    if (!finalName) {
        const desc = taskDescription || '';
        const firstLine = desc.split('\n').find(line => line.trim())?.trim() || '';
        finalName = firstLine.substring(0, 100) || '제목 없음';
    }

    // 작업(그룹이 아닌 경우)에 대한 날짜 유효성 검사 — 실패 시 조용히 건너뜀
    if (!taskToUpdate.isGroup) {
        if (taskStartDate && taskEndDate) {
            const startDate: Date = new Date(taskStartDate);
            const endDate: Date = new Date(taskEndDate);
            if (startDate > endDate) return;
        }
    }

    // 작업 정보 업데이트
    taskToUpdate.name = finalName;
    taskToUpdate.description = taskDescription;
    taskToUpdate.color = taskColor;
    taskToUpdate.pinToToday = pinToToday;
    taskToUpdate.pinToTop = pinToTop;
    taskToUpdate.isGroup = isGroup;
    taskToUpdate.assigneeMemberId = assigneeMemberId;

    // 태그 업데이트 (모달 data attribute에서 읽기)
    const modal = document.getElementById('taskEditModal') as HTMLElement;
    if (modal?.dataset.modalTagsJson) {
        try {
            taskToUpdate.tags = JSON.parse(modal.dataset.modalTagsJson);
        } catch { /* ignore */ }
    }

    // 인라인 태그 병합: description에서 [text]{#tag} 구문의 태그를 추출하여 합집합
    const inlineTags = extractInlineTags(taskToUpdate.description || '');
    if (inlineTags.length > 0) {
        const chipTags = taskToUpdate.tags || [];
        taskToUpdate.tags = [...new Set([...chipTags, ...inlineTags])];
    }

    // 작업(그룹이 아닌 경우)의 날짜 업데이트
    if (!taskToUpdate.isGroup) {
        if (taskStartDate) taskToUpdate.start = taskStartDate;
        if (taskEndDate) taskToUpdate.end = taskEndDate;
    }

    try {
        markDirtyTask(taskId);
        colorManager.addColor(taskColor);
        getSearchEngine().updateTask(taskToUpdate);
    } catch (error) {
        console.error('Auto-save failed:', error);
    }
}

/* ==========================================================================
   상태 관리 변수
   ========================================================================== */

/** 현재 마크다운 미리보기 모드 활성화 상태 */
let isMarkdownMode = false;

/** 현재 Split(분할) 편집 모드 활성화 상태 */
let isSplitMode = false;

/** 스크롤 동기화 활성화 상태 */
let isScrollSynced = false;

/** 스크롤 동기화 순환 방지 플래그 */
let isSyncingScroll = false;

/** 현재 전체 화면 편집 모드 활성화 상태 */
let isFullscreenMode = false;

/** 메인 모달의 이미지 업로드 초기화 여부 */
let isImageUploadInitialized = false;

/** 전체 화면 모달의 이미지 업로드 초기화 여부 */
let isFullscreenImageUploadInitialized = false;

/** 현재 활성화된 마크다운 토글 함수 참조 */
let currentMarkdownToggle: (() => void) | null = null;

/** Split 모드 미리보기 디바운스 타이머 */
let splitPreviewTimer: ReturnType<typeof setTimeout> | null = null;

/** 데스크톱 모달 Monaco 어댑터 */
let currentDesktopAdapter: MonacoEditorAdapter | null = null;

/** 풀스크린 모달 Monaco 어댑터 */
let currentFullscreenAdapter: MonacoEditorAdapter | null = null;

/** 데스크톱 모달 자동 저장 디바운스 타이머 */
let desktopAutoSaveTimer: ReturnType<typeof setTimeout> | null = null;

/** Context Recall input 리스너 참조 (모달 닫을 때 제거) */
let descRecallHandler: ((e: Event) => void) | null = null;

/** 스니펫 삽입 중 recall 재트리거 방지 플래그 */
let suppressRecallOnInsert = false;

/** Context Recall 네비게이션 히스토리 스택 (taskId[]) */
let recallNavStack: string[] = [];

/** recall 카드 경유 이동 중 플래그 (수동 닫기와 구분용) */
let isRecallNavigating = false;

/**
 * Context Recall 뒤로가기 버튼 표시/숨김을 갱신합니다.
 */
function updateBackBtn(): void {
    const btn = document.getElementById('modalBackBtn');
    if (!btn) return;
    if (recallNavStack.length > 0) {
        btn.style.display = '';
        const prevId = recallNavStack[recallNavStack.length - 1];
        const prevTask = state.tasks.find(t => t.id === prevId);
        btn.title = prevTask ? prevTask.name : '이전 작업';
    } else {
        btn.style.display = 'none';
    }
}

/**
 * 마크다운 텍스트를 HTML로 렌더링하여 요소에 삽입합니다.
 * YouTube 링크 변환, 연속 빈 줄 처리, 코드 하이라이팅을 포함합니다.
 */
function renderMarkdownPreview(element: HTMLElement, rawContent: string): void {
    // HTML/MHTML 감지 → sandboxed iframe 렌더링
    if (isMhtmlContent(rawContent)) {
        renderHtmlPreview(element, parseMhtml(rawContent));
        return;
    }
    if (isHtmlContent(rawContent)) {
        renderHtmlPreview(element, rawContent);
        return;
    }

    let content = convertYouTubeLinks(rawContent);
    content = content.replace(/\n\n(\n+)/g, (match) => {
        const extra = match.length - 2;
        let result = '\n\n';
        for (let i = 0; i < extra; i++) result += '&nbsp;\n\n';
        return result;
    });
    element.innerHTML = marked ? marked.parse(content) : content;
    decryptRenderedImages(element);
    renderMermaidBlocks(element);
    if (typeof hljs !== 'undefined') {
        element.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block as HTMLElement);
        });
    }
}

/**
 * 열려있는 편집 모달의 폼 필드를 state.tasks의 최신 데이터로 갱신합니다.
 * 실시간 동기화 시 다른 사용자의 변경사항을 반영하기 위해 renderGantt()에서 호출됩니다.
 * 현재 포커스된 필드는 건너뛰어 타이핑 중인 내용을 보호합니다.
 */
export function refreshEditTaskModal(): void {
    const modal = document.getElementById('taskEditModal') as HTMLElement;
    if (!modal || modal.style.display !== 'flex') return;

    // 읽기 전용 모달이 아닌 경우만 (읽기 전용은 데이터 변경 없으므로 갱신 필요)
    const taskId = (document.getElementById('editTaskId') as HTMLInputElement)?.value;
    if (!taskId) return;

    const task = state.tasks.find(t => t.id === taskId);
    if (!task) {
        // task가 삭제된 경우 모달 닫기
        modal.style.display = 'none';
        return;
    }

    const focused = document.activeElement as HTMLElement;

    // 이름
    const nameInput = document.getElementById('editTaskName') as HTMLInputElement;
    if (nameInput && focused !== nameInput) nameInput.value = task.name;

    // 날짜
    const startInput = document.getElementById('editTaskStart') as HTMLInputElement;
    if (startInput && focused !== startInput) startInput.value = task.start || '';

    const endInput = document.getElementById('editTaskEnd') as HTMLInputElement;
    if (endInput && focused !== endInput) endInput.value = task.end || '';

    // 설명 (textarea + Monaco)
    const descTextarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    if (descTextarea && focused !== descTextarea) {
        descTextarea.value = task.description || '';
        if (currentDesktopAdapter) {
            currentDesktopAdapter.value = task.description || '';
        }
    }

    // 색상
    const colorInput = document.getElementById('editTaskColor') as HTMLInputElement;
    if (colorInput && focused !== colorInput) {
        colorInput.value = task.color || '';
        const colorPreview = document.getElementById('colorPreview') as HTMLElement;
        if (colorPreview) colorPreview.style.backgroundColor = colorInput.value;
        const hexLabel = document.getElementById('colorHexLabel');
        if (hexLabel) hexLabel.textContent = colorInput.value.toUpperCase();
    }

    // 핀 체크박스
    const pinToday = document.getElementById('editPinToToday') as HTMLInputElement;
    if (pinToday) pinToday.checked = task.pinToToday || false;

    const pinTop = document.getElementById('editPinToTop') as HTMLInputElement;
    if (pinTop) pinTop.checked = task.pinToTop || false;

    // 태그
    modal.dataset.modalTagsJson = JSON.stringify(task.tags || []);

    // 마크다운 미리보기가 보이는 경우 갱신
    const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
    if (preview && preview.style.display !== 'none') {
        renderMarkdownPreview(preview, task.description || '');
    }
}

/**
 * 데스크톱 모달 자동 저장을 스케줄합니다 (1초 디바운스).
 */
function scheduleDesktopAutoSave(): void {
    if (desktopAutoSaveTimer) clearTimeout(desktopAutoSaveTimer);
    desktopAutoSaveTimer = setTimeout(() => {
        saveTaskChanges();
    }, 500);
}

/* ==========================================================================
   알림 시스템
   ========================================================================== */

/**
 * 사용자에게 알림 메시지를 표시합니다.
 * @param {string} message - 표시할 메시지
 * @param {'success' | 'error'} type - 알림 유형 (기본값: 'success')
 * @returns {void}
 */
function showNotification(message: string, type: 'success' | 'error' = 'success'): void {
    // 모달 요소 가져오기
    const taskEditModal = document.getElementById('taskEditModal') as HTMLElement;
    const fullscreenModal = document.getElementById('fullscreenModal') as HTMLElement;

    // 활성화된 모달 확인
    const activeModal = (fullscreenModal && fullscreenModal.style.display === 'flex') ? fullscreenModal : taskEditModal;
    const container = activeModal?.querySelector('.modal-content, .fullscreen-modal-content') as HTMLElement;

    if (!container) return;

    // 기존 알림 제거
    const existingNotification = container.querySelector('.save-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // 새 알림 생성
    const notification = document.createElement('div');
    notification.className = `save-notification ${type}`;
    notification.innerHTML = `<span>${message}</span>`;

    // 알림 스타일 설정
    notification.style.cssText = `
        position: absolute;
        bottom: 20px;
        right: 20px;
        background: white;
        border: 1px solid ${type === 'success' ? '#28a745' : '#dc3545'};
        color: ${type === 'success' ? '#28a745' : '#dc3545'};
        border-radius: 4px;
        padding: 10px 15px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        z-index: 200;
    `;

    container.appendChild(notification);

    // 3초 후 자동으로 제거
    setTimeout(() => notification.remove(), 3000);
}

/* ==========================================================================
   마크다운 관련 함수
   ========================================================================== */

/**
 * Split 모드에서 미리보기 영역을 업데이트합니다.
 * @param {HTMLTextAreaElement} textarea - 텍스트 입력 영역
 * @param {HTMLElement} preview - 마크다운 미리보기 영역
 */
function updateSplitPreview(textarea: HTMLTextAreaElement, preview: HTMLElement): void {
    renderMarkdownPreview(preview, textarea.value || '');
}

/**
 * 비율 기반 스크롤 동기화 — source의 스크롤 비율을 target에 적용합니다.
 */
function onSplitScrollSync(source: HTMLElement, target: HTMLElement): void {
    if (!isScrollSynced || !isSplitMode) return;
    const maxScroll = source.scrollHeight - source.clientHeight;
    const ratio = maxScroll > 0 ? source.scrollTop / maxScroll : 0;
    const targetMax = target.scrollHeight - target.clientHeight;
    target.scrollTop = ratio * targetMax;
}

/**
 * 스크롤 동기화 토글
 */
function toggleScrollSync(): void {
    isScrollSynced = !isScrollSynced;
    const btn = document.getElementById('splitScrollSyncBtn');
    if (btn) {
        btn.classList.toggle('active', isScrollSynced);
        btn.title = isScrollSynced ? '스크롤 동기화 해제' : '스크롤 동기화';
    }
}

/**
 * Split(분할) 모드를 토글합니다.
 * textarea와 마크다운 미리보기를 좌우로 나란히 표시합니다.
 * @param {HTMLTextAreaElement} textarea - 텍스트 입력 영역
 * @param {HTMLElement} preview - 마크다운 미리보기 영역
 * @param {HTMLElement} wrapper - textarea-wrapper 요소
 */
function toggleSplitMode(
    textarea: HTMLTextAreaElement,
    preview: HTMLElement,
    wrapper: HTMLElement
): void {
    isSplitMode = !isSplitMode;

    const syncBtn = document.getElementById('splitScrollSyncBtn');
    const adapter = currentDesktopAdapter;

    if (isSplitMode) {
        // Split 모드 진입: 둘 다 표시
        wrapper.classList.add('split-mode');
        if (adapter) {
            adapter.setVisible(true);
        } else {
            textarea.style.display = 'block';
        }
        preview.style.display = 'block';
        // toggleMarkdown()이 설정한 inline height 제거 — CSS flex가 높이 관리
        preview.style.height = '';
        preview.style.minHeight = '';
        preview.style.maxHeight = '';
        // 미리보기 모드였으면 해제
        isMarkdownMode = false;
        // 즉시 미리보기 렌더링
        updateSplitPreview(textarea, preview);
        // 스크롤 동기화 버튼 표시
        if (syncBtn) syncBtn.style.display = '';
    } else {
        // Split 모드 해제: 편집 모드로 복귀
        wrapper.classList.remove('split-mode');
        if (adapter) {
            adapter.setVisible(true);
        } else {
            textarea.style.display = 'block';
        }
        preview.style.display = 'none';
        // 스크롤 동기화 버튼 숨김
        if (syncBtn) syncBtn.style.display = 'none';
    }
}

/**
 * 마크다운 토글 기능을 초기화합니다.
 * 텍스트 편집 모드와 마크다운 미리보기 모드를 전환합니다.
 * @param {HTMLTextAreaElement} textarea - 텍스트 입력 영역
 * @param {HTMLElement} preview - 마크다운 미리보기 영역
 * @param {HTMLButtonElement} toggleBtn - 토글 버튼
 * @returns {void}
 */
function initMarkdownToggle(textarea: HTMLTextAreaElement, preview: HTMLElement, toggleBtn: HTMLButtonElement): void {
    // marked.js 설정 (줄바꿈과 공백 보존)
    if (marked) {
        marked.setOptions({
            breaks: true,  // 단일 \n으로 줄바꿈 활성화
            gfm: true,     // GitHub Flavored Markdown 활성화
            sanitize: false, // HTML 태그 허용 (YouTube 임베드를 위해)
            highlight: function(code: string, lang: string) {
                // Highlight.js를 사용하여 코드 하이라이팅
                if (hljs && lang && hljs.getLanguage(lang)) {
                    try {
                        return hljs.highlight(code, { language: lang }).value;
                    } catch (err) {
                        console.error('Highlight.js error:', err);
                    }
                }
                return code; // 기본값으로 원본 코드 반환
            }
        });
    }

    // 이 textarea에 대응하는 Monaco 어댑터 결정
    const getActiveAdapter = (): MonacoEditorAdapter | null => {
        // 풀스크린 textarea인지 데스크톱 textarea인지에 따라 반환
        if (textarea.id === 'fullscreenDescription') return currentFullscreenAdapter;
        return currentDesktopAdapter;
    };

    // 상태 초기화
    isMarkdownMode = false;
    const adapter = getActiveAdapter();
    if (adapter) {
        adapter.setVisible(true);
    } else {
        textarea.style.display = 'block';
    }
    preview.style.display = 'none';

    // 마크다운 토글 함수 정의
    const toggleMarkdown = () => {
        // Split 모드 활성 상태에서 Ctrl+E → split 해제 후 미리보기 모드로
        if (isSplitMode) {
            isSplitMode = false;
            const wrapper = textarea.closest('.textarea-wrapper') as HTMLElement;
            if (wrapper) wrapper.classList.remove('split-mode');
        }

        isMarkdownMode = !isMarkdownMode;
        const activeAdapter = getActiveAdapter();

        if (isMarkdownMode) {
            // 마크다운 미리보기 모드로 전환
            renderMarkdownPreview(preview, textarea.value || '');

            // 에디터 숨기고 미리보기 표시
            if (activeAdapter) {
                activeAdapter.setVisible(false);
            } else {
                textarea.style.display = 'none';
            }
            preview.style.display = 'block';
            toggleBtn.title = '편집 모드 (Ctrl+E)';

            // 텍스트 영역의 크기를 미리보기에 복사
            // Monaco 활성 시 textarea는 hidden(1px)이므로 inline height를 설정하지 않음
            // — 데스크톱 flex 레이아웃이 높이를 자동 관리
            if (!activeAdapter) {
                const computedStyle = window.getComputedStyle(textarea);
                preview.style.height = computedStyle.height;
                preview.style.minHeight = computedStyle.minHeight;
                preview.style.maxHeight = computedStyle.maxHeight;
            } else {
                preview.style.height = '';
                preview.style.minHeight = '';
                preview.style.maxHeight = '';
            }

            // 미리보기 모드 상태 저장
            localStorage.setItem('noteEditMode', 'preview');
        } else {
            // 편집 모드로 전환
            if (activeAdapter) {
                activeAdapter.setVisible(true);
            } else {
                textarea.style.display = 'block';
            }
            preview.style.display = 'none';
            toggleBtn.title = '마크다운 미리보기 (Ctrl+E)';

            // 편집 모드 상태 저장
            localStorage.setItem('noteEditMode', 'edit');
        }
    };

    // 버튼 클릭 이벤트 설정
    toggleBtn.onclick = () => {
        const modal = textarea.closest('#taskEditModal, #fullscreenModal') as HTMLElement;
        if (modal && modal.getAttribute('data-readonly') === 'true') {
            return;
        }
        toggleMarkdown();
    };

    // 전역 접근을 위해 현재 토글 함수 저장
    currentMarkdownToggle = toggleMarkdown;

    // 키보드 단축키 핸들러 (Ctrl+E)
    const handleKeydown = (e: KeyboardEvent): void => {
        if (e.ctrlKey && e.key.toLowerCase() === 'e') {
            // 읽기 전용 모드(잠금 상태)인 경우 토글 방지
            const modal = textarea.closest('#taskEditModal, #fullscreenModal') as HTMLElement;
            if (modal && modal.getAttribute('data-readonly') === 'true') {
                return;
            }

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            toggleMarkdown();
        }
    };

    // 키보드 이벤트 리스너 추가 (더 나은 이벤트 캡처를 위해 여러 요소에 추가)
    textarea.addEventListener('keydown', handleKeydown, true);
    preview.addEventListener('keydown', handleKeydown, true);

    // 부모 컨테이너에도 이벤트 리스너 추가 (더 일찍 이벤트 캡처)
    const modalContent = textarea.closest('.modal-content') || textarea.closest('.fullscreen-modal-content');
    if (modalContent) {
        modalContent.addEventListener('keydown', handleKeydown as EventListener, true);
    }

    // 미리보기 영역을 포커스 가능하게 설정 (키보드 이벤트 캡처용)
    preview.setAttribute('tabindex', '0');

    // Split 모드: textarea input 시 실시간 미리보기 업데이트 (200ms 디바운스)
    textarea.addEventListener('input', () => {
        if (!isSplitMode) return;
        if (splitPreviewTimer) clearTimeout(splitPreviewTimer);
        splitPreviewTimer = setTimeout(() => updateSplitPreview(textarea, preview), 200);
    });

    // 스크롤 동기화 리스너 (textarea/Monaco → preview)
    textarea.addEventListener('scroll', () => {
        if (isSyncingScroll) return;
        isSyncingScroll = true;
        const activeAdapter = getActiveAdapter();
        if (activeAdapter) {
            if (isScrollSynced && isSplitMode) {
                const maxScroll = activeAdapter.scrollHeight - activeAdapter.clientHeight;
                const ratio = maxScroll > 0 ? activeAdapter.scrollTop / maxScroll : 0;
                const targetMax = preview.scrollHeight - preview.clientHeight;
                preview.scrollTop = ratio * targetMax;
            }
        } else {
            onSplitScrollSync(textarea, preview);
        }
        isSyncingScroll = false;
    });

    // 스크롤 동기화 리스너 (preview → textarea/Monaco)
    preview.addEventListener('scroll', () => {
        if (isSyncingScroll) return;
        isSyncingScroll = true;
        const activeAdapter = getActiveAdapter();
        if (activeAdapter) {
            if (isScrollSynced && isSplitMode) {
                const maxScroll = preview.scrollHeight - preview.clientHeight;
                const ratio = maxScroll > 0 ? preview.scrollTop / maxScroll : 0;
                const targetMax = activeAdapter.scrollHeight - activeAdapter.clientHeight;
                activeAdapter.scrollTop = ratio * targetMax;
            }
        } else {
            onSplitScrollSync(preview, textarea);
        }
        isSyncingScroll = false;
    });
}

/* ==========================================================================
   전체 화면 편집 모드 관련 함수
   ========================================================================== */

/**
 * 전체 화면 편집 모드 토글 기능을 초기화합니다.
 * @param {HTMLTextAreaElement} textarea - 원본 텍스트 입력 영역
 * @param {HTMLButtonElement} toggleBtn - 전체 화면 토글 버튼
 * @returns {void}
 */
function initFullscreenToggle(textarea: HTMLTextAreaElement, toggleBtn: HTMLButtonElement): void {
    toggleBtn.onclick = function() {
        // 전체 화면 모달 요소들 가져오기
        const fullscreenModal = document.getElementById('fullscreenModal') as HTMLElement;
        const fullscreenTextarea = document.getElementById('fullscreenDescription') as HTMLTextAreaElement;
        const fullscreenPreview = document.getElementById('fullscreenDescriptionPreview') as HTMLElement;
        const fullscreenMarkdownBtn = document.getElementById('fullscreenMarkdownToggleBtn') as HTMLButtonElement;
        const fullscreenCloseBtn = document.getElementById('fullscreenCloseBtn') as HTMLButtonElement;

        if (!fullscreenModal || !fullscreenTextarea || !fullscreenPreview || !fullscreenMarkdownBtn || !fullscreenCloseBtn) {
            console.error('전체 화면 모달 요소를 찾을 수 없습니다');
            return;
        }

        // 원본 내용 가져오기 (데스크톱 adapter 또는 textarea에서)
        const sourceValue = currentDesktopAdapter ? currentDesktopAdapter.value : textarea.value;

        // 원본 텍스트를 전체 화면 텍스트 영역에 복사
        fullscreenTextarea.value = sourceValue;
        fullscreenModal.style.display = 'flex';
        isFullscreenMode = true;

        // 풀스크린 Monaco 초기화
        const fullscreenMonacoContainer = document.getElementById('fullscreenDescriptionMonaco') as HTMLElement;
        if (shouldUseMonaco() && fullscreenMonacoContainer) {
            // 이전 인스턴스 정리
            if (currentFullscreenAdapter) {
                currentFullscreenAdapter.dispose();
                currentFullscreenAdapter = null;
            }

            currentFullscreenAdapter = new MonacoEditorAdapter(fullscreenMonacoContainer, fullscreenTextarea);

            loadMonaco().then(async (monacoLib) => {
                if (!currentFullscreenAdapter) return;
                await currentFullscreenAdapter.init(monacoLib, sourceValue);
                fullscreenMonacoContainer.style.display = 'block';
                fullscreenTextarea.style.display = 'none';

            }).catch((err) => {
                console.warn('풀스크린 Monaco 로드 실패, textarea fallback:', err);
                currentFullscreenAdapter = null;
            });
        }

        // 전체 화면 모드용 마크다운 도움말 버튼
        const fullscreenHelpBtn = document.getElementById('fullscreenMarkdownHelpBtn') as HTMLButtonElement;
        if (fullscreenHelpBtn) {
            fullscreenHelpBtn.onclick = () => toggleMarkdownHelp(fullscreenHelpBtn);
        }

        // 전체 화면 모드용 마크다운 토글 초기화
        initMarkdownToggle(fullscreenTextarea, fullscreenPreview, fullscreenMarkdownBtn);
        // 버튼 툴팁 업데이트
        fullscreenMarkdownBtn.title = '마크다운 미리보기 (Ctrl+E)';

        // 전체 화면 모드용 이미지 업로드 초기화 (한 번만 실행)
        if (!isFullscreenImageUploadInitialized) {
            const fullscreenImageUploadBtn = document.getElementById('fullscreenImageUploadBtn') as HTMLButtonElement;
            const fullscreenImageFileInput = document.getElementById('fullscreenImageFileInput') as HTMLInputElement;
            const fullscreenModalBody = document.querySelector('.fullscreen-modal-body') as HTMLElement;

            if (fullscreenImageUploadBtn && fullscreenImageFileInput && fullscreenModalBody) {
                initImageUpload(() => currentFullscreenAdapter || fullscreenTextarea, fullscreenImageUploadBtn, fullscreenImageFileInput, fullscreenModalBody);
                isFullscreenImageUploadInitialized = true;
            }
        }

        // 닫기 버튼 핸들러
        fullscreenCloseBtn.onclick = function() {
            // 전체 화면의 내용을 원본에 복사
            const fullscreenValue = currentFullscreenAdapter ? currentFullscreenAdapter.value : fullscreenTextarea.value;

            // 데스크톱 adapter 또는 textarea에 값 복원
            if (currentDesktopAdapter) {
                currentDesktopAdapter.value = fullscreenValue;
            }
            textarea.value = fullscreenValue;

            // 풀스크린 Monaco 정리
            if (currentFullscreenAdapter) {
                currentFullscreenAdapter.dispose();
                currentFullscreenAdapter = null;
            }
            if (fullscreenMonacoContainer) {
                fullscreenMonacoContainer.style.display = 'none';
            }
            fullscreenTextarea.style.display = '';

            fullscreenModal.style.display = 'none';
            isFullscreenMode = false;

            // 마크다운 모드인 경우 원본 모달의 미리보기 업데이트
            const originalPreview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            if (isMarkdownMode && originalPreview) {
                renderMarkdownPreview(originalPreview, textarea.value || '');

                // 텍스트 영역의 크기를 미리보기에 복사 (Monaco 시 flex가 관리)
                if (!currentDesktopAdapter) {
                    const computedStyle = window.getComputedStyle(textarea);
                    originalPreview.style.height = computedStyle.height;
                    originalPreview.style.minHeight = computedStyle.minHeight;
                    originalPreview.style.maxHeight = computedStyle.maxHeight;
                } else {
                    originalPreview.style.height = '';
                    originalPreview.style.minHeight = '';
                    originalPreview.style.maxHeight = '';
                }
            }

            // 이전 토글 함수 복원
            const originalMarkdownBtn = document.getElementById('markdownToggleBtn') as HTMLButtonElement;
            const originalTaskDescription = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
            const originalPreviewEl = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            if (originalMarkdownBtn && originalPreviewEl && originalTaskDescription) {
                initMarkdownToggle(originalTaskDescription, originalPreviewEl, originalMarkdownBtn);
            }
        };

        // 전체 화면 모달은 외부 클릭으로 닫히지 않음
    };
}

/* ==========================================================================
   이벤트 리스너 초기화
   ========================================================================== */

/**
 * 작업 편집 모달의 이벤트 리스너를 초기화합니다.
 * @returns {void}
 */
function initModalEventListeners(): void {
    const modalCancelBtn = document.getElementById('modalCancelBtn') as HTMLButtonElement;
    const modalCloseBtn = document.getElementById('modalCloseBtn') as HTMLButtonElement;
    const moreBtn = document.getElementById('taskEditMoreBtn') as HTMLButtonElement;
    const extraSettings = document.getElementById('taskEditExtraSettings') as HTMLElement;
    const extraSettingsBackdrop = document.getElementById('taskEditExtraSettingsBackdrop') as HTMLElement;

    if (modalCancelBtn) modalCancelBtn.onclick = closeEditTaskModal;
    if (modalCloseBtn) modalCloseBtn.onclick = closeEditTaskModal;

    // 추가 설정(more) 버튼 토글 - 모바일에서는 Bottom Sheet로 동작
    if (moreBtn && extraSettings && extraSettingsBackdrop) {
        moreBtn.onclick = (e) => {
            // 모바일 환경(768px 이하)에서만 Bottom Sheet 동작
            if (window.innerWidth > MOBILE_BREAKPOINT) return;

            console.log('[Modal] More button clicked (Mobile)');
            e.stopPropagation();
            const isShowing = extraSettings.classList.toggle('show');
            extraSettingsBackdrop.classList.toggle('show', isShowing);

            if (isShowing) {
                // Bottom Sheet가 열릴 때 색상 팔레트 다시 렌더링 (칩들이 보이도록)
                if (typeof colorManager?.renderColorPalette === 'function') {
                    colorManager.renderColorPalette();
                }
            }
        };

        // Backdrop 클릭 시 Bottom Sheet 닫기
        extraSettingsBackdrop.onclick = (e) => {
            if (window.innerWidth > MOBILE_BREAKPOINT) return;

            console.log('[Modal] Backdrop clicked');
            e.stopPropagation();
            extraSettings.classList.remove('show');
            extraSettingsBackdrop.classList.remove('show');
        };
    }
}

/* ==========================================================================
   마크다운 문법 도움말 팝오버
   ========================================================================== */

function toggleMarkdownHelp(btn: HTMLElement): void {
    const popover = document.getElementById('markdownHelpPopover');
    if (!popover) return;

    if (popover.classList.contains('active')) {
        popover.classList.remove('active');
        return;
    }

    const rect = btn.getBoundingClientRect();
    // Show popover above the button
    popover.style.top = 'auto';
    popover.style.bottom = (window.innerHeight - rect.top + 6) + 'px';
    popover.style.left = Math.max(8, rect.left - 160) + 'px';
    popover.classList.add('active');
}

function closeMarkdownHelp(): void {
    const popover = document.getElementById('markdownHelpPopover');
    if (popover) popover.classList.remove('active');
}

/* ==========================================================================
   초기화 및 전역 이벤트 핸들러
   ========================================================================== */

// Re-export for compatibility
export { openDefaultValueModal, toggleMarkdownHelp, closeMarkdownHelp };

/**
 * DOM이 로드되면 모든 모달 이벤트 리스너를 초기화합니다.
 */
document.addEventListener('DOMContentLoaded', () => {
    initModalEventListeners();
    initDefaultValueModalEventListeners();

    // Context Recall: 태스크 이름 클릭 → 해당 태스크 편집 모달 열기 (히스토리 push)
    document.addEventListener('context-recall-navigate', ((e: CustomEvent) => {
        const taskId = e.detail?.taskId;
        if (!taskId) return;
        // 현재 태스크를 스택에 push
        const currentId = (document.getElementById('editTaskId') as HTMLInputElement)?.value;
        if (currentId && currentId !== taskId) {
            recallNavStack.push(currentId);
            if (recallNavStack.length > 20) recallNavStack.shift();
        }
        isRecallNavigating = true;
        closeEditTaskModal().then(() => {
            openEditTaskModal(taskId);
            isRecallNavigating = false;
            updateBackBtn();
        });
    }) as EventListener);

    // Context Recall: 뒤로가기 버튼 클릭
    document.getElementById('modalBackBtn')?.addEventListener('click', () => {
        if (recallNavStack.length === 0) return;
        // 삭제된 태스크 건너뛰기
        let prevId: string | undefined;
        while (recallNavStack.length > 0) {
            prevId = recallNavStack.pop();
            if (state.tasks.find(t => t.id === prevId)) break;
            prevId = undefined;
        }
        if (!prevId) { updateBackBtn(); return; }
        isRecallNavigating = true;
        closeEditTaskModal().then(() => {
            openEditTaskModal(prevId!);
            isRecallNavigating = false;
            updateBackBtn();
        });
    });

    // Context Recall: 스니펫 클릭 → 에디터 커서 위치에 텍스트 삽입
    document.addEventListener('context-recall-insert', ((e: CustomEvent) => {
        const text = e.detail?.text;
        if (!text) return;

        suppressRecallOnInsert = true;

        if (currentDesktopAdapter) {
            // Monaco 에디터: 커서 위치에 삽입
            const pos = currentDesktopAdapter.selectionStart;
            const current = currentDesktopAdapter.value;
            currentDesktopAdapter.value = current.slice(0, pos) + text + current.slice(pos);
        } else {
            // textarea: 커서 위치에 삽입
            const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
            if (textarea) {
                const pos = textarea.selectionStart;
                textarea.value = textarea.value.slice(0, pos) + text + textarea.value.slice(pos);
                textarea.selectionStart = textarea.selectionEnd = pos + text.length;
                textarea.focus();
            }
        }

        // 자동저장 트리거 (recall 없이)
        scheduleDesktopAutoSave();
        setTimeout(() => { suppressRecallOnInsert = false; }, 500);
    }) as EventListener);

    // 마크다운 도움말 팝오버 닫기 핸들러
    const helpCloseBtn = document.getElementById('markdownHelpClose');
    if (helpCloseBtn) helpCloseBtn.onclick = closeMarkdownHelp;

    // 외부 클릭 시 팝오버 닫기
    document.addEventListener('click', (e: MouseEvent) => {
        const popover = document.getElementById('markdownHelpPopover');
        if (!popover || !popover.classList.contains('active')) return;
        const target = e.target as HTMLElement;
        if (!popover.contains(target) && !target.closest('.markdown-help-btn')) {
            closeMarkdownHelp();
        }
    });

    /**
     * 전역 키보드 이벤트 핸들러
     * 모달이 열려있을 때 Ctrl+E, Ctrl+S, ESC 키를 처리합니다.
     */
    document.addEventListener('keydown', async (e: Event) => {
        const keyEvent = e as KeyboardEvent;

        // 모달 요소들 가져오기
        const taskEditModal = document.getElementById('taskEditModal') as HTMLElement;
        const defaultValueModal = document.getElementById('defaultValueModal') as HTMLElement;
        const fullscreenModal = document.getElementById('fullscreenModal') as HTMLElement;

        // 각 모달의 열림 상태 확인
        const isTaskEditModalOpen = taskEditModal && taskEditModal.style.display === 'flex';
        const isDefaultValueModalOpen = defaultValueModal && defaultValueModal.style.display === 'flex';
        const isFullscreenModalOpen = fullscreenModal && fullscreenModal.style.display === 'flex';
        const isAnyModalOpen = isTaskEditModalOpen || isDefaultValueModalOpen || isFullscreenModalOpen;

        // 모달이 열려있지 않으면 리턴
        if (!isAnyModalOpen) return;

        // Alt+Left: Context Recall 뒤로가기
        if (keyEvent.altKey && keyEvent.key === 'ArrowLeft' && isTaskEditModalOpen && recallNavStack.length > 0) {
            keyEvent.preventDefault();
            (document.getElementById('modalBackBtn') as HTMLButtonElement)?.click();
            return;
        }

        // ESC 키: 팝오버가 열려있으면 먼저 닫기, 아니면 모달 닫기
        if (keyEvent.key === 'Escape') {
            const helpPopover = document.getElementById('markdownHelpPopover');
            if (helpPopover && helpPopover.classList.contains('active')) {
                closeMarkdownHelp();
                keyEvent.preventDefault();
                return;
            }
            keyEvent.preventDefault();
            keyEvent.stopPropagation();

            if (isTaskEditModalOpen && !isFullscreenMode) {
                // 작업 편집 모달 닫기
                await closeEditTaskModal();
            } else if (isDefaultValueModalOpen) {
                // 기본값 설정 모달 닫기
                closeDefaultValueModal();
            } else if (isFullscreenModalOpen) {
                // 전체 화면 모달 닫기
                const fullscreenCloseBtn = document.getElementById('fullscreenCloseBtn') as HTMLButtonElement;
                if (fullscreenCloseBtn) fullscreenCloseBtn.click();
            }
            return;
        }

        // Ctrl+Alt+S: Split 모드 토글
        if (keyEvent.ctrlKey && keyEvent.altKey && keyEvent.key.toLowerCase() === 's') {
            keyEvent.preventDefault();
            keyEvent.stopPropagation();
            const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
            const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            const wrapper = textarea?.closest('.textarea-wrapper') as HTMLElement;
            if (textarea && preview && wrapper) {
                toggleSplitMode(textarea, preview, wrapper);
            }
            return;
        }

        // Alt+T: 인라인 태그 구문 토글 (감싸기/해제)
        if (keyEvent.altKey && !keyEvent.ctrlKey && keyEvent.key.toLowerCase() === 't') {
            if (isMarkdownMode) return;
            keyEvent.preventDefault();
            keyEvent.stopPropagation();

            if (isFullscreenModalOpen) {
                if (currentFullscreenAdapter) {
                    toggleTagSyntax(currentFullscreenAdapter as any);
                } else {
                    const fsTA = document.getElementById('fullscreenDescription') as HTMLTextAreaElement;
                    if (fsTA) toggleTagSyntax(fsTA);
                }
            } else if (isTaskEditModalOpen) {
                const modal = document.getElementById('taskEditModal') as HTMLElement;
                if (modal?.getAttribute('data-readonly') === 'true') return;
                if (currentDesktopAdapter) {
                    toggleTagSyntax(currentDesktopAdapter as any);
                } else {
                    const ta = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
                    if (ta) toggleTagSyntax(ta);
                }
            }
            return;
        }

        // Ctrl+E: 마크다운 토글
        if (keyEvent.ctrlKey && keyEvent.key.toLowerCase() === 'e') {
            keyEvent.preventDefault();
            keyEvent.stopPropagation();

            // 현재 활성화된 마크다운 토글 함수 실행
            if (currentMarkdownToggle) {
                currentMarkdownToggle();
            }
        }

    }, true);
});
