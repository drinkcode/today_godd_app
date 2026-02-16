# 모바일/데스크탑 기능 구분 코드 문서

> Gantt Phoenix 프로젝트의 모바일과 데스크탑 기능을 구분하는 모든 코드 위치 및 구현 방식

## 📱 주요 모바일/데스크탑 구분 지점

### 1. 기준값 상수

**파일**: `assets/ts/constants.ts:17`

```typescript
export const MOBILE_BREAKPOINT = 768;
```

전체 코드베이스에서 **768px**를 기준으로 모바일/데스크탑을 구분합니다.

---

## TypeScript 기능 분기

### 2.1 타임라인 자동 조정

**파일**: `assets/ts/render.ts:76-91`

```typescript
/**
 * 모바일 환경에서 타임라인 범위를 자동 조정합니다.
 */
function adjustMobileTimelineRange(): void {
    if (window.innerWidth > 768 || state.tasks.length === 0) return;

    const range = getTasksDateRange(state.tasks);
    if (!range) return;

    const newStart = new Date(range.start);
    newStart.setDate(newStart.getDate() - 2);
    const newEnd = new Date(range.end);
    newEnd.setDate(newEnd.getDate() + 2);

    state.timelineStartDate = newStart;
    state.timelineEndDate = newEnd;
}
```

**기능**: 모바일에서만 타임라인 범위를 작업 날짜 기준으로 자동 조정

---

### 2.2 타임라인 설정 저장

**파일**: `assets/ts/data.ts:88-98`

```typescript
// 타임라인 설정 로컬 저장 (프로젝트별로 저장)
// 모바일(768px 이하)에서는 자동 계산된 범위를 저장하지 않음
if (window.innerWidth > MOBILE_BREAKPOINT) {
    const projectId = postgresApi?.getCurrentProject();
    if (projectId) {
        localStorage.setItem(lsKeyTimelineStart(projectId), state.timelineStartDate.toISOString().split('T')[0]);
        localStorage.setItem(lsKeyTimelineEnd(projectId), state.timelineEndDate.toISOString().split('T')[0]);
    }
}
```

**기능**: 데스크탑에서만 타임라인 설정을 localStorage에 저장. 모바일은 저장하지 않음.

---

### 2.3 Bottom Sheet 모달

**파일**: `assets/ts/modal.ts:701-729`

```typescript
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
            // Bottom Sheet가 열릴 때 색상 팔레트 다시 렌더링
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
```

**기능**: 모바일에서는 추가 설정을 Bottom Sheet로 표시, 데스크탑에서는 인라인 확장

---

### 2.4 프로젝트 표시

**파일**: `assets/ts/projectManager.ts:68-95`

```typescript
// 모바일 프로젝트 버튼 연결
const mobileProjectBtn = document.getElementById('project-switch-btn-mobile');
if (mobileProjectBtn) {
    mobileProjectBtn.onclick = () => showProjectModal();
}

/**
 * 현재 프로젝트 표시 업데이트
 */
const updateProjectDisplay = (): void => {
    const display = document.getElementById('current-project-display');
    const mobileDisplay = document.getElementById('current-project-display-mobile');

    const currentProjectId = postgresApi.getCurrentProject();
    const projectText = currentProjectId
        ? (currentProjects.find(p => p.id === currentProjectId)?.name || '프로젝트 미선택')
        : '프로젝트 미선택';

    if (display) {
        display.textContent = projectText;
    }

    if (mobileDisplay) {
        mobileDisplay.textContent = projectText;
    }
};
```

**요소**:
- 데스크탑: `#current-project-display`, `#project-switch-btn`
- 모바일: `#current-project-display-mobile`, `#project-switch-btn-mobile`

---

## CSS 미디어 쿼리

### 3.1 메인 Gantt CSS

**파일**: `assets/css/gantt.css`

#### 모바일 브레이크포인트 (max-width: 768px) - 라인 998-2310

##### 데스크탑 요소 숨김 (라인 2112-2120)

```css
#project-switch-btn,
#current-project-display,
#baselineToggleButton,
#baselineRemoveButton,
#todayButton,
#toggleTaskNameBtn {
    display: none !important;
}
```

##### 타임라인 차트 숨김 (라인 2177-2184)

```css
.timeline-panel {
    display: none !important;
    flex-direction: column;
    width: 100%;
    height: 100% !important;
    min-height: 200px;
}
```

##### Gantt 레이아웃 변경 (라인 2152-2155)

```css
.gantt-container {
    flex-direction: column;  /* 세로 배치 */
    height: calc(100svh - 120px);
}
```

##### 모바일 전용 표시 (라인 2081, 999)

```css
.project-info-panel {
    display: flex; /* 데스크탑에서는 display: none */
}

#taskEditMoreBtn {
    display: flex; /* 데스크탑에서는 display: none */
}
```

##### Bottom Sheet 스타일 (라인 971-1061)

