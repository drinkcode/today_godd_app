import { postgresApi } from './postgresApi';
import { loadTasksOrder, saveBulk, saveTagWeightsDebounced } from './data';
import { renderGantt } from './render';
import { showPasswordModal as showPasswordModalGlobal, lockEditing, unlockEditing, tryRestoreUnlockState } from './auth';
import { state } from './config';
import {
    fetchEncryptionMeta,
    initializeEncryption,
    initializeEncryptionFromMember,
    isInitialized as isCryptoInitialized,
    isE2EEnabled,
    clearKeys,
    markE2EDisabled,
    persistDEK,
    persistDEKToSession,
    restoreDEK,
    restoreDEKFromSession,
    clearDEK,
    clearDEKFromSession,
    wrapDEKForMember,
    getRawDEK,
} from './crypto';
import { addSynonym, removeSynonym, getAllSynonyms, buildCooccurrenceMatrix, scheduleRecallSave } from './contextRecall';
import { clearTagGrouping, renderTagSidebar } from './tagSidebar';

/**
 * 프로젝트 관리 UI 컴포넌트
 * 프로젝트 생성, 선택, 인증 등의 기능을 제공합니다.
 */

interface Project {
    id: string;
    name: string;
    description?: string;
    is_public: boolean;
    is_premium?: boolean;
    require_password_for_access?: boolean;
    require_password_every_access?: boolean;
    e2e_enabled?: boolean;
    created_at: string;
}

/**
 * 프로젝트 관리 팩토리 함수
 * @description 클로저를 이용하여 상태를 캡슐화하고 this 없이 프로젝트 관리 기능 제공
 */