```css
.bottom-sheet-backdrop {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1999;
}

.bottom-sheet-backdrop.show {
    display: block;
}

.extra-settings {
    display: block;
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    transform: translateY(100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 2000;
}

.extra-settings.show {
    transform: translateY(0);
}

.bottom-sheet-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px;
}

.bottom-sheet-handle {
    width: 36px;
    height: 4px;
    background: #ccc;
    border-radius: 2px;
    margin-bottom: 8px;
}
```

##### 터치 타겟 크기 (라인 2201-2206, 2262-2274)

```css
.task-item {
    height: 44px;       /* 데스크탑: 40px */
    font-size: 14px;
    line-height: 44px;
}

.controls-panel button {
    padding: 12px 20px;
    min-height: 44px;
}

.action-button {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
}
```

##### 모달 전체화면 (라인 2230-2247)

```css
.modal-content {
    box-sizing: border-box;
    border-radius: 0;
    padding: 20px;
    padding-bottom: calc(20px + env(safe-area-inset-bottom));
    width: 100vw;
    max-width: 100vw;
    height: 100dvh; /* Dynamic viewport height */
    max-height: 100dvh;
    overflow-y: auto;
}
```

##### 컨트롤 패널 가로 스크롤 (라인 2085-2150)

```css
.controls-panel {
    flex-wrap: nowrap;
    gap: 4px;
    padding: 6px;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
}

.controls-panel button {
    flex: 0 0 auto !important;
    padding: 6px 8px !important;
    min-height: 36px !important;
    font-size: 10px !important;
    white-space: nowrap !important;
}
```

##### 날짜 입력 숨김 (라인 2157-2164)

```css
#startDateInput,
#endDateInput,
#applyDatesButton,
label[for="startDateInput"],
label[for="endDateInput"] {
    display: none !important;
}
```

---

#### 작은 모바일 브레이크포인트 (max-width: 480px) - 라인 2313-2356

```css
@media (max-width: 480px) {
    body {
        padding: 5px;
    }

    .controls-panel {
        gap: 6px;
        padding: 8px;
    }

    .controls-panel button {
        padding: 8px 10px;
        width: 100%;
        min-width: 100%;
        font-size: 11px;
    }

    .timeline-day {
        min-width: 30px;
        font-size: 10px;
    }

    .modal-content {
        padding: 15px;
    }
}
```

---

#### 데스크탑 전용: 키보드 단축키 (라인 2520-2525)

```css
@media (max-width: 767px) {
    .keyboard-shortcuts-btn,
    .keyboard-shortcuts-panel {
        display: none;
    }
}
```

---

### 3.2 프로젝트 페이지 CSS

**파일**: `assets/css/projects.css`

```css
/* 데스크탑 기본 */
.projects-grid {
    grid-template-columns: repeat(auto-fill, minmax(700px, 1fr));
}

/* 태블릿 (768px - 1024px) - 라인 266-270 */
@media (max-width: 1024px) and (min-width: 769px) {
    .projects-grid {
        grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    }
}

/* 모바일 (< 768px) - 라인 252-264 */
@media (max-width: 768px) {
    .projects-title {
        font-size: 2rem; /* from 2.5rem */
    }

    .projects-nav-links {
        display: none;
    }

    .projects-grid {
        grid-template-columns: 1fr; /* 단일 컬럼 */
    }
}
```

---

### 3.3 소개 페이지 CSS

**파일**: `assets/css/introduce.css`

```css
/* 데스크탑 기본 */
.intro-feature-grid {
    grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
}

/* 모바일 (< 768px) - 라인 335-352 */
@media (max-width: 768px) {
    .intro-hero h1 {
        font-size: 2rem; /* from 3rem */
    }

    .intro-hero p {
        font-size: 1rem; /* from 1.25rem */
    }

    .intro-nav-links {
        display: none;
    }

    .intro-feature-grid {
        grid-template-columns: 1fr; /* 단일 컬럼 */
    }
}
```

---

## HTML 템플릿

### 4.1 모바일 전용 요소

**파일**: `lib/gantt_phoenix_web/controllers/page_html/gantt.html.heex:1-7`

```html
<!-- Project Info Panel (Mobile Only, above tabs) -->
<div class="project-info-panel" id="projectInfoPanel">
    <div class="project-info-content">
        <span id="current-project-display-mobile">프로젝트 미선택</span>
    </div>
    <button class="btn btn-secondary" id="project-switch-btn-mobile">🗂️ 프로젝트</button>
</div>
```

---

### 4.2 Bottom Sheet 구조

**파일**: `lib/gantt_phoenix_web/controllers/page_html/gantt.html.heex:99-143`

```html
<!-- 모바일에서 bottom sheet로 변환될 영역 -->
<div id="taskEditExtraSettingsBackdrop" class="bottom-sheet-backdrop"></div>
<div id="taskEditExtraSettings" class="extra-settings">
    <div class="bottom-sheet-header">
        <div class="bottom-sheet-handle"></div>
        <h4>추가 설정</h4>
    </div>

    <!-- 폼 그룹들 -->
    <div class="form-group">
        <!-- ... -->
    </div>
</div>
```

---

## 📊 기능 비교표

| 기능 | 데스크탑 (> 768px) | 모바일 (≤ 768px) |
|------|-------------------|-----------------|
| **타임라인 차트** | ✅ 표시 (좌우 분할) | ❌ 숨김 |
| **타임라인 범위** | 사용자 설정 + localStorage 저장 | 자동 계산 (저장 안 함) |
| **레이아웃** | 좌우 분할 (task list + timeline) | 세로 배치 (task list만) |
| **추가 설정** | 인라인 확장 섹션 | Bottom Sheet 드로어 |
| **프로젝트 표시** | 상단 버튼 (#current-project-display) | 모바일 패널 (#current-project-display-mobile) |
| **날짜 입력** | ✅ 표시 | ❌ 숨김 (자동 계산) |
| **베이스라인 버튼** | ✅ 표시 | ❌ 숨김 |
| **Today 버튼** | ✅ 표시 | ❌ 숨김 |
| **키보드 단축키** | ✅ 표시 | ❌ 숨김 |
| **터치 타겟** | 40px | 44px+ (iOS 권장) |
| **모달** | 중앙 팝업 (제한 크기) | 전체화면 (100vw × 100dvh) |
| **컨트롤 패널** | 고정 레이아웃 | 가로 스크롤 |
| **Task List 리사이저** | ✅ 활성 | ❌ 비활성 |

---

## 🔍 파일별 요약

### TypeScript 파일

1. **`assets/ts/constants.ts`**
   - `MOBILE_BREAKPOINT = 768` 정의

2. **`assets/ts/render.ts`**
   - `adjustMobileTimelineRange()`: 모바일 타임라인 자동 조정

3. **`assets/ts/data.ts`**
   - `saveTasksOrder()`: 데스크탑에서만 타임라인 설정 저장

4. **`assets/ts/modal.ts`**
   - More 버튼 클릭: 모바일 Bottom Sheet 동작
   - Backdrop 클릭: Bottom Sheet 닫기

5. **`assets/ts/projectManager.ts`**
   - 모바일/데스크탑 별도 프로젝트 표시 요소 관리

---

### CSS 파일

1. **`assets/css/gantt.css`**
   - 768px breakpoint: 메인 모바일 스타일
   - 480px breakpoint: 작은 모바일 최적화
   - 767px breakpoint: 데스크탑 전용 기능

2. **`assets/css/projects.css`**
   - 프로젝트 페이지 반응형 그리드
   - 768px/1024px breakpoints

3. **`assets/css/introduce.css`**
   - 소개 페이지 반응형
   - 768px breakpoint

4. **`assets/css/markdown.css`**
   - 반응형 이미지/임베드 처리

---

### HTML 템플릿

1. **`lib/gantt_phoenix_web/controllers/page_html/gantt.html.heex`**
   - 모바일 전용 프로젝트 패널
   - Bottom Sheet HTML 구조

---

## 🎯 구현 패턴

### JavaScript/TypeScript
```typescript
// 일관된 패턴
if (window.innerWidth > MOBILE_BREAKPOINT) {
    // 데스크탑 전용 로직
} else {
    // 모바일 전용 로직
}
```

### CSS
```css
/* 데스크탑 기본 스타일 */
.element {
    /* desktop styles */
}

/* 모바일 오버라이드 */
@media (max-width: 768px) {
    .element {
        /* mobile styles */
    }
}
```

---

## 📐 브레이크포인트 정리

| 브레이크포인트 | 용도 | 적용 범위 |
|--------------|------|----------|
| **≤ 480px** | 매우 작은 모바일 | 추가 최적화 |
| **≤ 768px** | 모바일/태블릿 | 주요 모바일 스타일 |
| **769px - 1024px** | 태블릿 | 중간 그리드 레이아웃 |
| **> 1024px** | 데스크탑 | 기본 스타일 |

---

## 🔄 반응형 전략

1. **Mobile First**: CSS 기본 스타일은 데스크탑 우선, 미디어 쿼리로 모바일 오버라이드
2. **일관된 기준**: 모든 코드에서 768px를 일관되게 사용
3. **Progressive Enhancement**: 데스크탑 기능을 모바일에서 단순화
4. **Touch-Friendly**: 모바일에서 44px+ 터치 타겟
5. **성능 최적화**: 모바일에서 복잡한 타임라인 차트 숨김

---

## 📝 주요 모바일 최적화

### UI/UX
- ✅ Bottom Sheet 인터페이스 (iOS 스타일)
- ✅ 전체화면 모달
- ✅ 가로 스크롤 컨트롤
- ✅ 큰 터치 타겟 (44px+)
- ✅ Safe area inset 지원 (노치 대응)

### 기능
- ✅ 자동 타임라인 범위 계산
- ✅ 타임라인 차트 숨김 (성능)
- ✅ 불필요한 컨트롤 숨김
- ✅ 단순화된 레이아웃

### 성능
- ✅ 터치 스크롤 최적화 (`-webkit-overflow-scrolling: touch`)
- ✅ Dynamic viewport height (`100dvh`)
- ✅ CSS transform 애니메이션 (GPU 가속)

---

**작성일**: 2026-02-14
**버전**: 1.0.0
**프로젝트**: Gantt Phoenix