const createProjectManager = () => {
    /* ===== 상태 (클로저로 캡슐화) ===== */

    let modalElement: HTMLElement | null = null;
    let passwordModalElement: HTMLElement | null = null;
    let menuElement: HTMLElement | null = null;        // 드롭다운 메뉴 요소
    let menuBackdropElement: HTMLElement | null = null; // 모바일 메뉴 배경
    let currentProjects: Project[] = [];
    let currentProjectE2E: boolean = false; // E2E 활성 상태 추적

    /* ===== Private 함수들 ===== */

    /**
     * URL에서 프로젝트 ID로 접속 시도
     */
    const selectProjectFromUrl = async (projectId: string): Promise<void> => {
        try {
            // 프로젝트 인증 시도 (URL 업데이트 스킵)
            await selectProject(projectId, true);
        } catch (error) {
            console.error('URL 프로젝트 접속 실패:', error);
            // 실패하면 프로젝트 선택 모달 표시
            await showProjectModal();
        }
    };

    /**
     * 프로젝트 전환 버튼 추가
     */
    const addProjectSwitchButton = (): void => {
        const rightPanel = document.querySelector('#ganttControlsPanel .controls-panel-right');
        if (!rightPanel) return;

        const projectButton = document.createElement('button');
        projectButton.id = 'project-switch-btn';
        projectButton.className = 'btn btn-secondary';
        projectButton.innerHTML = '<span class="btn-icon">🗂️</span><span class="btn-label">프로젝트</span>';
        projectButton.onclick = (e) => { e.stopPropagation(); showProjectMenu(projectButton); };
        rightPanel.appendChild(projectButton);

        // 현재 프로젝트 표시 (가장 오른쪽)
        const projectDisplay = document.createElement('span');
        projectDisplay.id = 'current-project-display';
        projectDisplay.style.cssText = 'font-weight: bold;';
        rightPanel.appendChild(projectDisplay);

        // 모바일 프로젝트 버튼 연결
        const mobileProjectBtn = document.getElementById('project-switch-btn-mobile');
        if (mobileProjectBtn) {
            mobileProjectBtn.onclick = (e) => { e.stopPropagation(); showProjectMenu(mobileProjectBtn); };
        }

        updateProjectDisplay();
    };

    /**
     * 현재 프로젝트 표시 업데이트
     */
    const updateProjectDisplay = (): void => {
        const display = document.getElementById('current-project-display');
        const mobileDisplay = document.getElementById('current-project-display-mobile');

        const currentProjectId = postgresApi.getCurrentProject();
        const projectName = currentProjectId
            ? (currentProjects.find(p => p.id === currentProjectId)?.name || '프로젝트 미선택')
            : '프로젝트 미선택';

        const projectText = currentProjectE2E ? `\uD83D\uDD10 ${projectName}` : projectName;

        if (display) {
            display.textContent = projectText;
        }

        if (mobileDisplay) {
            mobileDisplay.textContent = projectText;
        }
    };

    /* ===== 드롭다운 메뉴 ===== */

    const handleOutsideMenuClick = (e: MouseEvent): void => {
        if (menuElement && !menuElement.contains(e.target as Node)) {
            closeProjectMenu();
        }
    };

    const handleMenuEscape = (e: KeyboardEvent): void => {
        if (e.key === 'Escape') {
            closeProjectMenu();
        }
    };

    const closeProjectMenu = (): void => {
        if (menuElement) {
            menuElement.remove();
            menuElement = null;
        }
        if (menuBackdropElement) {
            menuBackdropElement.remove();
            menuBackdropElement = null;
        }
        document.removeEventListener('click', handleOutsideMenuClick);
        document.removeEventListener('keydown', handleMenuEscape);
    };

    /**
     * 프로젝트 드롭다운 메뉴 표시
     */
    const showProjectMenu = (triggerElement?: HTMLElement): void => {
        // 이미 열려 있으면 토글(닫기)
        if (menuElement) {
            closeProjectMenu();
            return;
        }

        addStyles();

        const currentProjectId = postgresApi.getCurrentProject();
        const hasCurrentProject = !!currentProjectId;

        menuElement = document.createElement('div');
        menuElement.className = 'project-menu';

        const items = [
            { label: '새 프로젝트', icon: '➕', action: () => { closeProjectMenu(); showNewProjectModal(); }, disabled: false },
            { label: '프로젝트 설정', icon: '⚙️', action: () => { closeProjectMenu(); showProjectSettingsModal(); }, disabled: !hasCurrentProject },
            { label: '프로젝트 전체보기', icon: '📋', action: async () => {
                closeProjectMenu();
                const projectId = postgresApi.getCurrentProject();
                if (projectId) await discardQuickstartProject(projectId);
                window.location.href = '/projects';
            }, disabled: false },
            { label: 'ID로 접속', icon: '🔗', action: () => { closeProjectMenu(); showJoinByIdModal(); }, disabled: false },
        ];

        items.forEach(item => {
            const menuItem = document.createElement('button');
            menuItem.className = 'project-menu-item';
            if (item.disabled) menuItem.classList.add('disabled');
            menuItem.disabled = item.disabled;
            menuItem.innerHTML = `<span class="project-menu-icon">${item.icon}</span> ${item.label}`;
            if (!item.disabled) {
                menuItem.addEventListener('click', (e) => { e.stopPropagation(); item.action(); });
            }
            menuElement!.appendChild(menuItem);
        });

        document.body.appendChild(menuElement);

        // 모바일: 하단 시트 스타일
        const isMobile = window.innerWidth <= 768;
        if (isMobile) {
            menuBackdropElement = document.createElement('div');
            menuBackdropElement.className = 'project-menu-backdrop';
            menuBackdropElement.addEventListener('click', closeProjectMenu);
            document.body.appendChild(menuBackdropElement);
            menuElement.classList.add('project-menu-mobile');
        } else {
            // 데스크톱: 버튼 아래에 위치
            const trigger = triggerElement || document.getElementById('project-switch-btn');
            if (trigger) {
                const rect = trigger.getBoundingClientRect();
                menuElement.style.top = `${rect.bottom + 4}px`;
                menuElement.style.left = `${rect.left}px`;

                // 오른쪽 넘침 방지
                const menuWidth = 220;
                if (rect.left + menuWidth > window.innerWidth - 16) {
                    menuElement.style.left = `${window.innerWidth - menuWidth - 16}px`;
                }
            }
        }

        // 외부 클릭/Escape 닫기
        setTimeout(() => {
            document.addEventListener('click', handleOutsideMenuClick);
            document.addEventListener('keydown', handleMenuEscape);
        }, 0);
    };

    /* ===== 모달 공통 유틸리티 ===== */

    const closeModal = (): void => {
        if (modalElement) {
            modalElement.remove();
            modalElement = null;
        }
    };

    const createModalOverlay = (): HTMLElement => {
        const overlay = document.createElement('div');
        overlay.className = 'modal project-modal';
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.7); display: flex;
            justify-content: center; align-items: center; z-index: 10000;
        `;
        return overlay;
    };

    const createModalContent = (): HTMLElement => {
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; border-radius: 8px; padding: 20px;
            width: 500px; max-height: 80vh; overflow-y: auto;
        `;
        return content;
    };

    const setupModalCloseHandlers = (overlay: HTMLElement): void => {
        // 배경 클릭으로 닫기
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
        });
        // Escape 닫기
        const escHandler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
    };

    /* ===== 옵션 카드 공통 이벤트 리스너 ===== */

    const setupOptionCardListeners = (container: HTMLElement, visibilityRadioName: string, securityRadioName: string, publicSecurityId: string, privateSecurityId: string): void => {
        const optionCards = container.querySelectorAll('.option-card');
        optionCards.forEach(card => {
            card.addEventListener('click', () => {
                const radioName = card.getAttribute('data-radio');
                const radioValue = card.getAttribute('data-value');

                // 같은 그룹의 다른 카드에서 selected 제거
                const sameGroupCards = container.querySelectorAll(`.option-card[data-radio="${radioName}"]`);
                sameGroupCards.forEach(c => c.classList.remove('selected'));

                // 현재 카드에 selected 추가
                card.classList.add('selected');

                // 숨겨진 라디오 버튼 체크
                const radio = card.querySelector(`input[name="${radioName}"][value="${radioValue}"]`) as HTMLInputElement;
                if (radio) radio.checked = true;

                // 공개/비공개 변경 시 외부인 접속 보안 옵션 토글
                if (radioName === visibilityRadioName) {
                    const publicSecurityOptions = container.querySelector(`#${publicSecurityId}`);
                    const privateSecurityOptions = container.querySelector(`#${privateSecurityId}`);
                    const isPublic = radioValue === 'public';

                    if (publicSecurityOptions && privateSecurityOptions) {
                        (publicSecurityOptions as HTMLElement).style.display = isPublic ? 'grid' : 'none';
                        (privateSecurityOptions as HTMLElement).style.display = isPublic ? 'none' : 'grid';
                    }

                    // 기본값 선택 및 selected 클래스 추가
                    const securityCards = container.querySelectorAll(`.option-card[data-radio="${securityRadioName}"]`);
                    securityCards.forEach(c => c.classList.remove('selected'));

                    if (isPublic) {
                        const noPasswordCard = container.querySelector(`.option-card[data-value="no-password"][data-radio="${securityRadioName}"]`);
                        const noPasswordRadio = container.querySelector(`input[name="${securityRadioName}"][value="no-password"]`) as HTMLInputElement;
                        if (noPasswordCard && noPasswordRadio) {
                            noPasswordCard.classList.add('selected');
                            noPasswordRadio.checked = true;
                        }
                    } else {
                        const linkOnlyCard = container.querySelector(`.option-card[data-value="link-only"][data-radio="${securityRadioName}"]`);
                        const linkOnlyRadio = container.querySelector(`input[name="${securityRadioName}"][value="link-only"]`) as HTMLInputElement;
                        if (linkOnlyCard && linkOnlyRadio) {
                            linkOnlyCard.classList.add('selected');
                            linkOnlyRadio.checked = true;
                        }
                    }
                }
            });
        });
    };

    /* ===== 새 프로젝트 모달 ===== */

    /**
     * 새 프로젝트 생성 모달 표시
     */
    const showNewProjectModal = async (): Promise<void> => {
        closeModal();

        modalElement = createModalOverlay();
        const modalContent = createModalContent();

        modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">새 프로젝트</h2>
                <button class="project-modal-close" style="background:none;border:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
            </div>
            <form id="create-project-form">
                <div class="form-group">
                    <label for="project-name">프로젝트 이름 *</label>
                    <input type="text" id="project-name" placeholder="예: 2026년 상반기 프로젝트" required>
                </div>
                <div class="form-group">
                    <label for="project-description">설명</label>
                    <textarea id="project-description" rows="2" placeholder="프로젝트에 대한 간단한 설명 (선택사항)"></textarea>
                </div>

                <div class="form-group">
                    <label for="project-password">프로젝트 비밀번호 *</label>
                    <small style="display: block; color: #666; margin-bottom: 5px;">프로젝트 관리 및 편집에 사용됩니다</small>
                    <div style="position: relative;">
                        <input type="password" id="project-password" placeholder="비밀번호 입력" required style="padding-right: 40px;">
                        <button type="button" id="toggle-password" style="
                            position: absolute;
                            right: 5px;
                            top: 50%;
                            transform: translateY(-50%);
                            background: none;
                            border: none;
                            cursor: pointer;
                            padding: 5px;
                            color: #666;
                        " title="비밀번호 표시/숨기기">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="password-eye-icon">
                                <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                                <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                                <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">프로젝트 생성</button>

                <!-- 고급 설정 토글 -->
                <div style="text-align: center; margin-top: 16px;">
                    <button type="button" id="toggle-advanced-settings" style="
                        background: none; border: none; cursor: pointer;
                        color: #999; font-size: 13px; padding: 4px 8px;
                    ">고급 설정 <span id="advanced-arrow">▼</span></button>
                </div>
                <div id="advanced-settings" style="display: none; margin-top: 12px;">
                    <!-- 공개 여부 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">공개 설정</label>
                        <div class="option-cards-grid">
                            <div class="option-card selected" data-value="public" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="public" checked style="display: none;">
                                <div class="card-icon">🌐</div>
                                <div class="card-title">공개</div>
                                <div class="card-description">프로젝트 목록에 표시됩니다</div>
                            </div>
                            <div class="option-card" data-value="private" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="private" style="display: none;">
                                <div class="card-icon">🔒</div>
                                <div class="card-title">
                                    비공개
                                    <span class="premium-badge-inline">Premium</span>
                                </div>
                                <div class="card-description">링크를 아는 사람만 접근할 수 있습니다</div>
                            </div>
                        </div>
                    </div>

                    <!-- 외부인 접속 보안 설정 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">외부인 접속 보안</label>
                        <div id="security-options">
                            <div id="public-security-options" class="option-cards-grid">
                                <div class="option-card selected" data-value="no-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="no-password" checked style="display: none;">
                                    <div class="card-icon">✓</div>
                                    <div class="card-title">비밀번호 없이 접속</div>
                                    <div class="card-description">누구나 자유롭게 프로젝트를 볼 수 있습니다</div>
                                </div>
                                <div class="option-card" data-value="password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="password" style="display: none;">
                                    <div class="card-icon">🔑</div>
                                    <div class="card-title">
                                        비밀번호 필요
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">비밀번호를 입력해야 프로젝트를 볼 수 있습니다</div>
                                </div>
                            </div>
                            <div id="private-security-options" class="option-cards-grid" style="display: none;">
                                <div class="option-card" data-value="link-only" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-only" style="display: none;">
                                    <div class="card-icon">🔗</div>
                                    <div class="card-title">링크만으로 접속</div>
                                    <div class="card-description">링크가 있으면 비밀번호 없이 볼 수 있습니다</div>
                                </div>
                                <div class="option-card" data-value="link-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-password" style="display: none;">
                                    <div class="card-icon">🔐</div>
                                    <div class="card-title">링크 + 비밀번호</div>
                                    <div class="card-description">링크와 비밀번호 모두 필요합니다</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>

            <div style="text-align: center; margin-top: 16px; padding-top: 16px; border-top: 1px solid #eee;">
                <span style="color: #999; font-size: 13px;">이미 프로젝트가 있나요?</span>
                <button type="button" id="go-to-existing-projects" style="
                    background: none; border: none; cursor: pointer;
                    color: #4285f4; font-size: 13px; font-weight: 500;
                    text-decoration: underline; padding: 0 4px;
                ">기존 프로젝트 열기</button>
            </div>
        `;

        modalElement.appendChild(modalContent);
        document.body.appendChild(modalElement);
        addStyles();
        setupModalCloseHandlers(modalElement);

        // 닫기 버튼
        modalContent.querySelector('.project-modal-close')?.addEventListener('click', closeModal);

        // 생성 폼 이벤트
        setupCreateFormEventListeners();
    };

    /**
     * 새 프로젝트 폼 이벤트 리스너 설정
     */
    const setupCreateFormEventListeners = (): void => {
        if (!modalElement) return;

        // 폼 제출
        const createForm = modalElement.querySelector('#create-project-form');
        if (createForm) {
            createForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await createProject();
            });
        }

        // 옵션 카드 이벤트
        setupOptionCardListeners(modalElement, 'project-visibility', 'security-level', 'public-security-options', 'private-security-options');

        // 비밀번호 표시/숨기기 토글
        const togglePasswordBtn = modalElement.querySelector('#toggle-password');
        const passwordInput = modalElement.querySelector('#project-password') as HTMLInputElement;
        const eyeIcon = modalElement.querySelector('#password-eye-icon');

        if (togglePasswordBtn && passwordInput && eyeIcon) {
            togglePasswordBtn.addEventListener('click', () => {
                const isPassword = passwordInput.type === 'password';
                passwordInput.type = isPassword ? 'text' : 'password';

                if (isPassword) {
                    eyeIcon.innerHTML = `
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                    `;
                } else {
                    eyeIcon.innerHTML = `
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    `;
                }
            });
        }

        // 고급 설정 토글
        const toggleAdvancedBtn = modalElement.querySelector('#toggle-advanced-settings');
        const advancedSettings = modalElement.querySelector('#advanced-settings') as HTMLElement;
        const advancedArrow = modalElement.querySelector('#advanced-arrow');
        if (toggleAdvancedBtn && advancedSettings && advancedArrow) {
            toggleAdvancedBtn.addEventListener('click', () => {
                const isHidden = advancedSettings.style.display === 'none';
                advancedSettings.style.display = isHidden ? 'block' : 'none';
                advancedArrow.textContent = isHidden ? '▲' : '▼';
            });
        }

        // 기존 프로젝트 열기 버튼
        const goToExistingBtn = modalElement.querySelector('#go-to-existing-projects');
        if (goToExistingBtn) {
            goToExistingBtn.addEventListener('click', () => {
                showProjectSelectionModal();
            });
        }
    };

    /* ===== 프로젝트 설정 모달 ===== */

    /**
     * 프로젝트 설정 모달 표시
     */
    const showProjectSettingsModal = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        closeModal();

        modalElement = createModalOverlay();
        const modalContent = createModalContent();

        modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0;">
                <h2 style="margin: 0;">프로젝트 설정</h2>
                <button class="project-modal-close" style="background:none;border:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
            </div>

            <!-- 탭 네비게이션 -->
            <div class="settings-tabs">
                <button class="settings-tab active" data-tab="general">일반</button>
                <button class="settings-tab" data-tab="security">보안</button>
                <button class="settings-tab" data-tab="collaboration">협업</button>
                <button class="settings-tab" data-tab="advanced">고급</button>
            </div>

            <!-- 일반 탭 -->
            <div class="settings-tab-content active" data-tab-content="general">
                <div class="settings-section">
                    <form id="update-project-info-form">
                        <div class="form-group">
                            <label for="settings-project-name">프로젝트 이름 *</label>
                            <input type="text" id="settings-project-name" required>
                        </div>
                        <div class="form-group">
                            <label for="settings-project-description">설명</label>
                            <textarea id="settings-project-description" rows="3"></textarea>
                        </div>

                        <!-- 공개 설정 -->
                        <div class="form-group">
                            <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">공개 설정</label>
                            <div class="option-cards-grid">
                                <div class="option-card" data-value="public" data-radio="settings-visibility">
                                    <input type="radio" name="settings-visibility" value="public" style="display: none;">
                                    <div class="card-icon">🌐</div>
                                    <div class="card-title">공개</div>
                                    <div class="card-description">프로젝트 목록에 표시됩니다</div>
                                </div>
                                <div class="option-card" data-value="private" data-radio="settings-visibility">
                                    <input type="radio" name="settings-visibility" value="private" style="display: none;">
                                    <div class="card-icon">🔒</div>
                                    <div class="card-title">
                                        비공개
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">링크를 아는 사람만 접근할 수 있습니다</div>
                                </div>
                            </div>
                        </div>

                        <!-- 비밀번호 확인 -->
                        <div class="form-group">
                            <label for="settings-password">비밀번호 확인 *</label>
                            <input type="password" id="settings-password" placeholder="프로젝트 비밀번호를 입력하세요" required>
                            <p style="color: #666; font-size: 12px; margin-top: 5px;">
                                설정을 변경하려면 프로젝트 비밀번호가 필요합니다.
                            </p>
                        </div>

                        <button type="submit" class="btn btn-primary">정보 업데이트</button>
                    </form>
                </div>
            </div>

            <!-- 보안 탭 -->
            <div class="settings-tab-content" data-tab-content="security">
                <!-- 외부인 접속 보안 -->
                <div class="settings-section">
                    <h4>외부인 접속 보안</h4>
                    <div id="settings-security-options">
                        <!-- 공개 선택 시 옵션 -->
                        <div id="settings-public-security" class="option-cards-grid">
                            <div class="option-card" data-value="no-password" data-radio="settings-security">
                                <input type="radio" name="settings-security" value="no-password" style="display: none;">
                                <div class="card-icon">✓</div>
                                <div class="card-title">비밀번호 없이 접속</div>
                                <div class="card-description">누구나 자유롭게 프로젝트를 볼 수 있습니다</div>
                            </div>
                            <div class="option-card" data-value="password" data-radio="settings-security">
                                <input type="radio" name="settings-security" value="password" style="display: none;">
                                <div class="card-icon">🔑</div>
                                <div class="card-title">
                                    비밀번호 필요
                                    <span class="premium-badge-inline">Premium</span>
                                </div>
                                <div class="card-description">비밀번호를 입력해야 프로젝트를 볼 수 있습니다</div>
                            </div>
                        </div>

                        <!-- 비공개 선택 시 옵션 -->
                        <div id="settings-private-security" class="option-cards-grid" style="display: none;">
                            <div class="option-card" data-value="link-only" data-radio="settings-security">
                                <input type="radio" name="settings-security" value="link-only" style="display: none;">
                                <div class="card-icon">🔗</div>
                                <div class="card-title">링크만으로 접속</div>
                                <div class="card-description">링크가 있으면 비밀번호 없이 볼 수 있습니다</div>
                            </div>
                            <div class="option-card" data-value="link-password" data-radio="settings-security">
                                <input type="radio" name="settings-security" value="link-password" style="display: none;">
                                <div class="card-icon">🔐</div>
                                <div class="card-title">링크 + 비밀번호</div>
                                <div class="card-description">링크와 비밀번호 모두 필요합니다</div>
                            </div>
                        </div>
                    </div>

                    <!-- 접속 보안 -->
                    <div style="margin-top: 15px; padding: 12px; background: #f8f9fa; border-radius: 8px;">
                        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: normal; margin: 0;">
                            <input type="checkbox" id="settings-require-password-every-access">
                            <span>매번 접속할 때마다 비밀번호 입력 요구</span>
                        </label>
                        <p style="color: #666; font-size: 12px; margin: 5px 0 0 26px;">
                            비활성화하면 한번 잠금 해제 후 앱을 다시 열어도 비밀번호 없이 접속됩니다.
                        </p>
                    </div>
                </div>

                <!-- 비밀번호 변경 -->
                <div class="settings-section">
                    <h4>비밀번호 변경</h4>
                    <div id="password-management">
                        <!-- 비밀번호 관리 UI가 동적으로 로드됨 -->
                    </div>
                </div>

                <!-- 완전 암호화 설정 -->
                <div class="settings-section" id="e2e-section">
                    <h4>완전 암호화 <span class="premium-badge-inline">Premium</span></h4>
                    <p style="color: #666; font-size: 13px; margin-bottom: 15px;">
                        활성화하면 태스크 이름과 설명이 암호화되어 서버에서도 읽을 수 없습니다.<br>
                        비밀번호를 분실하면 데이터를 복구할 수 없으므로 복구키를 반드시 보관하세요.
                    </p>
                    <div id="e2e-status">
                        <!-- 동적 렌더링 -->
                    </div>
                </div>
            </div>

            <!-- 협업 탭 -->
            <div class="settings-tab-content" data-tab-content="collaboration">
                <div class="settings-section" id="member-section">
                    <h4>멤버 관리 <span class="premium-badge-inline">Premium</span></h4>
                    <p style="color: #666; font-size: 13px; margin-bottom: 15px;">
                        멤버를 추가하고 고유 링크를 공유하면, 로그인 없이 각자의 신원으로 프로젝트에 참여할 수 있습니다.
                    </p>
                    <div id="member-list-container">
                        <!-- 동적 렌더링 -->
                    </div>
                    <div id="member-add-form" style="margin-top: 12px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                        <input type="text" id="new-member-name" placeholder="멤버 이름" style="flex: 1; min-width: 120px; padding: 8px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px;">
                        <select id="new-member-role" style="padding: 8px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px;">
                            <option value="editor">편집자</option>
                            <option value="viewer">뷰어</option>
                        </select>
                        <button type="button" id="add-member-btn" class="btn btn-primary" style="white-space: nowrap;">멤버 추가</button>
                    </div>
                </div>
            </div>

            <!-- 고급 탭 -->
            <div class="settings-tab-content" data-tab-content="advanced">
                <!-- API 키 설정 -->
                <div class="settings-section" id="api-key-section">
                    <h4>API 키 <span class="premium-badge-inline">Premium</span></h4>
                    <p style="color: #666; font-size: 13px; margin-bottom: 15px;">
                        외부 앱이나 스크립트에서 이 프로젝트의 태스크 데이터에 접근할 수 있습니다.
                        <a href="/docs/api" target="_blank" style="color: #FF4081; text-decoration: none;">API 문서 보기 ↗</a>
                    </p>
                    <div id="api-key-status">
                        <!-- 동적 렌더링 -->
                    </div>
                </div>

                <!-- 맥락 회상: 유의어 사전 -->
                <div class="settings-section" id="synonym-section">
                    <h4 class="section-title">🔗 맥락 회상 — 유의어 사전</h4>
                    <p class="section-desc">
                        같은 의미지만 다른 단어를 연결하면, 글을 쓸 때 관련 내용을 더 정확하게 찾아줍니다.<br>
                        예: "로그인" ↔ "인증", "결제" ↔ "구매"
                    </p>
                    <div id="synonym-list" class="synonym-list"></div>
                    <div class="synonym-input-row">
                        <input type="text" id="synonym-word-input" class="synonym-input" placeholder="단어">
                        <span class="synonym-arrow">↔</span>
                        <input type="text" id="synonym-pair-input" class="synonym-input" placeholder="유의어">
                        <button type="button" id="add-synonym-btn" class="btn btn-primary synonym-add-btn">추가</button>
                    </div>
                    <div class="synonym-cooccurrence-row">
                        <button type="button" id="rebuild-cooccurrence-btn" class="btn synonym-rebuild-btn">
                            연관어 분석
                        </button>
                        <span class="synonym-rebuild-desc">내 태스크에서 자주 함께 쓰이는 단어를 찾아 연결합니다</span>
                    </div>
                </div>

                <!-- 위험 구역 -->
                <div class="settings-section danger-zone">
                    <h4>위험 구역</h4>
                    <p style="color: #666; margin-bottom: 10px;">이 작업은 되돌릴 수 없습니다.</p>
                    <button type="button" id="delete-project-btn" class="btn btn-danger">프로젝트 삭제</button>
                </div>
            </div>
        `;

        modalElement.appendChild(modalContent);
        document.body.appendChild(modalElement);
        addStyles();
        setupModalCloseHandlers(modalElement);

        // 닫기 버튼
        modalContent.querySelector('.project-modal-close')?.addEventListener('click', closeModal);

        // 탭 전환 로직
        const tabs = modalContent.querySelectorAll('.settings-tab');
        const tabContents = modalContent.querySelectorAll('.settings-tab-content');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.getAttribute('data-tab');
                tabs.forEach(t => t.classList.remove('active'));
                tabContents.forEach(c => (c as HTMLElement).classList.remove('active'));
                tab.classList.add('active');
                modalContent.querySelector(`.settings-tab-content[data-tab-content="${targetTab}"]`)?.classList.add('active');
            });
        });

        // 프로젝트 설정 로드
        await loadProjectSettings();

        // 유의어 사전 UI 초기화
        setupSynonymUI();

        // 멤버 관리 UI 초기화
        setupMemberUI();
    };

    /* ===== 멤버 관리 UI ===== */

    const MEMBER_COLORS = ['#4A90D9', '#E74C3C', '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C', '#E67E22', '#3498DB'];

    const setupMemberUI = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const container = document.getElementById('member-list-container');
        const addBtn = document.getElementById('add-member-btn');
        if (!container) return;

        // 멤버 목록 로드
        const loadMembers = async () => {
            try {
                const data = await postgresApi.listMembers(currentProjectId);
                const members = data.members || [];
                state.projectMembers = members;

                if (members.length === 0) {
                    container.innerHTML = '<p style="color: #999; font-size: 13px;">아직 멤버가 없습니다.</p>';
                    return;
                }

                container.innerHTML = members.map((m: any) => `
                    <div class="member-row" data-member-id="${m.id}" style="display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
                        <div style="width: 32px; height: 32px; border-radius: 50%; background: ${m.color}; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 13px; font-weight: 700; flex-shrink: 0;">
                            ${m.name.charAt(0)}
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-size: 14px; font-weight: 500;">${m.name}</div>
                            <div style="font-size: 11px; color: #999;">${m.role === 'editor' ? '편집자' : m.role === 'viewer' ? '뷰어' : '소유자'} · ${m.tokenPrefix}...</div>
                        </div>
                        <button class="member-copy-link-btn" data-mid="${m.id}" style="background: none; border: 1px solid #ddd; border-radius: 6px; padding: 4px 10px; font-size: 12px; cursor: pointer; color: #555;" title="링크 재발급 & 복사">링크 복사</button>
                        <button class="member-delete-btn" data-mid="${m.id}" style="background: none; border: none; font-size: 16px; cursor: pointer; color: #ccc; padding: 4px;" title="삭제">&times;</button>
                    </div>
                `).join('');

                // 링크 복사 버튼
                container.querySelectorAll('.member-copy-link-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const mid = (e.currentTarget as HTMLElement).dataset.mid;
                        if (!mid) return;
                        const btnEl = e.currentTarget as HTMLButtonElement;
                        const origText = btnEl.textContent || '링크 복사';
                        const origStyle = btnEl.style.cssText;
                        btnEl.disabled = true;
                        btnEl.textContent = '처리중...';
                        try {
                            const result = await postgresApi.regenerateMemberToken(currentProjectId, parseInt(mid));

                            // 토큰 재발급 시 DEK도 새 토큰으로 재래핑
                            const rawDek = getRawDEK();
                            if (isE2EEnabled() && rawDek && result.token) {
                                try {
                                    const dekMeta = await wrapDEKForMember(result.token, rawDek);
                                    await postgresApi.uploadMemberDEK(currentProjectId, parseInt(mid), dekMeta);
                                } catch (e) {
                                    console.error('[Member] DEK 재래핑 실패:', e);
                                }
                            }

                            const link = `${window.location.origin}/project/${currentProjectId}?m=${result.token}`;
                            await navigator.clipboard.writeText(link);
                            btnEl.textContent = '복사됨!';
                            btnEl.style.cssText = origStyle.replace(/color:[^;]+/, 'color: #fff').replace(/background:[^;]+/, 'background: #4CAF50') + '; border-color: #4CAF50;';
                            setTimeout(() => { btnEl.textContent = origText; btnEl.style.cssText = origStyle; btnEl.disabled = false; }, 2000);
                        } catch (err) {
                            console.error('링크 복사 실패:', err);
                            btnEl.textContent = '실패';
                            btnEl.style.cssText = origStyle.replace(/color:[^;]+/, 'color: #fff').replace(/background:[^;]+/, 'background: #e53935') + '; border-color: #e53935;';
                            setTimeout(() => { btnEl.textContent = origText; btnEl.style.cssText = origStyle; btnEl.disabled = false; }, 2000);
                        }
                    });
                });

                // 삭제 버튼
                container.querySelectorAll('.member-delete-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const mid = (e.currentTarget as HTMLElement).dataset.mid;
                        if (!mid) return;
                        if (!confirm('이 멤버를 삭제하시겠습니까? 해당 멤버의 링크가 무효화됩니다.')) return;
                        try {
                            await postgresApi.deleteMember(currentProjectId, parseInt(mid));
                            await loadMembers();
                        } catch (err) {
                            console.error('멤버 삭제 실패:', err);
                        }
                    });
                });
            } catch (err) {
                container.innerHTML = '<p style="color: #999; font-size: 13px;">멤버 목록을 불러올 수 없습니다.</p>';
            }
        };

        // 멤버 추가 버튼
        addBtn?.addEventListener('click', async () => {
            const nameInput = document.getElementById('new-member-name') as HTMLInputElement;
            const roleSelect = document.getElementById('new-member-role') as HTMLSelectElement;
            const name = nameInput?.value.trim();
            if (!name) { nameInput?.focus(); return; }

            const color = MEMBER_COLORS[state.projectMembers.length % MEMBER_COLORS.length];
            try {
                const result = await postgresApi.createMember(currentProjectId, name, color, roleSelect.value);

                // E2E 프로젝트면 멤버용 DEK 래핑 후 서버에 저장
                const rawDek = getRawDEK();
                if (isE2EEnabled() && rawDek && result.token && result.member?.id) {
                    try {
                        const dekMeta = await wrapDEKForMember(result.token, rawDek);
                        await postgresApi.uploadMemberDEK(currentProjectId, result.member.id, dekMeta);
                    } catch (e) {
                        console.error('[Member] DEK 래핑 실패:', e);
                    }
                }

                // 최초 생성 시 토큰을 보여주고 링크 복사
                const link = `${window.location.origin}/project/${currentProjectId}?m=${result.token}`;
                await navigator.clipboard.writeText(link);
                nameInput.value = '';
                await loadMembers();
                alert(`멤버 "${name}"이(가) 추가되었습니다.\n고유 링크가 클립보드에 복사되었습니다.`);
            } catch (err: any) {
                alert(err.message || '멤버 추가에 실패했습니다.');
            }
        });

        await loadMembers();
    };

    /* ===== 프로젝트 선택 모달 (초기 진입/폴백용) ===== */

    /**
     * 프로젝트 선택 모달 표시 (URL 직접 접속 실패 시, 초기 진입 시 사용)
     */
    const showProjectSelectionModal = async (): Promise<void> => {
        // 퀵스타트 프로젝트에서 전환 시도 → 먼저 설정 유도
        if (isQuickStartProject() && state.tasks.length > 0) {
            showProjectSetupModal();
            return;
        }

        closeModal();

        modalElement = createModalOverlay();
        const modalContent = createModalContent();

        modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">프로젝트 선택</h2>
                <a href="/projects" style="
                    color: #FF4081;
                    text-decoration: none;
                    font-size: 14px;
                    font-weight: 500;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                ">
                    전체 보기
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
                    </svg>
                </a>
            </div>
            <div id="project-list">
                <p>프로젝트 목록을 불러오는 중...</p>
            </div>
            <div style="margin-top: 16px; text-align: center;">
                <button id="project-selection-create-btn" class="btn btn-primary" style="width: 100%;">
                    ➕ 새 프로젝트 만들기
                </button>
            </div>
        `;

        modalElement.appendChild(modalContent);
        document.body.appendChild(modalElement);
        addStyles();

        // "새 프로젝트 만들기" 버튼
        modalContent.querySelector('#project-selection-create-btn')?.addEventListener('click', () => {
            showNewProjectModal();
        });

        // 프로젝트 목록 로드
        await loadProjectList();
    };

    /**
     * 프로젝트 ID/URL 입력으로 접속하는 모달
     */
    const showJoinByIdModal = (): void => {
        closeModal();

        modalElement = createModalOverlay();
        const modalContent = createModalContent();

        modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">프로젝트 ID로 접속</h2>
                <button class="project-modal-close" style="background:none;border:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
            </div>
            <p style="color:#666;font-size:14px;margin-bottom:16px;">
                공유받은 프로젝트 ID 또는 URL을 입력하세요
            </p>
            <input type="text" id="join-project-id-input"
                placeholder="프로젝트 ID 또는 URL 붙여넣기"
                style="width:100%;padding:12px;border:1px solid #ddd;border-radius:8px;font-size:15px;box-sizing:border-box;">
            <div id="join-project-error" style="color:#ef4444;font-size:13px;margin-top:8px;display:none;"></div>
            <button id="join-project-btn" class="btn btn-primary" style="width:100%;margin-top:16px;padding:12px;">
                접속하기
            </button>
        `;

        modalElement.appendChild(modalContent);
        document.body.appendChild(modalElement);
        addStyles();

        const input = modalContent.querySelector('#join-project-id-input') as HTMLInputElement;
        const errorDiv = modalContent.querySelector('#join-project-error') as HTMLElement;
        const joinBtn = modalContent.querySelector('#join-project-btn') as HTMLButtonElement;
        const closeBtn = modalContent.querySelector('.project-modal-close') as HTMLButtonElement;

        const extractProjectId = (value: string): string => {
            const trimmed = value.trim();
            const urlMatch = trimmed.match(/\/project\/([^\/\s?#]+)/);
            if (urlMatch) return urlMatch[1];
            return trimmed;
        };

        const handleJoin = async () => {
            const projectId = extractProjectId(input.value);
            if (!projectId) {
                errorDiv.textContent = '프로젝트 ID를 입력해주세요.';
                errorDiv.style.display = 'block';
                return;
            }

            joinBtn.disabled = true;
            joinBtn.textContent = '접속 중...';
            errorDiv.style.display = 'none';

            try {
                closeModal();
                await selectProject(projectId);
            } catch (error: any) {
                const msg = error?.message || '프로젝트에 접속할 수 없습니다.';
                if (!msg.includes('비밀번호')) {
                    showJoinByIdModal();
                    const newError = document.querySelector('#join-project-error') as HTMLElement;
                    const newInput = document.querySelector('#join-project-id-input') as HTMLInputElement;
                    if (newError) {
                        newError.textContent = '존재하지 않는 프로젝트이거나 접속할 수 없습니다.';
                        newError.style.display = 'block';
                    }
                    if (newInput) newInput.value = projectId;
                }
            }
        };

        joinBtn.addEventListener('click', handleJoin);
        input.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleJoin(); });
        closeBtn.addEventListener('click', () => closeModal());
        input.focus();
    };

    // 하위 호환성 별칭
    const showProjectModal = showProjectSelectionModal;

    /* ===== 유의어 사전 UI ===== */

    const setupSynonymUI = (): void => {
        renderSynonymList();

        // 추가 버튼
        document.getElementById('add-synonym-btn')?.addEventListener('click', () => {
            const wordInput = document.getElementById('synonym-word-input') as HTMLInputElement;
            const pairInput = document.getElementById('synonym-pair-input') as HTMLInputElement;
            const word = wordInput?.value?.trim();
            const pair = pairInput?.value?.trim();
            if (word && pair && word !== pair) {
                addSynonym(word, pair);
                wordInput.value = '';
                pairInput.value = '';
                renderSynonymList();
            }
        });

        // Enter 키로 추가
        const handleEnter = (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('add-synonym-btn')?.click();
            }
        };
        document.getElementById('synonym-word-input')?.addEventListener('keypress', handleEnter);
        document.getElementById('synonym-pair-input')?.addEventListener('keypress', handleEnter);

        // 동시출현 재학습 버튼
        document.getElementById('rebuild-cooccurrence-btn')?.addEventListener('click', () => {
            buildCooccurrenceMatrix();
            scheduleRecallSave();
            alert('동시출현 학습이 완료되었습니다.');
        });
    };

    const renderSynonymList = (): void => {
        const container = document.getElementById('synonym-list');
        if (!container) return;

        const synonyms = getAllSynonyms();
        if (synonyms.size === 0) {
            container.innerHTML = '<p class="synonym-empty">등록된 유의어가 없습니다.</p>';
            return;
        }

        // 중복 방지: 이미 표시한 쌍 추적
        const displayed = new Set<string>();
        let html = '<div class="synonym-pair-list">';

        for (const [word, syns] of synonyms) {
            for (const syn of syns) {
                const pairKey = [word, syn].sort().join('|');
                if (displayed.has(pairKey)) continue;
                displayed.add(pairKey);

                html += `
                    <div class="synonym-pair">
                        <span class="synonym-word">${escapeHtmlStr(word)}</span>
                        <span class="synonym-arrow">↔</span>
                        <span class="synonym-word">${escapeHtmlStr(syn)}</span>
                        <button class="synonym-remove-btn" data-word="${escapeHtmlStr(word)}" data-syn="${escapeHtmlStr(syn)}">✕</button>
                    </div>`;
            }
        }
        html += '</div>';
        container.innerHTML = html;

        // 삭제 버튼 이벤트
        container.querySelectorAll('.synonym-remove-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const w = (btn as HTMLElement).dataset.word || '';
                const s = (btn as HTMLElement).dataset.syn || '';
                removeSynonym(w, s);
                renderSynonymList();
            });
        });
    };

    const escapeHtmlStr = (str: string): string => {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    };

    /**
     * 프로젝트 설정 로드
     */
    const loadProjectSettings = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        try {
            // 현재 프로젝트 정보 가져오기 (서버에서 직접 조회 — 공개/비공개 무관)
            const projectInfo = await postgresApi.getProjectInfo(currentProjectId);

            if (projectInfo) {
                // 프로젝트 정보 폼 채우기
                const nameInput = document.getElementById('settings-project-name') as HTMLInputElement;
                const descInput = document.getElementById('settings-project-description') as HTMLTextAreaElement;

                if (nameInput) nameInput.value = projectInfo.name;
                if (descInput) descInput.value = projectInfo.description || '';

                // 공개/비공개 카드 설정
                const isPublic = projectInfo.is_public;
                const requirePasswordForAccess = projectInfo.require_password_for_access || false;

                // 공개/비공개 카드 selected 설정
                const visibilityCards = modalElement?.querySelectorAll('.option-card[data-radio="settings-visibility"]');
                visibilityCards?.forEach(card => {
                    const value = card.getAttribute('data-value');
                    const radio = card.querySelector('input[type="radio"]') as HTMLInputElement;
                    if (value === (isPublic ? 'public' : 'private')) {
                        card.classList.add('selected');
                        if (radio) radio.checked = true;
                    } else {
                        card.classList.remove('selected');
                    }
                });

                // 외부인 접속 보안 옵션 토글
                const settingsPublicSecurity = modalElement?.querySelector('#settings-public-security') as HTMLElement | null;
                const settingsPrivateSecurity = modalElement?.querySelector('#settings-private-security') as HTMLElement | null;
                if (settingsPublicSecurity && settingsPrivateSecurity) {
                    settingsPublicSecurity.style.display = isPublic ? 'grid' : 'none';
                    settingsPrivateSecurity.style.display = isPublic ? 'none' : 'grid';
                }

                // 외부인 접속 보안 카드 selected 설정
                let securityValue = '';
                if (isPublic) {
                    securityValue = requirePasswordForAccess ? 'password' : 'no-password';
                } else {
                    securityValue = requirePasswordForAccess ? 'link-password' : 'link-only';
                }

                const securityCards = modalElement?.querySelectorAll('.option-card[data-radio="settings-security"]');
                securityCards?.forEach(card => {
                    const value = card.getAttribute('data-value');
                    const radio = card.querySelector('input[type="radio"]') as HTMLInputElement;
                    if (value === securityValue) {
                        card.classList.add('selected');
                        if (radio) radio.checked = true;
                    } else {
                        card.classList.remove('selected');
                    }
                });

                // 매번 비밀번호 요구 체크박스
                const reqEveryCheckbox = document.getElementById('settings-require-password-every-access') as HTMLInputElement;
                if (reqEveryCheckbox) {
                    reqEveryCheckbox.checked = projectInfo.require_password_every_access || false;
                }
            }

            // 비밀번호 관리 UI 렌더링
            renderPasswordManagement();

            // E2E 암호화 설정 렌더링
            renderE2ESettings(projectInfo);

            // API 키 설정 렌더링
            renderApiKeySettings(projectInfo);

            // 이벤트 리스너 설정
            setupSettingsEventListeners();
        } catch (error) {
            console.error('프로젝트 설정 로드 실패:', error);
        }
    };

    /**
     * 비밀번호 관리 UI 렌더링
     */
    const renderPasswordManagement = (): void => {
        const container = document.getElementById('password-management');
        if (!container) return;

        container.innerHTML = `
            <div class="password-section">
                <p style="color: #666; font-size: 13px; margin-bottom: 10px;">
                    프로젝트 비밀번호를 안전하게 변경할 수 있습니다.
                </p>
                <form id="change-password-form">
                    <div class="form-group">
                        <label for="current-password">현재 비밀번호</label>
                        <input type="password" id="current-password" required>
                    </div>
                    <div class="form-group">
                        <label for="new-password">새 비밀번호</label>
                        <input type="password" id="new-password" required>
                    </div>
                    <button type="submit" class="btn btn-primary">비밀번호 변경</button>
                </form>
            </div>
        `;
    };

    /**
     * E2E 암호화 설정 UI 렌더링
     */
    const renderE2ESettings = async (projectInfo?: any): Promise<void> => {
        const container = document.getElementById('e2e-status');
        const section = document.getElementById('e2e-section');
        if (!container || !section) return;

        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        // 현재 프로젝트 정보 확인 (전달받은 projectInfo 우선, 없으면 currentProjects에서 조회)
        const project = projectInfo || currentProjects.find(p => p.id === currentProjectId);
        const isPublic = project?.is_public ?? true;
        const requirePassword = project?.require_password_for_access || false;

        // E2E 자격 조건: 비공개 또는 비밀번호 필요 설정
        const eligible = !isPublic || requirePassword;

        if (!eligible) {
            container.innerHTML = `
                <p style="color: #999; font-size: 13px;">
                    완전 암호화를 사용하려면 비공개 또는 비밀번호 필요 설정이 필요합니다.
                </p>
            `;
            return;
        }

        // 서버에서 E2E 상태 확인
        try {
            const meta = await fetchEncryptionMeta(currentProjectId);
            if (meta.e2eEnabled) {
                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 24px;">🔐</span>
                        <div>
                            <strong style="color: #2e7d32;">완전 암호화 활성</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                태스크 이름과 설명이 암호화되어 저장됩니다.
                            </p>
                        </div>
                    </div>
                    <button type="button" id="disable-e2e-btn" class="btn btn-danger" style="font-size: 13px;">
                        완전 암호화 비활성화
                    </button>
                    <p style="color: #999; font-size: 11px; margin-top: 8px;">
                        비활성화 시 모든 데이터가 평문으로 전환됩니다.
                    </p>
                `;

                document.getElementById('disable-e2e-btn')?.addEventListener('click', handleDisableE2E);
            } else {
                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 24px;">🔓</span>
                        <div>
                            <strong>완전 암호화 비활성</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                데이터가 서버에 평문으로 저장됩니다.
                            </p>
                        </div>
                    </div>
                    <button type="button" id="enable-e2e-btn" class="btn btn-primary" style="font-size: 13px;">
                        완전 암호화 활성화
                    </button>
                `;

                document.getElementById('enable-e2e-btn')?.addEventListener('click', handleEnableE2E);
            }
        } catch (error) {
            container.innerHTML = '<p style="color: #999;">암호화 상태를 확인할 수 없습니다.</p>';
        }
    };

    /**
     * E2E 암호화 활성화 처리
     */
    const handleEnableE2E = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) return;
        const password = authResult.password;

        const btn = document.getElementById('enable-e2e-btn') as HTMLButtonElement;
        if (btn) {
            btn.disabled = true;
            btn.textContent = '활성화 중...';
        }

        try {
            // 1. E2E 키 생성 + 서버 저장
            const result = await postgresApi.enableE2E(currentProjectId, password);

            // 2. 복구키 표시 (반드시 확인 후 진행)
            if (result.recoveryKey) {
                await showRecoveryKeyModal(result.recoveryKey);
            }

            // 3. 기존 태스크 벌크 암호화
            if (state.tasks.length > 0) {
                if (btn) btn.textContent = '데이터 암호화 중...';
                await saveBulk();
            }

            // 4. 태그 가중치도 암호화 형식으로 저장
            saveTagWeightsDebounced();

            alert('완전 암호화가 활성화되었습니다.');
            currentProjectE2E = true;

            // 4. 페이지 새로고침으로 깨끗한 상태 보장
            window.location.reload();
        } catch (error: any) {
            alert(`E2E 활성화 실패: ${error.message}`);
            if (btn) {
                btn.disabled = false;
                btn.textContent = '완전 암호화 활성화';
            }
        }
    };

    /**
     * E2E 암호화 비활성화 처리
     */
    const handleDisableE2E = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        if (!confirm('완전 암호화를 비활성화하시겠습니까?\n\n모든 데이터가 서버에 평문으로 저장됩니다.')) {
            return;
        }

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) return;
        const password = authResult.password;

        const btn = document.getElementById('disable-e2e-btn') as HTMLButtonElement;
        if (btn) {
            btn.disabled = true;
            btn.textContent = '비활성화 중...';
        }

        try {
            // 1. 안전장치: state.tasks에 평문 데이터가 있는지 확인
            const hasEncryptedNames = state.tasks.some(t =>
                t.name === '[encrypted]' || t.name === '[복호화 실패]'
            );

            if (hasEncryptedNames) {
                // state.tasks가 복호화되지 않은 상태 — 서버에서 재로드 + 복호화 시도
                if (isCryptoInitialized()) {
                    if (btn) btn.textContent = '데이터 복호화 중...';
                    await loadTasksOrder();
                }

                // 재확인 — 여전히 [encrypted]이면 중단 (데이터 보호)
                if (state.tasks.some(t => t.name === '[encrypted]' || t.name === '[복호화 실패]')) {
                    throw new Error('태스크 데이터를 복호화할 수 없습니다. 비밀번호를 확인하고 다시 시도하세요.');
                }
            }

            // 2. 서버에서 E2E 비활성화 (플래그만 변경, 키는 클라이언트에 유지)
            await postgresApi.disableE2E(currentProjectId);

            // 3. 클라이언트 E2E 상태 비활성으로 전환 (키는 유지)
            //    → isE2EEnabled() = false → saveBulk에서 평문 전송
            markE2EDisabled();

            // 4. 평문 데이터를 서버에 저장
            if (state.tasks.length > 0) {
                if (btn) btn.textContent = '데이터 저장 중...';
                await saveBulk();
            }

            // 4b. 태그 가중치도 평문 형식으로 저장
            saveTagWeightsDebounced();

            // 5. 정리: 키 + sessionStorage DEK 삭제
            clearKeys();
            clearDEKFromSession(currentProjectId);

            alert('완전 암호화가 비활성화되었습니다.');
            currentProjectE2E = false;

            // 6. 페이지 새로고침
            window.location.reload();
        } catch (error: any) {
            alert(`E2E 비활성화 실패: ${error.message}`);
            if (btn) {
                btn.disabled = false;
                btn.textContent = '완전 암호화 비활성화';
            }
        }
    };

    /**
     * 복구키 표시 모달
     */
    const showRecoveryKeyModal = (recoveryKey: string): Promise<void> => {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.8); display: flex; justify-content: center;
                align-items: center; z-index: 10002;
            `;

            const modal = document.createElement('div');
            modal.style.cssText = `
                background: white; border-radius: 8px; padding: 24px; width: 480px;
                max-width: 90%;
            `;

            modal.innerHTML = `
                <h3 style="margin-top: 0; color: #d32f2f;">복구키를 안전하게 보관하세요</h3>
                <p style="color: #666; font-size: 13px; margin-bottom: 16px;">
                    비밀번호를 분실한 경우 이 복구키로만 데이터를 복구할 수 있습니다.<br>
                    <strong style="color: #d32f2f;">이 키는 다시 표시되지 않습니다.</strong>
                </p>
                <div style="
                    background: #f5f5f5; border: 2px solid #e0e0e0; border-radius: 4px;
                    padding: 12px; font-family: monospace; font-size: 14px;
                    word-break: break-all; margin-bottom: 16px; user-select: all;
                " id="recovery-key-display">${recoveryKey}</div>
                <button type="button" id="copy-recovery-key" class="btn btn-primary" style="margin-bottom: 12px; width: 100%;">
                    클립보드에 복사
                </button>
                <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; cursor: pointer;">
                    <input type="checkbox" id="recovery-key-confirm">
                    <span style="font-size: 13px;">복구키를 안전하게 보관했습니다</span>
                </label>
                <button type="button" id="recovery-key-done" class="btn btn-primary" style="width: 100%;" disabled>
                    확인
                </button>
            `;

            overlay.appendChild(modal);
            document.body.appendChild(overlay);

            // 복사 버튼
            document.getElementById('copy-recovery-key')?.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(recoveryKey);
                    const btn = document.getElementById('copy-recovery-key');
                    if (btn) btn.textContent = '복사됨!';
                } catch {
                    prompt('복구키를 복사하세요:', recoveryKey);
                }
            });

            // 체크박스 → 확인 버튼 활성화
            const checkbox = document.getElementById('recovery-key-confirm') as HTMLInputElement;
            const doneBtn = document.getElementById('recovery-key-done') as HTMLButtonElement;
            checkbox?.addEventListener('change', () => {
                if (doneBtn) doneBtn.disabled = !checkbox.checked;
            });

            // 확인 버튼
            doneBtn?.addEventListener('click', () => {
                overlay.remove();
                resolve();
            });
        });
    };

    /**
     * API 키 설정 UI 렌더링
     */
    const renderApiKeySettings = async (projectInfo?: any): Promise<void> => {
        const container = document.getElementById('api-key-status');
        if (!container) return;

        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const project = projectInfo || currentProjects.find(p => p.id === currentProjectId);
        const isPremium = project?.is_premium || false;
        const e2eEnabled = project?.e2e_enabled || false;

        // State: Not Premium
        if (!isPremium) {
            container.innerHTML = `
                <p style="color: #999; font-size: 13px;">
                    API 키는 Premium 전용 기능입니다. <a href="/pricing" style="color: #FF4081; text-decoration: none;">업그레이드하기</a>
                </p>
            `;
            return;
        }

        // State: E2E enabled
        if (e2eEnabled) {
            container.innerHTML = `
                <p style="color: #999; font-size: 13px;">
                    완전 암호화(E2E)가 활성화된 프로젝트에서는 API 키를 사용할 수 없습니다.<br>
                    서버에서 데이터를 복호화할 수 없기 때문입니다.
                </p>
            `;
            return;
        }

        // Fetch API key info
        try {
            const keyInfo = await postgresApi.getApiKeyInfo(currentProjectId);

            if (!keyInfo.exists) {
                // State: No key
                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 20px;">&#128273;</span>
                        <div>
                            <strong>API 키 없음</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                API 키를 생성하면 외부에서 REST API로 데이터에 접근할 수 있습니다.
                            </p>
                        </div>
                    </div>
                    <button type="button" id="generate-api-key-btn" class="btn btn-primary" style="font-size: 13px;">
                        API 키 생성
                    </button>
                `;

                document.getElementById('generate-api-key-btn')?.addEventListener('click', handleGenerateApiKey);
            } else {
                // State: Key exists (show prefix only)
                const lastUsed = keyInfo.lastUsedAt
                    ? formatRelativeTime(keyInfo.lastUsedAt)
                    : '사용 기록 없음';

                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 20px;">&#128273;</span>
                        <div>
                            <strong style="color: #2e7d32;">API 키 활성</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                키: <code style="background: #f5f5f5; padding: 2px 6px; border-radius: 3px;">${keyInfo.prefix}••••</code>
                                &middot; 마지막 사용: ${lastUsed}
                            </p>
                        </div>
                    </div>

                    <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 12px;">
                        <select id="api-key-permission" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px;">
                            <option value="read" ${keyInfo.permission === 'read' ? 'selected' : ''}>읽기 전용 (Read)</option>
                            <option value="read_write" ${keyInfo.permission === 'read_write' ? 'selected' : ''}>읽기 + 쓰기 (Read & Write)</option>
                        </select>
                    </div>

                    <details style="margin-bottom: 12px;">
                        <summary style="cursor: pointer; font-size: 13px; color: #666;">사용 예시 보기</summary>
                        <div style="background: #1e1e1e; color: #d4d4d4; border-radius: 6px; padding: 12px; font-family: monospace; font-size: 12px; margin-top: 8px; position: relative; overflow-x: auto;">
                            <button type="button" id="copy-snippet-btn" style="position: absolute; top: 8px; right: 8px; background: #333; color: #fff; border: none; border-radius: 4px; padding: 2px 8px; font-size: 11px; cursor: pointer;">복사</button>
                            <pre style="margin: 0; white-space: pre-wrap;">curl -H "Authorization: Bearer YOUR_API_KEY" \\
  ${window.location.origin}/api/files/${currentProjectId}/items</pre>
                        </div>
                    </details>

                    <div style="display: flex; gap: 8px;">
                        <button type="button" id="regenerate-api-key-btn" class="btn" style="font-size: 13px; flex: 1; background: #f5f5f5; border: 1px solid #ddd; color: #333; border-radius: 6px; padding: 8px; cursor: pointer;">
                            키 재발급
                        </button>
                        <button type="button" id="revoke-api-key-btn" class="btn btn-danger" style="font-size: 13px;">
                            키 삭제
                        </button>
                    </div>
                `;

                // Event listeners
                document.getElementById('api-key-permission')?.addEventListener('change', handleApiKeyPermissionChange);
                document.getElementById('regenerate-api-key-btn')?.addEventListener('click', handleRegenerateApiKey);
                document.getElementById('revoke-api-key-btn')?.addEventListener('click', handleRevokeApiKey);
                document.getElementById('copy-snippet-btn')?.addEventListener('click', () => {
                    const pre = document.querySelector('#api-key-section details pre');
                    if (pre) {
                        navigator.clipboard.writeText(pre.textContent || '').then(() => {
                            const btn = document.getElementById('copy-snippet-btn');
                            if (btn) { btn.textContent = '복사됨!'; setTimeout(() => { btn.textContent = '복사'; }, 2000); }
                        });
                    }
                });
            }
        } catch (error) {
            container.innerHTML = '<p style="color: #999;">API 키 상태를 확인할 수 없습니다.</p>';
        }
    };

    /**
     * API 키 생성 후 UI (키를 1회 표시)
     */
    const showApiKeyCreated = (rawKey: string, permission: string): void => {
        const container = document.getElementById('api-key-status');
        const currentProjectId = postgresApi.getCurrentProject();
        if (!container || !currentProjectId) return;

        container.innerHTML = `
            <div style="background: #fff3e0; border: 2px solid #ff9800; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <strong style="color: #e65100;">&#9888; 이 키는 다시 표시되지 않습니다</strong>
                </div>
                <div style="
                    background: #f5f5f5; border: 1px solid #e0e0e0; border-radius: 4px;
                    padding: 12px; font-family: monospace; font-size: 13px;
                    word-break: break-all; margin-bottom: 12px; user-select: all;
                " id="api-key-display">${rawKey}</div>
                <button type="button" id="copy-api-key-btn" class="btn btn-primary" style="width: 100%; margin-bottom: 8px;">
                    클립보드에 복사
                </button>
            </div>

            <div style="margin-bottom: 16px;">
                <label style="font-size: 13px; font-weight: 600; margin-bottom: 8px; display: block;">사용 예시</label>
                <div style="background: #1e1e1e; color: #d4d4d4; border-radius: 6px; padding: 12px; font-family: monospace; font-size: 12px; overflow-x: auto; position: relative;">
                    <button type="button" id="copy-created-snippet-btn" style="position: absolute; top: 8px; right: 8px; background: #333; color: #fff; border: none; border-radius: 4px; padding: 2px 8px; font-size: 11px; cursor: pointer;">복사</button>
                    <pre style="margin: 0; white-space: pre-wrap;">curl -H "Authorization: Bearer ${rawKey}" \\
  ${window.location.origin}/api/files/${currentProjectId}/items</pre>
                </div>
            </div>

            <div style="display: flex; gap: 8px; align-items: center;">
                <select id="api-key-permission" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px;">
                    <option value="read" ${permission === 'read' ? 'selected' : ''}>읽기 전용 (Read)</option>
                    <option value="read_write" ${permission === 'read_write' ? 'selected' : ''}>읽기 + 쓰기 (Read & Write)</option>
                </select>
                <button type="button" id="revoke-api-key-btn" class="btn btn-danger" style="font-size: 13px;">
                    키 삭제
                </button>
            </div>
        `;

        // Copy key button
        document.getElementById('copy-api-key-btn')?.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(rawKey);
                const btn = document.getElementById('copy-api-key-btn');
                if (btn) { btn.textContent = '복사됨!'; setTimeout(() => { btn.textContent = '클립보드에 복사'; }, 2000); }
            } catch {
                prompt('API 키를 복사하세요:', rawKey);
            }
        });

        // Copy snippet button
        document.getElementById('copy-created-snippet-btn')?.addEventListener('click', () => {
            const snippet = `curl -H "Authorization: Bearer ${rawKey}" \\\n  ${window.location.origin}/api/files/${currentProjectId}/items`;
            navigator.clipboard.writeText(snippet).then(() => {
                const btn = document.getElementById('copy-created-snippet-btn');
                if (btn) { btn.textContent = '복사됨!'; setTimeout(() => { btn.textContent = '복사'; }, 2000); }
            });
        });

        document.getElementById('api-key-permission')?.addEventListener('change', handleApiKeyPermissionChange);
        document.getElementById('revoke-api-key-btn')?.addEventListener('click', handleRevokeApiKey);
    };

    const handleGenerateApiKey = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) return;

        const btn = document.getElementById('generate-api-key-btn') as HTMLButtonElement;
        if (btn) { btn.disabled = true; btn.textContent = '생성 중...'; }

        try {
            const result = await postgresApi.generateApiKey(currentProjectId, authResult.password);
            showApiKeyCreated(result.key, result.permission);
        } catch (error: any) {
            alert(`API 키 생성 실패: ${error.message}`);
            if (btn) { btn.disabled = false; btn.textContent = 'API 키 생성'; }
        }
    };

    const handleRevokeApiKey = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        if (!confirm('API 키를 삭제하시겠습니까? 이 키를 사용하는 모든 연동이 즉시 중단됩니다.')) return;

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) return;

        try {
            await postgresApi.revokeApiKey(currentProjectId, authResult.password);
            renderApiKeySettings();
        } catch (error: any) {
            alert(`API 키 삭제 실패: ${error.message}`);
        }
    };

    const handleRegenerateApiKey = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        if (!confirm('키를 재발급하면 기존 키는 즉시 무효화됩니다. 계속하시겠습니까?')) return;

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) return;

        try {
            const result = await postgresApi.regenerateApiKey(currentProjectId, authResult.password);
            showApiKeyCreated(result.key, result.permission);
        } catch (error: any) {
            alert(`API 키 재발급 실패: ${error.message}`);
        }
    };

    const handleApiKeyPermissionChange = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const select = document.getElementById('api-key-permission') as HTMLSelectElement;
        if (!select) return;
        const newPermission = select.value;

        const authResult = await showPasswordModal(currentProjectId);
        if (!authResult) {
            // Revert selection
            select.value = newPermission === 'read' ? 'read_write' : 'read';
            return;
        }

        try {
            await postgresApi.updateApiKeyPermission(currentProjectId, newPermission, authResult.password);
        } catch (error: any) {
            alert(`권한 변경 실패: ${error.message}`);
            select.value = newPermission === 'read' ? 'read_write' : 'read';
        }
    };

    const formatRelativeTime = (dateStr: string): string => {
        const date = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMin = Math.floor(diffMs / 60000);
        const diffHour = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHour / 24);

        if (diffMin < 1) return '방금 전';
        if (diffMin < 60) return `${diffMin}분 전`;
        if (diffHour < 24) return `${diffHour}시간 전`;
        if (diffDay < 30) return `${diffDay}일 전`;
        return date.toLocaleDateString('ko-KR');
    };

    /**
     * 설정 탭 이벤트 리스너 설정
     */
    const setupSettingsEventListeners = (): void => {
        if (!modalElement) return;

        // 옵션 카드 이벤트 (공통 유틸리티 사용)
        setupOptionCardListeners(modalElement, 'settings-visibility', 'settings-security', 'settings-public-security', 'settings-private-security');

        // 프로젝트 정보 업데이트 폼
        const updateInfoForm = modalElement.querySelector('#update-project-info-form');
        if (updateInfoForm) {
            updateInfoForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await updateProjectInfo();
            });
        }

        // 비밀번호 변경 폼
        const changePasswordForm = modalElement.querySelector('#change-password-form');
        if (changePasswordForm) {
            changePasswordForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await changePassword();
            });
        }

        // 프로젝트 삭제 버튼
        const deleteBtn = modalElement.querySelector('#delete-project-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', async () => {
                await deleteProject();
            });
        }
    };

    /**
     * 프로젝트 정보 업데이트
     */
    const updateProjectInfo = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const nameInput = document.getElementById('settings-project-name') as HTMLInputElement;
        const descInput = document.getElementById('settings-project-description') as HTMLTextAreaElement;
        const passwordInput = document.getElementById('settings-password') as HTMLInputElement;
        const visibilityRadio = document.querySelector('input[name="settings-visibility"]:checked') as HTMLInputElement;
        const securityRadio = document.querySelector('input[name="settings-security"]:checked') as HTMLInputElement;

        if (!nameInput.value.trim()) {
            alert('프로젝트 이름을 입력해주세요.');
            return;
        }

        if (!passwordInput.value) {
            alert('비밀번호를 입력해주세요.');
            return;
        }

        // 선택된 값 확인
        const isPublic = visibilityRadio?.value === 'public';
        const securityLevel = securityRadio?.value || 'no-password';
        const requirePasswordForAccess = securityLevel === 'password' || securityLevel === 'link-password';
        const reqEveryCheckbox = document.getElementById('settings-require-password-every-access') as HTMLInputElement;
        const requirePasswordEveryAccess = reqEveryCheckbox?.checked || false;

        try {
            await postgresApi.updateProject(
                currentProjectId,
                nameInput.value.trim(),
                descInput.value.trim() || undefined,
                isPublic,
                requirePasswordForAccess,
                passwordInput.value,
                requirePasswordEveryAccess
            );

            alert('프로젝트 정보가 업데이트되었습니다.');

            // 비밀번호 필드 초기화
            passwordInput.value = '';

            // 프로젝트 목록 갱신
            currentProjects = await postgresApi.getProjects();
            updateProjectDisplay();
        } catch (error: any) {
            alert(`정보 업데이트 실패: ${error.message}`);
        }
    };

    /**
     * 비밀번호 변경
     */
    const changePassword = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        const currentPasswordInput = document.getElementById('current-password') as HTMLInputElement;
        const newPasswordInput = document.getElementById('new-password') as HTMLInputElement;

        if (!currentPasswordInput.value || !newPasswordInput.value) {
            alert('모든 필드를 입력해주세요.');
            return;
        }

        try {
            await postgresApi.updateProjectPassword(
                currentProjectId,
                currentPasswordInput.value,
                newPasswordInput.value
            );

            alert('비밀번호가 변경되었습니다.');

            // 폼 초기화
            currentPasswordInput.value = '';
            newPasswordInput.value = '';
        } catch (error: any) {
            alert(`비밀번호 변경 실패: ${error.message}`);
        }
    };

    /**
     * 프로젝트 삭제
     */
    const deleteProject = async (): Promise<void> => {
        const currentProjectId = postgresApi.getCurrentProject();
        if (!currentProjectId) return;

        // 프로젝트 이름 확인을 위한 첫 번째 확인
        const project = currentProjects.find(p => p.id === currentProjectId);
        const projectName = project?.name || '현재 프로젝트';

        const confirmation = prompt(
            `정말로 이 프로젝트를 삭제하시겠습니까?\n\n` +
            `이 작업은 되돌릴 수 없습니다.\n` +
            `계속하려면 프로젝트 이름 "${projectName}"을 입력하세요.`
        );

        if (confirmation !== projectName) {
            if (confirmation !== null) {
                alert('프로젝트 이름이 일치하지 않습니다.');
            }
            return;
        }

        // 비밀번호 입력 요청
        const password = await showPasswordModalGlobal(
            '프로젝트 삭제',
            '프로젝트를 삭제하려면 비밀번호를 입력하세요:'
        );

        if (!password) {
            return;
        }

        try {
            await postgresApi.deleteProject(currentProjectId, password);

            alert('프로젝트가 삭제되었습니다.');

            // 현재 프로젝트 ID 제거
            postgresApi.setCurrentProject(null);

            // 모달 닫기
            if (modalElement) {
                modalElement.remove();
                modalElement = null;
            }

            // 페이지 새로고침
            window.location.href = window.location.origin;
        } catch (error: any) {
            alert(`프로젝트 삭제 실패: ${error.message}`);
        }
    };

    /**
     * 프로젝트 목록 로드
     */
    const loadProjectList = async (): Promise<void> => {
        const listContainer = document.getElementById('project-list');
        if (!listContainer) return;

        try {
            // 1. 내 프로젝트 (세션 기반)
            const myProjects = await postgresApi.getMyProjects();
            currentProjects = myProjects;

            // 2. localStorage 최근 프로젝트 (세션 만료 대비 폴백)
            let recentProjects: any[] = JSON.parse(localStorage.getItem('recentProjectsWithNames') || '[]');

            // 하위 호환성: 기존 형식이 있으면 변환
            if (recentProjects.length === 0) {
                const oldRecentIds = JSON.parse(localStorage.getItem('recentProjects') || '[]');
                if (oldRecentIds.length > 0) {
                    recentProjects = oldRecentIds.map((id: string) => ({
                        id,
                        name: null,
                        lastAccessed: null
                    }));
                }
            }

            // 세션에 없는 최근 프로젝트만 추출
            const myIds = new Set(myProjects.map((p: any) => p.id));
            const extraRecent = recentProjects.filter((p: any) => !myIds.has(p.id));

            if (myProjects.length === 0 && extraRecent.length === 0) {
                listContainer.innerHTML = '<p style="text-align:center; color:#888; padding:24px 0;">아직 프로젝트가 없습니다. 새 프로젝트를 만들어보세요.</p>';
                return;
            }

            let html = '<div class="project-list">';

            // 내 프로젝트
            if (myProjects.length > 0) {
                html += '<h4>내 프로젝트</h4>';
                myProjects.forEach((project: any) => {
                    html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${project.name}</strong>
                                ${project.description ? `<small>${project.description}</small>` : ''}
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">선택</button>
                        </div>
                    `;
                });
            }

            // localStorage에만 있는 프로젝트 (세션 만료된 것)
            if (extraRecent.length > 0) {
                html += '<h4>최근 접속</h4>';
                extraRecent.forEach((project: any) => {
                    const projectName = project.name || '이름 없음';
                    html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${projectName}</strong>
                                <small style="color: #999;">세션 만료됨</small>
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">선택</button>
                        </div>
                    `;
                });
            }

            // 공개 프로젝트 링크
            html += `<div style="text-align:center; margin-top:16px; padding-top:16px; border-top:1px solid var(--border-color, #eee);">
                <a href="/projects" style="color:#4285f4; font-size:13px; text-decoration:none;">공개 프로젝트 둘러보기 →</a>
            </div>`;

            html += '</div>';
            listContainer.innerHTML = html;

            // 프로젝트 선택 버튼 이벤트
            listContainer.querySelectorAll('.select-project-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const projectItem = (e.target as HTMLElement).closest('.project-item');
                    if (projectItem) {
                        const projectId = projectItem.getAttribute('data-project-id');
                        if (projectId) {
                            await selectProject(projectId);
                        }
                    }
                });
            });

        } catch (error) {
            console.error('프로젝트 목록 로드 실패:', error);
            listContainer.innerHTML = '<p>프로젝트 목록을 불러오는데 실패했습니다.</p>';
        }
    };

    /**
     * E2E 프로젝트 crypto 초기화 확인
     * E2E 활성화된 프로젝트에서 crypto가 초기화되지 않았으면 비밀번호를 요구
     * @returns true: 진행 가능, false: 취소됨
     */
    const ensureCryptoInitialized = async (projectId: string): Promise<boolean> => {
        try {
            const meta = await fetchEncryptionMeta(projectId);
            currentProjectE2E = meta.e2eEnabled;
            if (meta.e2eEnabled && !isCryptoInitialized()) {
                // 1. sessionStorage에서 DEK 복원 시도
                const restored = await restoreDEKFromSession(projectId, meta);
                if (restored) return true;

                // 2. 복원 실패 시 비밀번호 입력 요구 (모달 내부에서 인증+crypto 초기화 처리)
                const authResult = await showPasswordModal(projectId);
                if (authResult) {
                    persistDEKToSession(projectId);
                    return true;
                } else {
                    return false;
                }
            }
            return true;
        } catch (e) {
            console.warn('[ProjectManager] E2E meta 확인 실패:', e);
            return true; // 메타 확인 실패 시 비E2E로 진행
        }
    };

    /**
     * 프로젝트 선택
     */
    const selectProject = async (projectId: string, skipUrlUpdate: boolean = false): Promise<void> => {
        // 이전 프로젝트가 퀵스타트이면 SPA 전환 시 자동 삭제 (태스크 유무 무관)
        const previousProjectId = postgresApi.getCurrentProject();
        if (previousProjectId && previousProjectId !== projectId) {
            await discardQuickstartProject(previousProjectId);
        }

        // 이전 프로젝트의 E2E 키 정리 (프로젝트 전환 시 키 충돌 방지)
        clearKeys();
        // 멤버 상태 초기화 (이전 세션의 멤버 정보가 잔존하지 않도록)
        state.currentMember = null;
        state.projectMembers = [];
        // 태그 그룹핑 초기화 (이전 프로젝트의 태그가 새 프로젝트에 없을 수 있음)
        if (state.isTagGroupingActive) {
            clearTagGrouping();
        }

        // 멤버 토큰 확인 (?m= 파라미터)
        let memberAuthResult: any = null;
        let memberRawToken: string | null = null;
        const urlParams = new URLSearchParams(window.location.search);
        const memberToken = urlParams.get('m');
        if (memberToken && memberToken.startsWith('mbr_')) {
            try {
                const memberResult = await postgresApi.authMember(projectId, memberToken);
                if (memberResult.success && memberResult.member) {
                    state.currentMember = memberResult.member;
                    memberAuthResult = memberResult;
                    memberRawToken = memberToken;
                    // URL에서 토큰 제거 (보안)
                    const cleanUrl = window.location.pathname;
                    window.history.replaceState({}, '', cleanUrl);
                    // 뷰어는 편집 잠금
                    if (memberResult.member.role === 'viewer') {
                        state.isEditLocked = true;
                    }
                    // 멤버는 잠금 버튼 숨김 (역할 기반 권한 사용)
                    if (memberResult.member.role !== 'owner') {
                        const lockBtn = document.getElementById('editLockButton');
                        if (lockBtn) lockBtn.style.display = 'none';
                    }
                }
            } catch (err) {
                console.warn('[Member] 멤버 토큰 인증 실패:', err);
                state.currentMember = null;
            }
        }

        try {
            // authMember 성공 시 authenticateProject 건너뜀 (세션 쿠키 타이밍 문제 방지)
            const result = memberAuthResult || await postgresApi.authenticateProject(projectId);

            // memberAuthResult 사용 시 authenticateProject가 하는 내부 작업 수동 처리
            if (memberAuthResult) {
                postgresApi.setCurrentProject(projectId);
                if (memberAuthResult.token) {
                    localStorage.setItem(`project_token_${projectId}`, memberAuthResult.token);
                }
            }

            if (result.success) {
                // 멤버 정보가 응답에 포함되어 있으면 state에 저장
                if (memberAuthResult && result.member && !state.currentMember) {
                    state.currentMember = result.member;
                    if (result.member.role === 'viewer') {
                        state.isEditLocked = true;
                    }
                    if (result.member.role !== 'owner') {
                        const lockBtn = document.getElementById('editLockButton');
                        if (lockBtn) lockBtn.style.display = 'none';
                    }
                }

                // 프로젝트 정보를 currentProjects에 추가 또는 업데이트
                const projectName = result.project?.name || currentProjects.find(p => p.id === projectId)?.name || '이름 없음';
                const existingIdx = currentProjects.findIndex(p => p.id === projectId);
                if (existingIdx >= 0 && result.project) {
                    Object.assign(currentProjects[existingIdx], {
                        name: projectName,
                        is_premium: result.project.is_premium || false,
                        require_password_for_access: result.project.require_password_for_access || false,
                        e2e_enabled: result.project.e2e_enabled || false,
                    });
                } else if (result.project) {
                    currentProjects.push({
                        id: projectId,
                        name: projectName,
                        description: result.project?.description || '',
                        is_public: result.project?.is_public || false,
                        is_premium: result.project?.is_premium || false,
                        require_password_for_access: result.project?.require_password_for_access || false,
                        e2e_enabled: result.project?.e2e_enabled || false,
                        created_at: result.project?.created_at || new Date().toISOString()
                    });
                }

                // 최근 사용한 프로젝트 목록 업데이트 (이름 포함)
                let recentProjects = JSON.parse(localStorage.getItem('recentProjectsWithNames') || '[]');
                const projectInfo = {
                    id: projectId,
                    name: projectName,
                    lastAccessed: new Date().toISOString()
                };
                recentProjects = [projectInfo, ...recentProjects.filter((p: any) => p.id !== projectId)].slice(0, 5);
                localStorage.setItem('recentProjectsWithNames', JSON.stringify(recentProjects));

                // 구버전 호환성을 위한 기존 형식도 유지
                let oldRecentProjects = JSON.parse(localStorage.getItem('recentProjects') || '[]');
                oldRecentProjects = [projectId, ...oldRecentProjects.filter((id: string) => id !== projectId)].slice(0, 5);
                localStorage.setItem('recentProjects', JSON.stringify(oldRecentProjects));

                // 모달 닫기
                if (modalElement) {
                    modalElement.remove();
                    modalElement = null;
                }

                // 프로젝트 표시 업데이트
                updateProjectDisplay();

                // URL 업데이트 (페이지 새로고침 없이)
                if (!skipUrlUpdate) {
                    const newUrl = `${window.location.origin}/project/${projectId}`;
                    window.history.pushState({ projectId }, '', newUrl);
                }

                // 멤버 토큰으로 E2E 초기화 (memberEncryptionMeta가 있으면)
                if (memberRawToken && memberAuthResult?.memberEncryptionMeta && !isCryptoInitialized()) {
                    try {
                        let meta: any;
                        try {
                            meta = await fetchEncryptionMeta(projectId);
                        } catch {
                            // 멤버가 encryption-meta API에 접근 못할 수 있음 — 기본 meta 사용
                            meta = { e2eEnabled: true, encryptedDek: null, dekIv: null, kekSalt: null, kekIterations: 100_000, encryptionVersion: 1, hasRecoveryKey: false };
                        }
                        if (meta.e2eEnabled) {
                            await initializeEncryptionFromMember(memberRawToken, memberAuthResult.memberEncryptionMeta, meta);
                            persistDEKToSession(projectId);
                            currentProjectE2E = true;
                        }
                    } catch (e) {
                        console.error('[Member] 멤버 DEK 초기화 실패:', e);
                    }
                }

                // E2E crypto 초기화 확인
                if (memberAuthResult) {
                    // 멤버 접속: 비밀번호 모달 대신 멤버 DEK로만 처리
                    if (result.project?.e2e_enabled && !isCryptoInitialized()) {
                        currentProjectE2E = true;
                        alert('이 프로젝트는 E2E 암호화가 적용되어 있으나, 멤버 암호화 키가 설정되지 않았습니다.\n관리자에게 멤버 링크를 재발급 받으세요.');
                    }
                } else {
                    // 일반 접속 (owner/비밀번호) → 기존 로직
                    if (!await ensureCryptoInitialized(projectId)) {
                        return; // 사용자가 비밀번호 입력 취소
                    }
                }

                // 데이터 다시 로드
                await loadTasksOrder();

                // 모든 프로젝트 기본 잠금, 이전에 잠금 해제한 경우만 복원
                lockEditing(false);
                await tryRestoreUnlockState();

                renderGantt();
                if (state.isTagSidebarOpen) renderTagSidebar();
            }
        } catch (error: any) {
            // 비밀번호가 필요한 경우
            if (error.message.includes('비밀번호')) {
                // 커스텀 비밀번호 모달 표시 (모달 내부에서 인증+재시도 처리)
                const authResult = await showPasswordModal(projectId);
                if (authResult) {
                    const { result } = authResult;
                    if (result.success) {
                        // 프로젝트 정보를 currentProjects에 추가 또는 업데이트
                        const projectName = result.project?.name || currentProjects.find(p => p.id === projectId)?.name || '이름 없음';
                        const existingIdx2 = currentProjects.findIndex(p => p.id === projectId);
                        if (existingIdx2 >= 0 && result.project) {
                            Object.assign(currentProjects[existingIdx2], {
                                name: projectName,
                                is_premium: result.project.is_premium || false,
                                require_password_for_access: result.project.require_password_for_access || false,
                                e2e_enabled: result.project.e2e_enabled || false,
                            });
                        } else if (result.project) {
                            currentProjects.push({
                                id: projectId,
                                name: projectName,
                                description: result.project?.description || '',
                                is_public: result.project?.is_public || false,
                                is_premium: result.project?.is_premium || false,
                                require_password_for_access: result.project?.require_password_for_access || false,
                                e2e_enabled: result.project?.e2e_enabled || false,
                                created_at: result.project?.created_at || new Date().toISOString()
                            });
                        }

                        // 최근 사용한 프로젝트 목록 업데이트 (이름 포함)
                        let recentProjects = JSON.parse(localStorage.getItem('recentProjectsWithNames') || '[]');
                        const projectInfo = {
                            id: projectId,
                            name: projectName,
                            lastAccessed: new Date().toISOString()
                        };
                        recentProjects = [projectInfo, ...recentProjects.filter((p: any) => p.id !== projectId)].slice(0, 5);
                        localStorage.setItem('recentProjectsWithNames', JSON.stringify(recentProjects));

                        // 모달 닫기
                        if (modalElement) {
                            modalElement.remove();
                            modalElement = null;
                        }

                        // 프로젝트 표시 업데이트
                        updateProjectDisplay();

                        // URL 업데이트 (페이지 새로고침 없이)
                        if (!skipUrlUpdate) {
                            const newUrl = `${window.location.origin}/project/${projectId}`;
                            window.history.pushState({ projectId }, '', newUrl);
                        }

                        // E2E 상태 업데이트 (비밀번호로 인증 시 crypto는 이미 초기화됨)
                        currentProjectE2E = isE2EEnabled();

                        // 데이터 다시 로드
                        await loadTasksOrder();
                        unlockEditing();  // 비밀번호로 인증했으므로 바로 잠금 해제
                        renderGantt();
                        if (state.isTagSidebarOpen) renderTagSidebar();
                    }
                }
            } else {
                alert(`프로젝트 선택 실패: ${error.message}`);
            }
        }
    };

    /**
     * 프로젝트 생성
     */
    const createProject = async (): Promise<void> => {
        const nameInput = document.getElementById('project-name') as HTMLInputElement;
        const descInput = document.getElementById('project-description') as HTMLTextAreaElement;
        const passwordInput = document.getElementById('project-password') as HTMLInputElement;
        const visibilityRadio = document.querySelector('input[name="project-visibility"]:checked') as HTMLInputElement;
        const securityRadio = document.querySelector('input[name="security-level"]:checked') as HTMLInputElement;

        if (!nameInput.value.trim()) {
            alert('프로젝트 이름을 입력해주세요.');
            return;
        }

        if (!passwordInput.value || !passwordInput.value.trim()) {
            alert('프로젝트 비밀번호를 입력해주세요.');
            return;
        }

        // 현재 선택값 확인
        const isPublic = visibilityRadio?.value === 'public';
        const securityLevel = securityRadio?.value || 'no-password';

        // require_password_for_access 계산
        const requirePasswordForAccess = securityLevel === 'password' || securityLevel === 'link-password';

        // is_premium 자동 계산: 비공개이거나 외부인 비밀번호 필요하면 Premium
        const isPremium = !isPublic || requirePasswordForAccess;

        try {
            const result = await postgresApi.createProject(
                nameInput.value.trim(),
                descInput.value.trim() || undefined,
                passwordInput.value.trim(),
                isPublic,
                isPremium,
                requirePasswordForAccess
            );

            if (result.success) {
                // 접속 URL 복사 옵션 제공
                const accessUrl = result.accessUrl || `${window.location.origin}/project/${result.project.id}`;
                const copyUrl = confirm(
                    `프로젝트가 생성되었습니다!\n\n` +
                    `접속 URL: ${accessUrl}\n\n` +
                    `URL을 클립보드에 복사하시겠습니까?`
                );

                if (copyUrl) {
                    try {
                        await navigator.clipboard.writeText(accessUrl);
                        alert('URL이 클립보드에 복사되었습니다.');
                    } catch (clipError) {
                        // 클립보드 복사 실패 시 수동 복사 안내
                        prompt('아래 URL을 복사하세요:', accessUrl);
                    }
                }

                // 모달 닫기
                if (modalElement) {
                    modalElement.remove();
                    modalElement = null;
                }

                // 프로젝트 표시 업데이트
                updateProjectDisplay();

                // 새 프로젝트로 이동
                window.location.href = accessUrl;
            }
        } catch (error: any) {
            alert(`프로젝트 생성 실패: ${error.message}`);
        }
    };

    /**
     * 비밀번호 입력 모달 표시
     */
    const showPasswordModal = async (projectId: string): Promise<{ result: any; password: string } | null> => {
        return new Promise((resolve) => {
            // 기존 모달이 있으면 제거
            if (passwordModalElement) {
                passwordModalElement.remove();
            }

            // 모달 생성
            passwordModalElement = document.createElement('div');
            passwordModalElement.className = 'modal password-prompt-modal';
            passwordModalElement.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10001;
            `;

            const modalContent = document.createElement('div');
            modalContent.style.cssText = `
                background: white;
                border-radius: 8px;
                padding: 20px;
                width: 400px;
                max-width: 90%;
            `;

            // 프로젝트 이름 찾기
            const project = currentProjects.find(p => p.id === projectId);
            const projectName = project?.name || projectId;

            modalContent.innerHTML = `
                <h3 style="margin-top: 0;">프로젝트 비밀번호 입력</h3>
                <p style="color: #666; margin-bottom: 20px;">
                    프로젝트 "<strong>${projectName}</strong>"에 접근하려면 비밀번호가 필요합니다.
                </p>
                <div style="position: relative; margin-bottom: 8px;">
                    <input type="password" id="password-input" placeholder="비밀번호 입력"
                        style="width: 100%; padding: 10px 40px 10px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; box-sizing: border-box;"
                        autofocus>
                    <button type="button" id="toggle-password-visibility" style="
                        position: absolute;
                        right: 10px;
                        top: 50%;
                        transform: translateY(-50%);
                        background: none;
                        border: none;
                        cursor: pointer;
                        padding: 5px;
                        color: #666;
                    " title="비밀번호 표시/숨기기">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="pwd-eye-icon">
                            <!-- 눈 감긴 아이콘 (기본) -->
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
                <div id="password-error" style="color: #d32f2f; margin-bottom: 12px; font-size: 13px; min-height: 20px;"></div>
                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button id="password-cancel-btn" style="
                        padding: 8px 16px;
                        border: 1px solid #ddd;
                        background: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">취소</button>
                    <button id="password-confirm-btn" style="
                        padding: 8px 16px;
                        border: none;
                        background: #4285f4;
                        color: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">확인</button>
                </div>
            `;

            passwordModalElement.appendChild(modalContent);
            document.body.appendChild(passwordModalElement);

            // 이벤트 리스너
            const passwordInput = document.getElementById('password-input') as HTMLInputElement;
            const toggleBtn = document.getElementById('toggle-password-visibility');
            const eyeIcon = document.getElementById('pwd-eye-icon');
            const cancelBtn = document.getElementById('password-cancel-btn');
            const confirmBtn = document.getElementById('password-confirm-btn') as HTMLButtonElement;
            const errorDiv = document.getElementById('password-error') as HTMLDivElement;

            let lockoutTimer: ReturnType<typeof setInterval> | null = null;

            // 잠금 카운트다운
            const startLockoutCountdown = (seconds: number) => {
                if (lockoutTimer) clearInterval(lockoutTimer);
                let remaining = seconds;
                passwordInput.disabled = true;
                confirmBtn.disabled = true;
                errorDiv.textContent = `너무 많은 시도가 있었습니다. (${remaining}초 후 재시도 가능)`;

                lockoutTimer = setInterval(() => {
                    remaining--;
                    if (remaining <= 0) {
                        clearInterval(lockoutTimer!);
                        lockoutTimer = null;
                        errorDiv.textContent = '';
                        passwordInput.disabled = false;
                        confirmBtn.disabled = false;
                        passwordInput.value = '';
                        passwordInput.focus();
                    } else {
                        errorDiv.textContent = `너무 많은 시도가 있었습니다. (${remaining}초 후 재시도 가능)`;
                    }
                }, 1000);
            };

            // 인증 시도
            const attemptAuth = async () => {
                const password = passwordInput.value.trim();
                if (!password) return;

                confirmBtn.disabled = true;
                confirmBtn.textContent = '확인 중...';
                errorDiv.textContent = '';

                try {
                    const result = await postgresApi.authenticateProject(projectId, password);
                    // 성공 → 모달 닫기
                    if (lockoutTimer) clearInterval(lockoutTimer);
                    if (passwordModalElement) {
                        passwordModalElement.remove();
                        passwordModalElement = null;
                    }
                    resolve({ result, password });
                } catch (err: any) {
                    confirmBtn.textContent = '확인';

                    if (err.lockedUntilSeconds) {
                        startLockoutCountdown(err.lockedUntilSeconds);
                    } else if (err.attemptsRemaining !== undefined) {
                        confirmBtn.disabled = false;
                        errorDiv.textContent = `비밀번호가 올바르지 않습니다. (남은 시도: ${err.attemptsRemaining}회)`;
                        passwordInput.value = '';
                        passwordInput.focus();
                    } else {
                        confirmBtn.disabled = false;
                        errorDiv.textContent = err.message || '인증에 실패했습니다.';
                    }
                }
            };

            // 비밀번호 표시/숨기기 토글
            toggleBtn?.addEventListener('click', () => {
                const isPassword = passwordInput.type === 'password';
                passwordInput.type = isPassword ? 'text' : 'password';

                if (eyeIcon) {
                    if (isPassword) {
                        // 눈 뜬 아이콘
                        eyeIcon.innerHTML = `
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        `;
                    } else {
                        // 눈 감긴 아이콘
                        eyeIcon.innerHTML = `
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        `;
                    }
                }
            });

            // 취소 버튼
            cancelBtn?.addEventListener('click', () => {
                if (lockoutTimer) clearInterval(lockoutTimer);
                if (passwordModalElement) {
                    passwordModalElement.remove();
                    passwordModalElement = null;
                }
                resolve(null);
            });

            // 확인 버튼
            confirmBtn?.addEventListener('click', () => attemptAuth());

            // 엔터 키로 확인
            passwordInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') attemptAuth();
            });

            // 포커스
            passwordInput.focus();
        });
    };

    /**
     * 스타일 추가
     */
    const addStyles = (): void => {
        if (document.getElementById('project-manager-styles')) return;

        const style = document.createElement('style');
        style.id = 'project-manager-styles';
        style.textContent = `
            .project-modal .form-group {
                margin-bottom: 15px;
            }

            .project-modal .form-group label {
                display: block;
                margin-bottom: 5px;
                font-weight: bold;
            }

            .project-modal .form-group input[type="text"],
            .project-modal .form-group input[type="password"],
            .project-modal .form-group textarea {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
            }

            .project-modal .form-group input[type="checkbox"] {
                margin-right: 8px;
            }

            .project-list .project-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px;
                margin-bottom: 10px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
                transition: background 0.2s;
            }

            .project-list .project-item:hover {
                background: #f5f5f5;
            }

            .project-list .project-info {
                flex: 1;
            }

            .project-list .project-info strong {
                display: block;
                margin-bottom: 4px;
            }

            .project-list .project-info small {
                display: block;
                color: #666;
            }

            .project-list h4 {
                margin: 20px 0 10px 0;
                color: #333;
            }

            .btn {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                transition: background 0.2s;
            }

            .btn-primary {
                background: #4285f4;
                color: white;
            }

            .btn-primary:hover {
                background: #357ae8;
            }

            .btn-secondary {
                background: #f0f0f0;
                color: #333;
            }

            .btn-secondary:hover {
                background: #e0e0e0;
            }

            .btn-sm {
                padding: 6px 12px;
                font-size: 12px;
            }

            /* 설정 탭 네비게이션 */
            .settings-tabs {
                display: flex;
                gap: 0;
                border-bottom: 2px solid #e0e0e0;
                margin: 16px 0 0 0;
            }

            .settings-tab {
                padding: 10px 20px;
                border: none;
                background: none;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
                color: #888;
                position: relative;
                transition: color 0.2s;
            }

            .settings-tab:hover {
                color: #333;
            }

            .settings-tab.active {
                color: #4285f4;
            }

            .settings-tab.active::after {
                content: '';
                position: absolute;
                bottom: -2px;
                left: 0;
                right: 0;
                height: 2px;
                background: #4285f4;
                border-radius: 2px 2px 0 0;
            }

            /* 탭 콘텐츠 */
            .settings-tab-content {
                display: none;
                padding-top: 20px;
            }

            .settings-tab-content.active {
                display: block;
            }

            .settings-section {
                margin-bottom: 30px;
                padding: 20px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
            }

            .settings-section h4 {
                margin-top: 0;
                margin-bottom: 15px;
                color: #333;
            }

            .settings-section.danger-zone {
                border-color: #ff4444;
                background: #fff5f5;
            }

            .btn-danger {
                background: #ff4444;
                color: white;
            }

            .btn-danger:hover {
                background: #cc0000;
            }

            .password-section {
                margin-bottom: 15px;
                padding: 15px;
                background: #f9f9f9;
                border-radius: 4px;
            }

            .password-section h5 {
                margin-top: 0;
                margin-bottom: 10px;
                font-size: 14px;
            }

            /* 카드 그리드 레이아웃 */
            .option-cards-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 16px;
                margin-bottom: 10px;
            }

            /* 옵션 카드 스타일 */
            .option-card {
                position: relative;
                padding: 24px 20px;
                border: 2px solid #e0e0e0;
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                background: #ffffff;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                text-align: center;
            }

            /* 카드 호버 효과 */
            .option-card:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
                border-color: #b0b0b0;
            }

            /* 선택된 카드 */
            .option-card.selected {
                border: 2px solid transparent;
                background: linear-gradient(white, white) padding-box,
                            linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);
            }

            /* 선택된 카드 호버 */
            .option-card.selected:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 20px rgba(102, 126, 234, 0.35);
            }

            /* 카드 아이콘 */
            .card-icon {
                font-size: 36px;
                margin-bottom: 12px;
                line-height: 1;
            }

            /* 카드 제목 */
            .card-title {
                font-size: 15px;
                font-weight: 600;
                color: #333;
                margin-bottom: 8px;
                line-height: 1.4;
            }

            /* 카드 설명 */
            .card-description {
                font-size: 13px;
                color: #666;
                line-height: 1.5;
            }

            /* Premium 뱃지 (인라인) */
            .premium-badge-inline {
                display: inline-block;
                margin-left: 6px;
                padding: 2px 8px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                font-size: 10px;
                font-weight: 600;
                border-radius: 10px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                vertical-align: middle;
            }

            /* 반응형: 모바일에서는 1열로 */
            @media (max-width: 600px) {
                .option-cards-grid {
                    grid-template-columns: 1fr;
                }
                .settings-tab {
                    padding: 10px 12px;
                    font-size: 13px;
                }
            }

            /* 프로젝트 드롭다운 메뉴 */
            .project-menu {
                position: fixed;
                background: white;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
                border: 1px solid #e0e0e0;
                z-index: 10000;
                min-width: 200px;
                padding: 6px 0;
                animation: projectMenuFadeIn 0.15s ease-out;
            }
            @keyframes projectMenuFadeIn {
                from { opacity: 0; transform: translateY(-4px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .project-menu-item {
                display: flex;
                align-items: center;
                gap: 8px;
                width: 100%;
                padding: 10px 16px;
                border: none;
                background: none;
                cursor: pointer;
                font-size: 14px;
                text-align: left;
                color: #333;
                transition: background 0.15s;
            }
            .project-menu-item:hover:not(.disabled) {
                background: #f5f5f5;
            }
            .project-menu-item.disabled {
                color: #bbb;
                cursor: not-allowed;
            }
            .project-menu-icon {
                font-size: 16px;
                width: 20px;
                text-align: center;
            }
            .project-menu-backdrop {
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0, 0, 0, 0.3);
                z-index: 9999;
            }

            /* 모바일: 하단 시트 스타일 */
            .project-menu.project-menu-mobile {
                position: fixed !important;
                bottom: 0 !important;
                left: 0 !important;
                right: 0 !important;
                top: auto !important;
                border-radius: 12px 12px 0 0 !important;
                min-width: 100% !important;
                padding: 12px 0 env(safe-area-inset-bottom, 12px) !important;
                animation: projectMenuSlideUp 0.2s ease-out;
            }
            @keyframes projectMenuSlideUp {
                from { opacity: 0; transform: translateY(100%); }
                to { opacity: 1; transform: translateY(0); }
            }
            .project-menu-mobile .project-menu-item {
                padding: 14px 20px !important;
                font-size: 16px !important;
            }
        `;
        document.head.appendChild(style);
    };

    /* ===== 퀵스타트 (비밀번호 없이 즉시 시작) ===== */

    /**
     * 현재 프로젝트가 퀵스타트(비밀번호 미설정) 프로젝트인지 확인
     */
    const isQuickStartProject = (): boolean => {
        const projectId = postgresApi.getCurrentProject();
        return !!projectId && localStorage.getItem(`quickstart_project_${projectId}`) === 'true';
    };

    /**
     * 퀵스타트 프로젝트를 서버에서 삭제하고 관련 localStorage를 정리한다.
     * 세션 없이도 서명된 토큰으로 인증한다.
     */
    const discardQuickstartProject = async (projectId: string): Promise<void> => {
        if (localStorage.getItem(`quickstart_project_${projectId}`) !== 'true') return;
        const token = localStorage.getItem(`quickstart_discard_token_${projectId}`);
        if (!token) return;
        try {
            await fetch(`/api/projects/${projectId}/discard`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
        } catch (_) { /* 실패 무시 */ }
        localStorage.removeItem(`pending_discard_${projectId}`);
        localStorage.removeItem(`quickstart_project_${projectId}`);
        localStorage.removeItem(`quickstart_discard_token_${projectId}`);
        localStorage.removeItem('currentProjectId');
    };

    /**
     * 퀵스타트: 비밀번호 없이 프로젝트 자동 생성 후 런치패드 표시
     */
    const bootstrapQuickStart = async (): Promise<void> => {
        try {
            const result = await postgresApi.createProject('내 노트');
            if (result.success && result.project) {
                const projectId = result.project.id;
                // URL 변경 (리로드 없음)
                history.pushState({}, '', `/project/${projectId}`);
                // 퀵스타트 플래그 저장
                localStorage.setItem(`quickstart_project_${projectId}`, 'true');
                // 프로젝트 인증 (세션 설정은 이미 서버에서 완료됨)
                await selectProject(projectId, true);
                // 퀵스타트 프로젝트는 비밀번호 없으므로 즉시 편집 잠금 해제
                unlockEditing();
            }
        } catch (error) {
            console.error('퀵스타트 프로젝트 생성 실패, 기존 모달로 폴백:', error);
            showNewProjectModal();
        }
    };

    /**
     * 프로젝트 설정 유도 모달 (이름 + 비밀번호)
     */
    const showProjectSetupModal = (): void => {
        closeModal();

        modalElement = createModalOverlay();
        const modalContent = createModalContent();

        const projectId = postgresApi.getCurrentProject();

        modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">프로젝트 설정</h2>
            </div>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
                다른 기기에서도 접근하고, 메모를 안전하게 보호하세요.
            </p>
            <form id="quickstart-setup-form">
                <div class="form-group">
                    <label for="setup-project-name">프로젝트 이름</label>
                    <input type="text" id="setup-project-name" value="내 노트" placeholder="프로젝트 이름">
                </div>
                <div class="form-group">
                    <label for="setup-project-password">비밀번호</label>
                    <small style="display: block; color: #666; margin-bottom: 5px;">프로젝트 관리 및 편집에 사용됩니다</small>
                    <div style="position: relative;">
                        <input type="password" id="setup-project-password" placeholder="비밀번호 입력" style="padding-right: 40px;">
                        <button type="button" id="setup-toggle-password" style="
                            position: absolute; right: 5px; top: 50%; transform: translateY(-50%);
                            background: none; border: none; cursor: pointer; padding: 5px; color: #666;
                        " title="비밀번호 표시/숨기기">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                                <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">설정 완료</button>
            </form>
            <div style="text-align: center; margin-top: 12px;">
                <button type="button" id="setup-later-btn" style="
                    background: none; border: none; cursor: pointer;
                    color: #999; font-size: 13px; padding: 4px 8px;
                ">나중에 하기</button>
            </div>
        `;

        modalElement.appendChild(modalContent);
        document.body.appendChild(modalElement);
        addStyles();

        // 비밀번호 토글
        const passwordInput = document.getElementById('setup-project-password') as HTMLInputElement;
        document.getElementById('setup-toggle-password')?.addEventListener('click', () => {
            passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
        });

        // 나중에 하기
        document.getElementById('setup-later-btn')?.addEventListener('click', closeModal);

        // 폼 제출
        document.getElementById('quickstart-setup-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('setup-project-name') as HTMLInputElement;
            const name = nameInput.value.trim();
            const password = passwordInput.value.trim();

            if (!name) {
                alert('프로젝트 이름을 입력해주세요.');
                return;
            }
            if (!password) {
                alert('비밀번호를 입력해주세요.');
                return;
            }

            try {
                if (!projectId) return;

                // 이름 업데이트
                await postgresApi.updateProject(projectId, name);

                // 비밀번호 설정
                await postgresApi.setInitialPassword(projectId, password);

                // 퀵스타트 플래그 제거
                localStorage.removeItem(`quickstart_project_${projectId}`);

                // 프로젝트 표시 업데이트
                updateProjectDisplay();

                closeModal();
            } catch (error: any) {
                alert(`설정 실패: ${error.message}`);
            }
        });

        // 배경 클릭/Escape로 닫기 허용
        setupModalCloseHandlers(modalElement);
    };

    /**
     * 초기화
     */
    let initPromise: Promise<void> | null = null;

    const init = (): void => {
        // 간트 차트 컨테이너가 없으면 초기화하지 않음 (프로젝트 목록이나 소개 페이지 등)
        const ganttContainer = document.getElementById('ganttContainer');
        if (!ganttContainer) {
            return;
        }

        // /introduce, /projects 페이지에서는 프로젝트 매니저 초기화 생략
        if (window.location.pathname === '/introduce' || window.location.pathname === '/projects') {
            return;
        }

        // URL 파라미터에서 프로젝트 ID 확인
        const pathMatch = window.location.pathname.match(/^\/project\/([^\/]+)$/);
        const projectIdFromUrl = pathMatch ? pathMatch[1] : null;

        if (projectIdFromUrl) {
            // URL에 프로젝트 ID가 있으면 해당 프로젝트로 접속 시도
            // Promise를 저장하여 initializeApp()에서 await 가능
            initPromise = selectProjectFromUrl(projectIdFromUrl);
        } else {
            // URL에 프로젝트 ID가 없으면 퀵스타트 (비밀번호 없이 자동 프로젝트 생성)
            initPromise = bootstrapQuickStart();
        }

        // 프로젝트 전환 버튼 추가
        addProjectSwitchButton();

        // 브라우저 뒤로가기/앞으로가기 처리
        window.addEventListener('popstate', () => {
            const pathMatch = window.location.pathname.match(/^\/project\/([^\/]+)$/);
            const projectId = pathMatch ? pathMatch[1] : null;
            if (projectId) {
                selectProjectFromUrl(projectId);
            } else {
                bootstrapQuickStart();
            }
        });
    };

    /* ===== 초기화 ===== */

    init();

    /* ===== Public API (반환할 메서드들) ===== */

    return {
        showProjectModal,
        showProjectMenu,
        showNewProjectModal,
        showProjectSettingsModal,
        showProjectSetupModal,
        isQuickStartProject,
        getInitPromise: () => initPromise,
    };
};

// 전역 인스턴스 생성
export const projectManager = createProjectManager();
