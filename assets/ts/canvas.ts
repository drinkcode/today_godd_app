/// <reference path="types.ts" />
/// <reference path="canvasStorage.ts" />

/**
 * Canvas 뷰 관리 모듈
 * 
 * 이 파일은 canvas 뷰의 전체적인 관리와 뷰 전환 기능을 담당합니다.
 * IndexedDB를 통한 데이터 영속성을 지원합니다.
 */

/* ===== 전역 변수 ===== */

let currentView: 'gantt' | 'canvas' = 'gantt';
let canvasNotes: CanvasNote[] = [];
let canvasConnections: CanvasConnection[] = [];
let canvasElements: CanvasElement[] = [];
let canvasZoom = 1;
let canvasPanX = 0;
let canvasPanY = 0;
let isDragging = false;
let selectedNote: CanvasNote | null = null;
let isConnecting = false;
let connectionSource: CanvasNote | null = null;
let isResizing = false;
let resizeStartX = 0;
let resizeStartY = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let isSpacePressed = false;

// 자동 저장을 위한 타이머
let saveStateTimeout: number | null = null;

// Canvas 초기화 여부
let isCanvasInitialized = false;

/* ===== 뷰 전환 함수 ===== */

/**
 * 뷰 전환 함수
 * @param view 전환할 뷰 타입
 */
async function switchView(view: 'gantt' | 'canvas'): Promise<void> {
    const ganttContainer = document.getElementById('ganttContainer') as HTMLElement;
    const canvasContainer = document.getElementById('canvasContainer') as HTMLElement;
    const viewToggleButton = document.getElementById('viewToggleButton') as HTMLButtonElement;
    const viewToggleButton2 = document.getElementById('viewToggleButton2') as HTMLButtonElement;
    const ganttControlsPanel = document.getElementById('ganttControlsPanel') as HTMLElement;
    const canvasControlsPanel = document.getElementById('canvasControlsPanel') as HTMLElement;
    
    if (!ganttContainer || !canvasContainer || !viewToggleButton) return;
    
    currentView = view;

    if (view === 'gantt') {
        ganttContainer.style.display = 'flex';
        canvasContainer.style.display = 'none';
        viewToggleButton.textContent = 'Canvas 보기';
        
        // 도구바 전환
        if (ganttControlsPanel) ganttControlsPanel.style.display = 'block';
        if (canvasControlsPanel) canvasControlsPanel.style.display = 'none';
    } else {
        ganttContainer.style.display = 'none';
        canvasContainer.style.display = 'flex';
        viewToggleButton.textContent = 'Gantt 보기';
        
        // 도구바 전환
        if (ganttControlsPanel) ganttControlsPanel.style.display = 'none';
        if (canvasControlsPanel) canvasControlsPanel.style.display = 'block';
        
        await initializeCanvas();
        renderCanvas();
    }
}

/**
 * 뷰 전환 이벤트 핸들러 초기화
 */
function initializeViewToggle(): void {
    const viewToggleButton = document.getElementById('viewToggleButton') as HTMLButtonElement;
    const viewToggleButton2 = document.getElementById('viewToggleButton2') as HTMLButtonElement;
    
    if (viewToggleButton) {
        viewToggleButton.addEventListener('click', () => {
            switchView(currentView === 'gantt' ? 'canvas' : 'gantt');
        });
    }
    
    if (viewToggleButton2) {
        viewToggleButton2.addEventListener('click', () => {
            switchView('gantt');
        });
    }
    
    // Canvas 도구바 이벤트 핸들러 초기화
    initializeCanvasToolbar();
}

/**
 * Canvas 도구바 이벤트 핸들러 초기화
 */
function initializeCanvasToolbar(): void {
    const canvasTextBtn = document.getElementById('canvasTextBtn');
    const canvasShapeBtn = document.getElementById('canvasShapeBtn');
    const canvasBoldBtn = document.getElementById('canvasBoldBtn');
    const canvasItalicBtn = document.getElementById('canvasItalicBtn');
    const canvasUnderlineBtn = document.getElementById('canvasUnderlineBtn');
    const canvasFontSize = document.getElementById('canvasFontSize') as HTMLInputElement;
    const canvasTextColor = document.getElementById('canvasTextColor') as HTMLInputElement;
    
    if (canvasTextBtn) {
        canvasTextBtn.addEventListener('click', () => {
            // 텍스트 추가 기능 구현
            addCanvasText();
        });
    }
    
    if (canvasShapeBtn) {
        canvasShapeBtn.addEventListener('click', () => {
            // 도형 추가 기능 구현
            addCanvasShape();
        });
    }
    
    if (canvasBoldBtn) {
        canvasBoldBtn.addEventListener('click', async () => {
            await toggleTextStyle('bold');
        });
    }
    
    if (canvasItalicBtn) {
        canvasItalicBtn.addEventListener('click', async () => {
            await toggleTextStyle('italic');
        });
    }
    
    if (canvasUnderlineBtn) {
        canvasUnderlineBtn.addEventListener('click', async () => {
            await toggleTextStyle('underline');
        });
    }
    
    if (canvasFontSize) {
        canvasFontSize.addEventListener('change', async (e) => {
            await updateSelectedTextSize((e.target as HTMLInputElement).value);
        });
    }
    
    if (canvasTextColor) {
        canvasTextColor.addEventListener('change', async (e) => {
            await updateSelectedTextColor((e.target as HTMLInputElement).value);
        });
    }
}

/* ===== Canvas 초기화 및 렌더링 ===== */

/**
 * Canvas 초기화
 */
async function initializeCanvas(): Promise<void> {
    const canvasSvg = document.getElementById('canvasSvg') as unknown as SVGSVGElement;
    const canvasViewport = document.getElementById('canvasViewport') as HTMLElement;
    
    if (!canvasSvg || !canvasViewport) return;
    
    // 이미 초기화되었으면 데이터만 로드
    if (isCanvasInitialized) {
        await loadCanvasData();
        return;
    }
    
    // IndexedDB 초기화
    try {
        await canvasStorage.initDB();
        console.log('Canvas IndexedDB 초기화 성공');
    } catch (error) {
        console.error('Canvas IndexedDB 초기화 실패:', error);
    }
    
    // 이벤트 리스너 추가 (한 번만)
    setupCanvasEventListeners();
    
    // 저장된 데이터 로드
    await loadCanvasData();
    
    // Canvas 요소들 로드
    await loadCanvasElements();
    
    // 초기화 완료 표시
    isCanvasInitialized = true;
}

/**
 * Canvas 데이터 로드
 */
async function loadCanvasData(): Promise<void> {
    try {
        const data = await canvasStorage.loadAllCanvasData();
        
        if (data.notes.length > 0 || data.connections.length > 0) {
            canvasNotes = data.notes;
            canvasConnections = data.connections;
            
            if (data.state) {
                canvasZoom = data.state.zoom;
                canvasPanX = data.state.panX;
                canvasPanY = data.state.panY;
            }
            
            console.log(`Canvas 데이터 로드: ${data.notes.length}개 노트, ${data.connections.length}개 연결`);
        } else {
            // 저장된 데이터가 없으면 빈 상태로 시작
            canvasNotes = [];
            canvasConnections = [];
        }
    } catch (error) {
        console.error('Canvas 데이터 로드 실패:', error);
        // 데이터 로드 실패 시 기존 데이터를 유지하고 사용자에게 알림
        alert('Canvas 데이터 로드에 실패했습니다. 페이지를 새로고침하거나 관리자에게 문의하세요.');
        // 빈 배열로 초기화하지 않음 - 기존 데이터 유지
    }
}

/**
 * Canvas 렌더링
 */
function renderCanvas(): void {
    const canvasContent = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!canvasContent) return;
    
    // 노트와 연결선만 제거 (Canvas 요소는 유지)
    const notesToRemove = canvasContent.querySelectorAll('.canvas-note');
    const connectionsToRemove = canvasContent.querySelectorAll('.canvas-connection');
    notesToRemove.forEach(el => el.remove());
    connectionsToRemove.forEach(el => el.remove());
    
    // 기존 클리핑 패스들 제거
    const defs = document.querySelector('#canvasSvg defs') as SVGDefsElement;
    if (defs) {
        const clipPaths = defs.querySelectorAll('clipPath[id^="clip-"]');
        clipPaths.forEach(clipPath => clipPath.remove());
    }
    
    // 연결선 렌더링 (노트보다 뒤에)
    canvasConnections.forEach(connection => {
        renderConnection(connection);
    });
    
    // 노트 렌더링
    canvasNotes.forEach(note => {
        renderNote(note);
    });
    
    // Canvas 요소는 이미 있으면 렌더링하지 않음
    if (canvasContent.querySelectorAll('[data-element-id]').length === 0) {
        renderAllCanvasElements();
    }
    
    // 변환 적용 (초기 로드 시에는 저장하지 않음)
    applyCanvasTransform(false);
}

/**
 * 노트 렌더링
 */
function renderNote(note: CanvasNote): void {
    const canvasContent = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!canvasContent) return;
    
    const noteGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    noteGroup.setAttribute('class', 'canvas-note');
    noteGroup.setAttribute('data-note-id', note.id);
    
    // 배경 사각형
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('class', 'canvas-note-rect');
    rect.setAttribute('x', note.x.toString());
    rect.setAttribute('y', note.y.toString());
    rect.setAttribute('width', note.width.toString());
    rect.setAttribute('height', note.height.toString());
    
    // 제목 텍스트 (노트 하단에 표시, 크기에 맞게 조정)
    const titleText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    titleText.setAttribute('class', 'canvas-note-text');
    titleText.setAttribute('x', (note.x + note.width / 2).toString());
    titleText.setAttribute('y', (note.y + note.height + 60).toString());
    titleText.setAttribute('text-anchor', 'middle');
    
    // 폰트 크기를 노트 너비에 맞게 조정 (최소 12px, 최대 24px)
    const baseFontSize = 14;
    const widthRatio = note.width / 200; // 기준 너비 200px
    const fontSize = Math.max(12, Math.min(24, baseFontSize * widthRatio));
    titleText.setAttribute('font-size', fontSize.toString());
    
    titleText.textContent = note.title;
    
    // 내용 영역을 위한 클리핑 마스크 (매번 새로 생성)
    const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    const clipId = `clip-${note.id}-${Date.now()}`;
    clipPath.id = clipId;
    const clipRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    clipRect.setAttribute('x', (note.x + 8).toString());
    clipRect.setAttribute('y', (note.y + 8).toString());
    clipRect.setAttribute('width', (note.width - 16).toString());
    clipRect.setAttribute('height', (note.height - 16).toString());
    clipPath.appendChild(clipRect);
    
    // defs에 clipPath 추가
    let defs = document.querySelector('#canvasSvg defs') as SVGDefsElement;
    if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        document.getElementById('canvasSvg')?.appendChild(defs);
    }
    defs.appendChild(clipPath);
    
    // 내용 그룹 (스크롤 오프셋 적용)
    const contentGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    contentGroup.setAttribute('clip-path', `url(#${clipId})`);
    
    // 스크롤 오프셋
    const scrollOffset = note.scrollOffset || 0;
    
    // 내용 텍스트 (개선된 레이아웃)
    const contentLines = note.content.split('\n');
    const lineHeight = 16;
    const padding = 12;
    const topPadding = 18; // 상단 패딩을 더 크게
    
    renderMarkdownContent(contentLines, contentGroup, note, topPadding, lineHeight, padding, scrollOffset);
    
    // 삭제 버튼
    const deleteGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    deleteGroup.setAttribute('class', 'canvas-note-delete');
    deleteGroup.setAttribute('data-action', 'delete');
    
    // 클릭 영역을 위한 투명한 사각형 추가
    const deleteHitArea = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    deleteHitArea.setAttribute('x', (note.x + note.width - 20).toString());
    deleteHitArea.setAttribute('y', (note.y).toString());
    deleteHitArea.setAttribute('width', '20');
    deleteHitArea.setAttribute('height', '20');
    deleteHitArea.setAttribute('fill', 'transparent');
    deleteHitArea.setAttribute('cursor', 'pointer');
    
    const deleteCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    deleteCircle.setAttribute('class', 'canvas-note-delete-circle');
    deleteCircle.setAttribute('cx', (note.x + note.width - 10).toString());
    deleteCircle.setAttribute('cy', (note.y + 10).toString());
    deleteCircle.setAttribute('r', '8');
    
    const deleteX = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    deleteX.setAttribute('class', 'canvas-note-delete-x');
    deleteX.setAttribute('x', (note.x + note.width - 10).toString());
    deleteX.setAttribute('y', (note.y + 10).toString());
    deleteX.textContent = '×';
    
    deleteGroup.appendChild(deleteHitArea);
    deleteGroup.appendChild(deleteCircle);
    deleteGroup.appendChild(deleteX);
    
    // 크기 조정 핸들
    const resizeHandle = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    resizeHandle.setAttribute('class', 'canvas-note-resize-handle');
    resizeHandle.setAttribute('x', (note.x + note.width - 8).toString());
    resizeHandle.setAttribute('y', (note.y + note.height - 8).toString());
    resizeHandle.setAttribute('width', '8');
    resizeHandle.setAttribute('height', '8');
    resizeHandle.setAttribute('data-action', 'resize');
    
    noteGroup.appendChild(rect);
    noteGroup.appendChild(contentGroup);
    noteGroup.appendChild(titleText);
    noteGroup.appendChild(resizeHandle);
    noteGroup.appendChild(deleteGroup); // 삭제 버튼을 마지막에 추가하여 최상위에 위치
    
    // 이벤트 리스너를 각 요소에 직접 추가
    rect.addEventListener('mousedown', (e) => handleNoteMouseDown(e, note));
    contentGroup.addEventListener('mousedown', (e) => handleNoteMouseDown(e, note));
    titleText.addEventListener('mousedown', (e) => handleNoteMouseDown(e, note));
    
    // 삭제 버튼 클릭 (캡처 단계에서 처리)
    deleteGroup.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const confirmMessage = `"${note.title}" 노트를 삭제하시겠습니까?`;
        if (confirm(confirmMessage)) {
            deleteNote(note.id);
        }
    }, true);
    
    // 히트 영역에도 이벤트 추가
    const hitArea = deleteGroup.querySelector('rect');
    if (hitArea) {
        hitArea.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const confirmMessage = `"${note.title}" 노트를 삭제하시겠습니까?`;
            if (confirm(confirmMessage)) {
                deleteNote(note.id);
            }
        });
    }
    
    // 크기 조정 핸들
    resizeHandle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        handleResizeStart(e, note);
    });
    
    // 스크롤 이벤트
    noteGroup.addEventListener('wheel', (e) => handleNoteScroll(e, note));
    
    canvasContent.appendChild(noteGroup);
}

/**
 * 마크다운 콘텐츠 렌더링
 */
function renderMarkdownContent(
    contentLines: string[], 
    contentGroup: SVGGElement, 
    note: CanvasNote, 
    topPadding: number, 
    lineHeight: number, 
    padding: number, 
    scrollOffset: number
): void {
    let currentY = 0;
    
    contentLines.forEach((line, index) => {
        const y = note.y + topPadding + currentY + scrollOffset;
        
        // 줄이 비어있지 않을 때만 텍스트 생성
        if (line.trim() || index < contentLines.length - 1) {
            const renderedLines = renderMarkdownLine(line, note, padding, y, contentGroup);
            currentY += renderedLines * lineHeight;
        } else {
            currentY += lineHeight;
        }
    });
}

/**
 * 개별 마크다운 라인 렌더링
 */
function renderMarkdownLine(
    line: string, 
    note: CanvasNote, 
    padding: number, 
    y: number, 
    contentGroup: SVGGElement
): number {
    let renderedLines = 0;
    const maxChars = Math.floor((note.width - padding * 2) / 8);
    
    // 마크다운 패턴 감지 및 스타일 적용
    let processedLine = line;
    let textClass = 'canvas-note-content';
    let fontWeight = 'normal';
    let fontSize = '12px';
    let textColor = '#666';
    
    // 헤더 처리
    if (line.startsWith('### ')) {
        processedLine = line.substring(4);
        textClass = 'canvas-note-header3';
        fontWeight = 'bold';
        fontSize = '13px';
        textColor = '#333';
    } else if (line.startsWith('## ')) {
        processedLine = line.substring(3);
        textClass = 'canvas-note-header2';
        fontWeight = 'bold';
        fontSize = '14px';
        textColor = '#333';
    } else if (line.startsWith('# ')) {
        processedLine = line.substring(2);
        textClass = 'canvas-note-header1';
        fontWeight = 'bold';
        fontSize = '15px';
        textColor = '#333';
    }
    
    // 볼드 처리 (간단한 **text** 패턴)
    if (processedLine.includes('**')) {
        fontWeight = 'bold';
        processedLine = processedLine.replace(/\*\*(.*?)\*\*/g, '$1');
    }
    
    // 이탤릭 처리 (간단한 *text* 패턴)
    let fontStyle = 'normal';
    if (processedLine.includes('*') && !processedLine.includes('**')) {
        fontStyle = 'italic';
        processedLine = processedLine.replace(/\*(.*?)\*/g, '$1');
    }
    
    // 리스트 처리
    let indent = 0;
    if (line.startsWith('- ') || line.startsWith('* ')) {
        processedLine = '• ' + line.substring(2);
        indent = 10;
    } else if (line.match(/^\d+\. /)) {
        // 숫자 리스트는 그대로 유지
        indent = 10;
    }
    
    // 이미지 처리
    const imageMatch = processedLine.match(/!\[([^\]]*)\]\(([^)]+)\)/);
    if (imageMatch) {
        const imageUrl = imageMatch[2];
        
        // 이미지 크기 계산 (노트 크기에 비례)
        const imageWidth = note.width - padding * 2;
        const imageHeight = Math.floor(imageWidth * 0.75); // 4:3 비율 유지
        
        // 이미지 요소 생성
        const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        image.setAttribute('x', (note.x + padding).toString());
        image.setAttribute('y', y.toString());
        image.setAttribute('width', imageWidth.toString());
        image.setAttribute('height', imageHeight.toString());
        image.setAttribute('href', imageUrl);
        image.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        contentGroup.appendChild(image);
        
        // 이미지 높이를 줄 수로 환산
        return Math.ceil(imageHeight / 16); // lineHeight는 16px
    }
    
    // YouTube 링크 처리
    const trimmedLine = line.trim();
    const youtubeVideoId = parseYouTubeUrl(trimmedLine);
    if (youtubeVideoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
        // YouTube 플레이스홀더 생성 (SVG에서는 iframe을 직접 사용할 수 없으므로)
        const videoWidth = note.width - padding * 2;
        const videoHeight = Math.floor(videoWidth * 0.5625); // 16:9 비율
        
        // YouTube 썸네일 표시
        const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        image.setAttribute('x', (note.x + padding).toString());
        image.setAttribute('y', y.toString());
        image.setAttribute('width', videoWidth.toString());
        image.setAttribute('height', videoHeight.toString());
        image.setAttribute('href', `https://img.youtube.com/vi/${youtubeVideoId}/maxresdefault.jpg`);
        image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        contentGroup.appendChild(image);
        
        // 재생 버튼 오버레이
        const playButton = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        playButton.setAttribute('class', 'youtube-play-button');
        playButton.style.cursor = 'pointer';
        
        // 반투명 배경
        const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('x', (note.x + padding + videoWidth/2 - 40).toString());
        bgRect.setAttribute('y', (y + videoHeight/2 - 28).toString());
        bgRect.setAttribute('width', '80');
        bgRect.setAttribute('height', '56');
        bgRect.setAttribute('rx', '10');
        bgRect.setAttribute('fill', 'rgba(0,0,0,0.8)');
        playButton.appendChild(bgRect);
        
        // 재생 아이콘
        const playIcon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        playIcon.setAttribute('points', `${note.x + padding + videoWidth/2 - 12},${y + videoHeight/2 - 16} ${note.x + padding + videoWidth/2 - 12},${y + videoHeight/2 + 16} ${note.x + padding + videoWidth/2 + 20},${y + videoHeight/2}`);
        playIcon.setAttribute('fill', 'white');
        playButton.appendChild(playIcon);
        
        // 클릭 이벤트
        playButton.addEventListener('click', () => {
            window.open(`https://www.youtube.com/watch?v=${youtubeVideoId}`, '_blank');
        });
        
        contentGroup.appendChild(playButton);
        
        // 비디오 높이를 줄 수로 환산
        return Math.ceil(videoHeight / 16);
    }
    
    // 링크 처리
    processedLine = processedLine.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
    
    // 코드 블록 처리 (인라인)
    if (processedLine.includes('`')) {
        textClass = 'canvas-note-code';
        fontSize = '11px';
        processedLine = processedLine.replace(/`([^`]+)`/g, '$1');
    }
    
    // 줄 바꿈 처리
    if (processedLine.length > maxChars) {
        const words = processedLine.split(' ');
        let currentLine = '';
        let lineCount = 0;
        
        for (const word of words) {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            if (testLine.length <= maxChars) {
                currentLine = testLine;
            } else {
                if (currentLine) {
                    const wrappedText = createStyledText(
                        currentLine,
                        note.x + padding + indent,
                        y + lineCount * 16,
                        textClass,
                        fontWeight,
                        fontSize,
                        textColor,
                        fontStyle
                    );
                    contentGroup.appendChild(wrappedText);
                    lineCount++;
                    renderedLines++;
                }
                currentLine = word;
            }
        }
        
        if (currentLine) {
            const wrappedText = createStyledText(
                currentLine,
                note.x + padding + indent,
                y + lineCount * 16,
                textClass,
                fontWeight,
                fontSize,
                textColor,
                fontStyle
            );
            contentGroup.appendChild(wrappedText);
            renderedLines++;
        }
    } else {
        const contentText = createStyledText(
            processedLine,
            note.x + padding + indent,
            y,
            textClass,
            fontWeight,
            fontSize,
            textColor,
            fontStyle
        );
        contentGroup.appendChild(contentText);
        renderedLines = 1;
    }
    
    return Math.max(renderedLines, 1);
}

/**
 * 스타일이 적용된 SVG 텍스트 요소 생성
 */
function createStyledText(
    text: string,
    x: number,
    y: number,
    className: string,
    fontWeight: string,
    fontSize: string,
    fill: string,
    fontStyle: string = 'normal'
): SVGTextElement {
    const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textElement.setAttribute('class', className);
    textElement.setAttribute('x', x.toString());
    textElement.setAttribute('y', y.toString());
    textElement.setAttribute('font-weight', fontWeight);
    textElement.setAttribute('font-size', fontSize);
    textElement.setAttribute('fill', fill);
    textElement.setAttribute('font-style', fontStyle);
    textElement.setAttribute('xml:space', 'preserve'); // 공백 유지
    textElement.style.fontSize = fontSize; // style 속성도 설정
    textElement.textContent = text;
    return textElement;
}

/**
 * 연결선 렌더링
 */
function renderConnection(connection: CanvasConnection): void {
    const canvasContent = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!canvasContent) return;
    
    const sourceNote = canvasNotes.find(n => n.id === connection.sourceId);
    const targetNote = canvasNotes.find(n => n.id === connection.targetId);
    
    if (!sourceNote || !targetNote) return;
    
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('class', 'canvas-connection-line');
    line.setAttribute('x1', (sourceNote.x + sourceNote.width).toString());
    line.setAttribute('y1', (sourceNote.y + sourceNote.height / 2).toString());
    line.setAttribute('x2', targetNote.x.toString());
    line.setAttribute('y2', (targetNote.y + targetNote.height / 2).toString());
    line.setAttribute('data-connection-id', `${connection.sourceId}-${connection.targetId}`);
    
    line.addEventListener('click', () => {
        deleteConnection(connection.sourceId, connection.targetId);
    });
    
    canvasContent.appendChild(line);
}

/* ===== 이벤트 핸들러 ===== */

/**
 * Canvas 이벤트 리스너 설정
 */
function setupCanvasEventListeners(): void {
    const canvasViewport = document.getElementById('canvasViewport') as HTMLElement;
    const canvasZoomInBtn = document.getElementById('canvasZoomInBtn') as HTMLButtonElement;
    const canvasZoomOutBtn = document.getElementById('canvasZoomOutBtn') as HTMLButtonElement;
    const canvasResetZoomBtn = document.getElementById('canvasResetZoomBtn') as HTMLButtonElement;
    const canvasZoomToFitBtn = document.getElementById('canvasZoomToFitBtn') as HTMLButtonElement;
    const canvasAddNoteBtn = document.getElementById('canvasAddNoteBtn') as HTMLButtonElement;
    
    if (!canvasViewport) return;
    
    // 줌 컨트롤
    if (canvasZoomInBtn) {
        canvasZoomInBtn.addEventListener('click', () => zoomCanvas(1.2));
    }
    
    if (canvasZoomOutBtn) {
        canvasZoomOutBtn.addEventListener('click', () => zoomCanvas(0.8));
    }
    
    if (canvasResetZoomBtn) {
        canvasResetZoomBtn.addEventListener('click', resetCanvasZoom);
    }
    
    if (canvasZoomToFitBtn) {
        canvasZoomToFitBtn.addEventListener('click', zoomToFitAllNotes);
    }
    
    if (canvasAddNoteBtn) {
        canvasAddNoteBtn.addEventListener('click', addNewNote);
    }
    
    // Task 선택 모달 이벤트
    const taskSelectionCloseBtn = document.getElementById('taskSelectionCloseBtn') as HTMLButtonElement;
    const taskSelectionModal = document.getElementById('taskSelectionModal') as HTMLElement;
    const taskSearchInput = document.getElementById('taskSearchInput') as HTMLInputElement;
    
    if (taskSelectionCloseBtn) {
        taskSelectionCloseBtn.addEventListener('click', hideTaskSelectionModal);
    }
    
    if (taskSelectionModal) {
        taskSelectionModal.addEventListener('click', (e) => {
            if (e.target === taskSelectionModal) {
                hideTaskSelectionModal();
            }
        });
    }
    
    // 검색 입력 이벤트 (성능 최적화를 위한 디바운스 적용)
    if (taskSearchInput) {
        let searchTimeout: number | null = null;
        
        taskSearchInput.addEventListener('input', (e) => {
            const searchQuery = (e.target as HTMLInputElement).value;
            
            // 이전 타이머 취소
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }
            
            // 새로운 타이머 설정 (300ms 디바운스)
            searchTimeout = window.setTimeout(() => {
                const filteredTasks = filterTasks(searchQuery);
                displayFilteredTasks(filteredTasks, searchQuery);
            }, 300);
        });
        
        // 즉시 검색 (Enter 키)
        taskSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const searchQuery = (e.target as HTMLInputElement).value;
                const filteredTasks = filterTasks(searchQuery);
                displayFilteredTasks(filteredTasks, searchQuery);
                
                // 첫 번째 결과 선택
                const firstItem = document.querySelector('.task-selection-item') as HTMLElement;
                if (firstItem) {
                    firstItem.click();
                }
            }
        });
    }
    
    // 패닝 이벤트
    canvasViewport.addEventListener('mousedown', handleCanvasMouseDown);
    canvasViewport.addEventListener('mousemove', handleCanvasMouseMove);
    canvasViewport.addEventListener('mouseup', handleCanvasMouseUp);
    canvasViewport.addEventListener('wheel', handleCanvasWheel);
    
    // Canvas 요소 이벤트 위임
    const canvasSvg = document.getElementById('canvasSvg') as unknown as SVGSVGElement;
    if (canvasSvg) {
        canvasSvg.addEventListener('click', (e) => {
            let target = e.target as SVGElement;
            
            // tspan을 클릭한 경우 부모 text 요소를 찾음
            if (target.tagName === 'tspan') {
                target = target.parentElement as unknown as SVGElement;
            }
            
            const elementId = target?.getAttribute('data-element-id');
            
            if (elementId) {
                e.stopPropagation();
                selectCanvasElement(target);
            }
        });
        
        canvasSvg.addEventListener('dblclick', (e) => {
            let target = e.target as SVGElement;
            
            // tspan을 클릭한 경우 부모 text 요소를 찾음
            if (target.tagName === 'tspan') {
                target = target.parentElement as unknown as SVGElement;
            }
            
            const elementType = target?.getAttribute('data-element-type');
            
            if (elementType === 'text') {
                e.stopPropagation();
                e.preventDefault();
                editCanvasText(target as SVGTextElement);
            }
        });
    }
    
    // 키보드 이벤트
    document.addEventListener('keydown', handleCanvasKeyDown);
    document.addEventListener('keyup', handleCanvasKeyUp);
}

// 드래그 관련 상태
let dragStartX = 0;
let dragStartY = 0;
let hasDragged = false;
let lastClickTime = 0;
let lastClickedNote: CanvasNote | null = null;

/**
 * 노트 마우스 다운 핸들러
 */
function handleNoteMouseDown(e: MouseEvent, note: CanvasNote): void {
    e.stopPropagation();
    
    const currentTime = Date.now();
    const timeSinceLastClick = currentTime - lastClickTime;
    
    // 더블클릭 감지 (300ms 이내 같은 노트 클릭)
    if (lastClickedNote === note && timeSinceLastClick < 300) {
        // 더블클릭 처리
        isDragging = false;
        hasDragged = false;
        openCanvasNoteEditModal(note);
        lastClickTime = 0;
        lastClickedNote = null;
        return;
    }
    
    // 클릭 정보 저장
    lastClickTime = currentTime;
    lastClickedNote = note;
    
    // Shift 클릭: 연결 모드
    if (e.shiftKey) {
        if (!isConnecting) {
            isConnecting = true;
            connectionSource = note;
            selectedNote = note;
        } else if (connectionSource && connectionSource.id !== note.id) {
            createConnection(connectionSource.id, note.id);
            isConnecting = false;
            connectionSource = null;
        }
        renderCanvas();
        return;
    }
    
    // 드래그 준비 (즉시 시작)
    selectedNote = note;
    isDragging = true;
    hasDragged = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    
    renderCanvas();
}


/**
 * Canvas 마우스 다운 핸들러
 */
function handleCanvasMouseDown(e: MouseEvent): void {
    if (isSpacePressed || e.target === e.currentTarget) {
        if (isSpacePressed) {
            // Space 키가 눌려있으면 패닝 시작
            isPanning = true;
            panStartX = e.clientX - canvasPanX;
            panStartY = e.clientY - canvasPanY;
            (e.currentTarget as HTMLElement).style.cursor = 'grabbing';
        } else {
            // 빈 공간 클릭 시 선택 해제
            selectedNote = null;
            isConnecting = false;
            connectionSource = null;
            renderCanvas();
        }
    }
}

/**
 * Canvas 마우스 이동 핸들러
 */
function handleCanvasMouseMove(e: MouseEvent): void {
    if (isPanning) {
        // 패닝 중
        canvasPanX = e.clientX - panStartX;
        canvasPanY = e.clientY - panStartY;
        applyCanvasTransform();
    } else if (isDragging && selectedNote && !isResizing) {
        // 드래그 거리 체크 (최소 5px 이동해야 실제 드래그로 인식)
        const moveDistance = Math.sqrt(
            Math.pow(e.clientX - dragStartX, 2) + 
            Math.pow(e.clientY - dragStartY, 2)
        );
        
        if (moveDistance > 5) {
            hasDragged = true;
        }
        
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
        const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
        
        selectedNote.x = x - selectedNote.width / 2;
        selectedNote.y = y - selectedNote.height / 2;
        
        renderCanvas();
    } else if (isResizing && selectedNote) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
        const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
        
        const newWidth = Math.max(100, x - selectedNote.x);
        const newHeight = Math.max(80, y - selectedNote.y);
        
        selectedNote.width = newWidth;
        selectedNote.height = newHeight;
        
        renderCanvas();
    }
}

/**
 * Canvas 마우스 업 핸들러
 */
function handleCanvasMouseUp(e: MouseEvent): void {
    const wasDragging = isDragging;
    const wasResizing = isResizing;
    const wasPanning = isPanning;
    const actuallyDragged = hasDragged;
    
    isDragging = false;
    isResizing = false;
    isPanning = false;
    hasDragged = false;
    
    const viewport = e.currentTarget as HTMLElement;
    if (isSpacePressed) {
        viewport.style.cursor = 'grab';
    } else {
        viewport.style.cursor = 'default';
    }
    
    // 패닝을 마쳤을 때 변환 적용 및 저장
    if (wasPanning) {
        applyCanvasTransform(true);
    }
    
    // 실제로 노트가 이동하거나 크기가 조정되었을 때만 저장
    if (((wasDragging && actuallyDragged) || wasResizing) && selectedNote) {
        canvasStorage.saveNote(selectedNote).catch(error => {
            console.error('노트 저장 실패:', error);
        });
    }
}

/**
 * Canvas 휠 핸들러 (줌)
 */
function handleCanvasWheel(e: WheelEvent): void {
    e.preventDefault();
    
    const viewport = e.currentTarget as HTMLElement;
    const rect = viewport.getBoundingClientRect();
    
    // 마우스 포인터 위치 (뷰포트 기준)
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // 줌 전 월드 좌표
    const worldX = (mouseX - canvasPanX) / canvasZoom;
    const worldY = (mouseY - canvasPanY) / canvasZoom;
    
    // 줌 적용
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    canvasZoom *= zoomFactor;
    canvasZoom = Math.max(0.01, Math.min(3, canvasZoom)); // 1%까지 축소 가능
    
    // 줌 후 같은 월드 좌표가 마우스 위치에 오도록 팬 조정
    canvasPanX = mouseX - worldX * canvasZoom;
    canvasPanY = mouseY - worldY * canvasZoom;
    
    applyCanvasTransform(true); // 줌 후 저장
}

/**
 * Canvas 키보드 핸들러
 */
function handleCanvasKeyDown(e: KeyboardEvent): void {
    if (currentView !== 'canvas') return;
    
    // 모달이 열려있거나 입력 요소에 포커스가 있을 때는 이벤트 처리하지 않음
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
        return;
    }
    
    // 텍스트 편집 모달이 열려있는지 확인
    const textEditModal = document.querySelector('.canvas-text-edit-modal');
    if (textEditModal) {
        return;
    }
    
    if (e.key === 'Delete') {
        // 노트가 선택된 경우
        if (selectedNote) {
            const confirmMessage = `"${selectedNote.title}" 노트를 삭제하시겠습니까?`;
            if (confirm(confirmMessage)) {
                deleteNote(selectedNote.id);
            }
        }
        // Canvas 요소(텍스트/도형)가 선택된 경우
        else if (selectedCanvasElement) {
            const elementType = selectedCanvasElement.tagName === 'text' ? '텍스트' : '도형';
            const confirmMessage = `선택한 ${elementType}을(를) 삭제하시겠습니까?`;
            if (confirm(confirmMessage)) {
                deleteCanvasElement(selectedCanvasElement);
            }
        }
    } else if (e.key === 'Escape') {
        selectedNote = null;
        isConnecting = false;
        connectionSource = null;
        // Canvas 요소 선택도 해제
        if (selectedCanvasElement) {
            selectedCanvasElement.classList.remove('selected');
            selectedCanvasElement = null;
        }
        renderCanvas();
    } else if (e.key === ' ' && !isSpacePressed) {
        // textarea나 input에 포커스가 있을 때는 스페이스바 처리를 하지 않음
        const activeElement = document.activeElement;
        if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
            return;
        }
        
        e.preventDefault();
        isSpacePressed = true;
        const viewport = document.getElementById('canvasViewport') as HTMLElement;
        if (viewport) {
            viewport.style.cursor = 'grab';
        }
    }
}

/**
 * Canvas 키보드 업 핸들러
 */
function handleCanvasKeyUp(e: KeyboardEvent): void {
    if (currentView !== 'canvas') return;
    
    if (e.key === ' ') {
        isSpacePressed = false;
        isPanning = false;
        const viewport = document.getElementById('canvasViewport') as HTMLElement;
        if (viewport) {
            viewport.style.cursor = 'grab';
        }
    }
}

/* ===== Canvas 조작 함수 ===== */

/**
 * Canvas 줌 (중앙 기준)
 */
function zoomCanvas(factor: number): void {
    const viewport = document.getElementById('canvasViewport') as HTMLElement;
    if (!viewport) return;
    
    const rect = viewport.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // 중앙점의 월드 좌표
    const worldX = (centerX - canvasPanX) / canvasZoom;
    const worldY = (centerY - canvasPanY) / canvasZoom;
    
    // 줌 적용
    canvasZoom *= factor;
    canvasZoom = Math.max(0.01, Math.min(3, canvasZoom)); // 1%까지 축소 가능
    
    // 중앙점이 그대로 유지되도록 팬 조정
    canvasPanX = centerX - worldX * canvasZoom;
    canvasPanY = centerY - worldY * canvasZoom;
    
    applyCanvasTransform(true); // 줌 후 저장
}

/**
 * Canvas 줌 리셋
 */
function resetCanvasZoom(): void {
    canvasZoom = 1;
    canvasPanX = 0;
    canvasPanY = 0;
    applyCanvasTransform(true); // 줌 리셋 후 저장
}

/**
 * 모든 노트가 보이도록 Canvas를 자동으로 조정
 */
function zoomToFitAllNotes(): void {
    const viewport = document.getElementById('canvasViewport') as HTMLElement;
    if (!viewport || canvasNotes.length === 0) return;
    
    // 모든 노트의 바운딩 박스 계산
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;
    
    canvasNotes.forEach(note => {
        minX = Math.min(minX, note.x);
        minY = Math.min(minY, note.y);
        maxX = Math.max(maxX, note.x + note.width);
        maxY = Math.max(maxY, note.y + note.height);
    });
    
    // 패딩 추가
    const padding = 50;
    const contentWidth = maxX - minX + 2 * padding;
    const contentHeight = maxY - minY + 2 * padding;
    
    // 뷰포트 크기
    const viewportRect = viewport.getBoundingClientRect();
    const viewportWidth = viewportRect.width;
    const viewportHeight = viewportRect.height;
    
    // 필요한 줌 레벨 계산
    const scaleX = viewportWidth / contentWidth;
    const scaleY = viewportHeight / contentHeight;
    
    // 더 작은 스케일 사용 (모든 내용이 보이도록)
    let targetZoom = Math.min(scaleX, scaleY);
    
    // 100% 이상 확대하지 않음
    targetZoom = Math.min(targetZoom, 1);
    
    // 최소 줌 제한 제거 - 필요한 만큼 축소
    canvasZoom = Math.max(0.01, targetZoom); // 1%까지 축소 가능
    
    // 콘텐츠를 중앙에 배치
    canvasPanX = (viewportWidth - contentWidth * canvasZoom) / 2 + padding * canvasZoom - minX * canvasZoom;
    canvasPanY = (viewportHeight - contentHeight * canvasZoom) / 2 + padding * canvasZoom - minY * canvasZoom;
    
    applyCanvasTransform(true); // Fit all 후 저장
}

/**
 * Canvas 변환 적용
 */
function applyCanvasTransform(shouldSave: boolean = false): void {
    const canvasContent = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!canvasContent) return;
    
    canvasContent.setAttribute('transform', 
        `translate(${canvasPanX}, ${canvasPanY}) scale(${canvasZoom})`);
    
    // 명시적으로 저장이 필요한 경우에만 저장
    if (shouldSave) {
        scheduleSaveCanvasData();
    }
}

/**
 * 새 노트 추가 (Task 선택 모달 표시)
 */
function addNewNote(): void {
    showTaskSelectionModal();
}

/**
 * Task 선택 모달 표시
 */
function showTaskSelectionModal(): void {
    const modal = document.getElementById('taskSelectionModal') as HTMLElement;
    const taskList = document.getElementById('taskSelectionList') as HTMLElement;
    const searchInput = document.getElementById('taskSearchInput') as HTMLInputElement;
    
    if (!modal || !taskList) return;
    
    // 검색 입력 초기화
    if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
    }
    
    // 전체 작업 표시
    displayFilteredTasks(tasks);
    
    modal.style.display = 'flex';
}

/**
 * 필터링된 작업 표시
 */
function displayFilteredTasks(filteredTasks: Task[], searchQuery: string = ''): void {
    const taskList = document.getElementById('taskSelectionList') as HTMLElement;
    if (!taskList) return;
    
    taskList.innerHTML = '';
    
    if (filteredTasks.length === 0) {
        // 검색 결과 없음 메시지
        const noResultsDiv = document.createElement('div');
        noResultsDiv.className = 'no-results-message';
        noResultsDiv.innerHTML = `
            <svg viewBox="0 0 16 16" fill="currentColor">
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/>
            </svg>
            <div>"${searchQuery}"에 대한 검색 결과가 없습니다.</div>
        `;
        taskList.appendChild(noResultsDiv);
        return;
    }
    
    filteredTasks.forEach(task => {
        const taskItem = document.createElement('div');
        taskItem.className = `task-selection-item${task.isGroup ? ' group' : ''}`;
        taskItem.setAttribute('data-task-id', task.id);
        
        const titleDiv = document.createElement('div');
        titleDiv.className = 'task-item-title';
        titleDiv.innerHTML = highlightSearchTerm(task.name, searchQuery);
        
        const descDiv = document.createElement('div');
        if (task.description && task.description.trim()) {
            descDiv.className = 'task-item-description';
            descDiv.innerHTML = highlightSearchTerm(task.description, searchQuery);
        } else {
            descDiv.className = 'task-item-no-description';
            descDiv.textContent = '설명 없음';
        }
        
        taskItem.appendChild(titleDiv);
        taskItem.appendChild(descDiv);
        
        taskItem.addEventListener('click', () => {
            createNoteFromTask(task);
            hideTaskSelectionModal();
        });
        
        taskList.appendChild(taskItem);
    });
}

/**
 * 검색어 하이라이트
 */
function highlightSearchTerm(text: string, searchTerm: string): string {
    if (!searchTerm) return text;
    
    const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedSearchTerm})`, 'gi');
    return text.replace(regex, '<span class="search-highlight">$1</span>');
}

/**
 * Task 검색 필터링
 */
function filterTasks(searchQuery: string): Task[] {
    const query = searchQuery.toLowerCase().trim();
    
    if (!query) return tasks;
    
    // 한글 초성 검색을 위한 패턴
    const choSearchPattern = createChoSearchPattern(query);
    
    return tasks.filter(task => {
        // 일반 검색
        const nameMatch = task.name.toLowerCase().includes(query);
        const descriptionMatch = task.description ? 
            task.description.toLowerCase().includes(query) : false;
        
        // 초성 검색 (한글인 경우)
        const nameChoMatch = choSearchPattern ? 
            matchKoreanCho(task.name, choSearchPattern) : false;
        const descriptionChoMatch = task.description && choSearchPattern ? 
            matchKoreanCho(task.description, choSearchPattern) : false;
        
        return nameMatch || descriptionMatch || nameChoMatch || descriptionChoMatch;
    });
}

/**
 * 한글 초성 검색 패턴 생성
 */
function createChoSearchPattern(query: string): string | null {
    const cho = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
    
    // 쿼리가 초성으로만 이루어져 있는지 확인
    const isChoQuery = query.split('').every(char => cho.includes(char));
    
    if (!isChoQuery) return null;
    
    return query;
}

/**
 * 한글 초성 매칭
 */
function matchKoreanCho(text: string, choPattern: string): boolean {
    const cho = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
    
    const textCho = text.split('').map(char => {
        const code = char.charCodeAt(0);
        if (code >= 0xAC00 && code <= 0xD7A3) {
            // 한글 유니코드 범위
            const choIndex = Math.floor((code - 0xAC00) / 588);
            return cho[choIndex];
        }
        return char;
    }).join('');
    
    return textCho.includes(choPattern);
}

/**
 * Task 선택 모달 숨기기
 */
function hideTaskSelectionModal(): void {
    const modal = document.getElementById('taskSelectionModal') as HTMLElement;
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Task로부터 노트 생성
 */
async function createNoteFromTask(task: Task): Promise<void> {
    // 고유한 노트 ID 생성 (타임스탬프 + 랜덤 문자열)
    const noteId = `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const newNote: CanvasNote = {
        id: noteId,  // 고유한 ID 사용
        taskId: task.id,  // 작업 ID는 연결 정보로만 사용
        title: task.name,
        content: task.description || '',
        x: 200 + canvasNotes.length * 50,
        y: 200 + canvasNotes.length * 50,
        width: 200,
        height: 120,
        scrollOffset: 0,
        color: task.color,
        createdAt: new Date().toISOString()
    };
    
    // 새 노트 추가 (동일 작업에 대해 여러 노트 생성 가능)
    canvasNotes.push(newNote);
    selectedNote = newNote;
    
    // IndexedDB에 저장
    try {
        await canvasStorage.saveNote(newNote);
    } catch (error) {
        console.error('새 노트 저장 실패:', error);
    }
    
    renderCanvas();
}

/**
 * 크기 조정 시작 핸들러
 */
function handleResizeStart(e: MouseEvent, note: CanvasNote): void {
    e.stopPropagation();
    
    selectedNote = note;
    isResizing = true;
    isDragging = false;
    
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    resizeStartX = e.clientX;
    resizeStartY = e.clientY;
}

/**
 * 노트 스크롤 핸들러
 */
function handleNoteScroll(e: WheelEvent, note: CanvasNote): void {
    e.preventDefault();
    e.stopPropagation();
    
    // 일반 스크롤 (수직만 지원)
    // 스크롤 오프셋 초기화
    if (!note.scrollOffset) {
        note.scrollOffset = 0;
    }
    
    // 스크롤 방향에 따른 오프셋 조정
    const scrollDelta = e.deltaY > 0 ? -20 : 20;
    note.scrollOffset += scrollDelta;
    
    // 실제 콘텐츠 높이 계산 (마크다운 렌더링 고려)
    const totalContentHeight = calculateNoteContentHeight(note);
    const visibleHeight = note.height - 36; // 상하 패딩 고려 (18px * 2)
    
    // 스크롤 가능한 최대값
    const maxScroll = Math.max(0, totalContentHeight - visibleHeight);
    
    // 스크롤 범위 제한: 0에서 -maxScroll까지
    note.scrollOffset = Math.max(-maxScroll, Math.min(0, note.scrollOffset));
    
    // 변경사항 저장 (디바운스 처리)
    scheduleSaveCanvasData();
    
    // 노트 다시 렌더링
    renderCanvas();
}

/**
 * 노트 콘텐츠의 실제 너비 계산
 */
function calculateNoteContentWidth(note: CanvasNote): number {
    const contentLines = note.content.split('\n');
    const padding = 12;
    let maxWidth = 0;
    
    contentLines.forEach((line) => {
        // 각 줄의 대략적인 너비 계산 (문자당 8픽셀)
        const lineWidth = line.length * 8 + padding * 2;
        maxWidth = Math.max(maxWidth, lineWidth);
    });
    
    return maxWidth;
}

/**
 * 노트 콘텐츠의 실제 높이 계산
 */
function calculateNoteContentHeight(note: CanvasNote): number {
    const contentLines = note.content.split('\n');
    const lineHeight = 16;
    const padding = 12;
    let totalHeight = 0;
    
    contentLines.forEach((line) => {
        // 이미지 체크
        const imageMatch = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
        if (imageMatch) {
            const imageWidth = note.width - padding * 2;
            const imageHeight = Math.floor(imageWidth * 0.75);
            totalHeight += imageHeight + lineHeight; // 이미지 + 여백
        } else {
            // YouTube 링크 체크
            const trimmedLine = line.trim();
            const youtubeVideoId = parseYouTubeUrl(trimmedLine);
            if (youtubeVideoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
                const videoWidth = note.width - padding * 2;
                const videoHeight = Math.floor(videoWidth * 0.5625); // 16:9 비율
                totalHeight += videoHeight + lineHeight; // 비디오 + 여백
            } else {
                // 텍스트 줄 계산 (줄바꿈 고려)
                const maxChars = Math.floor((note.width - padding * 2) / 8);
                const wrappedLines = Math.ceil(line.length / maxChars) || 1;
                totalHeight += wrappedLines * lineHeight;
            }
        }
    });
    
    return totalHeight;
}

/**
 * 노트 삭제
 */
async function deleteNote(noteId: string): Promise<void> {
    canvasNotes = canvasNotes.filter(note => note.id !== noteId);
    canvasConnections = canvasConnections.filter(
        conn => conn.sourceId !== noteId && conn.targetId !== noteId
    );
    
    if (selectedNote && selectedNote.id === noteId) {
        selectedNote = null;
    }
    
    // IndexedDB에서 삭제
    try {
        await canvasStorage.deleteNote(noteId);
        // 연결선도 업데이트
        await saveAllCanvasData();
    } catch (error) {
        console.error('노트 삭제 저장 실패:', error);
    }
    
    renderCanvas();
}

/**
 * 연결 생성
 */
async function createConnection(sourceId: string, targetId: string): Promise<void> {
    const existing = canvasConnections.find(
        conn => conn.sourceId === sourceId && conn.targetId === targetId
    );
    
    if (!existing) {
        const newConnection: CanvasConnection = { sourceId, targetId };
        canvasConnections.push(newConnection);
        
        // IndexedDB에 저장
        try {
            await canvasStorage.saveConnection(newConnection);
        } catch (error) {
            console.error('연결 저장 실패:', error);
        }
        
        renderCanvas();
    }
}

/**
 * 연결 삭제
 */
async function deleteConnection(sourceId: string, targetId: string): Promise<void> {
    canvasConnections = canvasConnections.filter(
        conn => !(conn.sourceId === sourceId && conn.targetId === targetId)
    );
    
    // IndexedDB에서 삭제
    try {
        await canvasStorage.deleteConnection(sourceId, targetId);
    } catch (error) {
        console.error('연결 삭제 저장 실패:', error);
    }
    
    renderCanvas();
}

/**
 * Canvas 데이터 저장 (디바운스)
 */
function scheduleSaveCanvasData(): void {
    if (saveStateTimeout) {
        clearTimeout(saveStateTimeout);
    }
    
    saveStateTimeout = window.setTimeout(() => {
        saveAllCanvasData();
    }, 300);
}

/**
 * 전체 Canvas 데이터 저장
 */
async function saveAllCanvasData(): Promise<void> {
    try {
        // 데이터 보호: 노트가 하나도 없고 이전에 데이터가 있었다면 저장하지 않음
        if (canvasNotes.length === 0) {
            const existingData = await canvasStorage.loadAllCanvasData();
            if (existingData.notes.length > 0) {
                console.warn('기존 데이터가 있는데 빈 배열로 저장하려고 시도. 저장 취소.');
                return;
            }
        }
        
        await canvasStorage.saveAllCanvasData(
            canvasNotes,
            canvasConnections,
            { zoom: canvasZoom, panX: canvasPanX, panY: canvasPanY }
        );
    } catch (error) {
        console.error('Canvas 데이터 저장 실패:', error);
    }
}

/**
 * Canvas 모달에서 마크다운 토글
 */
function toggleCanvasMarkdownPreview(isMarkdownMode: boolean): void {
    const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
    
    if (!textarea || !preview) return;
    
    if (!isMarkdownMode) {
        // 마크다운 모드로 전환
        const content = textarea.value || '';
        let html = '';
        
        if (typeof (window as any).marked !== 'undefined') {
            // 먼저 마크다운 파싱
            html = (window as any).marked.parse(content);
            
            // YouTube 링크를 임베드로 변환
            if (typeof convertYouTubeLinks === 'function') {
                html = convertYouTubeLinks(html);
            }
        }
        
        preview.innerHTML = html;
        textarea.style.display = 'none';
        preview.style.display = 'block';
        preview.focus();
    } else {
        // 편집 모드로 전환
        textarea.style.display = 'block';
        preview.style.display = 'none';
        textarea.focus();
    }
}

/**
 * Canvas 노트 편집 모달 열기
 */
function openCanvasNoteEditModal(note: CanvasNote): void {
    // 작업 찾기 (노트가 taskId를 가지고 있는 경우)
    const task = note.taskId ? tasks.find(t => t.id === note.taskId) : null;
    
    // 모달 요소 가져오기
    const modal = document.getElementById('taskEditModal') as HTMLElement;
    if (!modal) {
        console.error('#taskEditModal 요소를 찾을 수 없습니다!');
        return;
    }
    
    // 모달 제목 설정
    const modalTitle = document.getElementById('modalTitle') as HTMLElement;
    if (modalTitle) {
        modalTitle.textContent = 'Canvas 노트 편집';
    }
    
    // 입력 필드 설정
    const taskIdInput = document.getElementById('editTaskId') as HTMLInputElement;
    const nameInput = document.getElementById('editTaskName') as HTMLInputElement;
    const descInput = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    const colorInput = document.getElementById('editTaskColor') as HTMLInputElement;
    const taskDatesGroup = document.getElementById('editTaskDatesGroup') as HTMLElement;
    const taskEndGroup = document.getElementById('editTaskEndGroup') as HTMLElement;
    
    // Canvas 노트용 고유 ID 설정 (taskId가 아닌 note.id 사용)
    if (taskIdInput) taskIdInput.value = note.taskId || '';
    if (nameInput) nameInput.value = note.title;
    if (descInput) descInput.value = note.content;
    if (colorInput) colorInput.value = note.color || task?.color || '#4285f4';
    
    // 날짜 필드 숨기기 (Canvas 노트는 날짜가 없음)
    if (taskDatesGroup) taskDatesGroup.style.display = 'none';
    if (taskEndGroup) taskEndGroup.style.display = 'none';
    
    // 색상 프리뷰 업데이트
    const colorPreview = document.getElementById('colorPreview') as HTMLElement;
    if (colorPreview) {
        colorPreview.style.backgroundColor = task?.color || '#4285f4';
    }
    
    // 색상 변경 이벤트 핸들러
    if (colorInput) {
        colorInput.oninput = function() {
            if (colorPreview) {
                colorPreview.style.backgroundColor = (this as HTMLInputElement).value;
            }
        };
    }
    
    // 마크다운 프리뷰 초기화 및 업데이트 함수
    const updateCanvasMarkdownPreview = () => {
        const markdownPreview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
        if (markdownPreview && descInput) {
            if (typeof (window as any).marked !== 'undefined') {
                let html = (window as any).marked.parse(descInput.value || '');
                
                // YouTube 링크를 임베드로 변환
                if (typeof convertYouTubeLinks === 'function') {
                    html = convertYouTubeLinks(html);
                }
                
                markdownPreview.innerHTML = html;
            }
        }
    };
    
    // 초기 프리뷰 업데이트
    updateCanvasMarkdownPreview();
    
    // 텍스트 변경 시 프리뷰 업데이트 (마크다운 모드일 때만)
    if (descInput) {
        descInput.addEventListener('input', () => {
            const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            if (preview && preview.style.display !== 'none') {
                updateCanvasMarkdownPreview();
            }
        });
    }
    
    // 저장 버튼 이벤트 핸들러 - Canvas 노트 전용
    const saveBtn = document.getElementById('modalSaveBtn') as HTMLButtonElement;
    if (saveBtn) {
        // 기존 이벤트 리스너 제거하고 새로 설정
        const newSaveBtn = saveBtn.cloneNode(true) as HTMLButtonElement;
        saveBtn.parentNode?.replaceChild(newSaveBtn, saveBtn);
        
        // Canvas 노트 전용 저장 함수
        newSaveBtn.onclick = async (e) => {
            e.preventDefault();
            e.stopPropagation();
            saveCanvasNoteFromModal(note);
        };
    }
    
    // 마크다운 토글 버튼 이벤트 설정
    const markdownToggleBtn = document.getElementById('markdownToggleBtn') as HTMLButtonElement;
    let isMarkdownMode = false;
    
    if (markdownToggleBtn) {
        markdownToggleBtn.onclick = () => {
            toggleCanvasMarkdownPreview(isMarkdownMode);
            isMarkdownMode = !isMarkdownMode;
        };
    }
    
    // 키보드 단축키 이벤트 핸들러
    const handleCanvasModalKeydown = async (e: KeyboardEvent) => {
        // ESC: 저장 후 닫기
        if (e.key === 'Escape') {
            e.preventDefault();
            saveCanvasNoteFromModal(note);
            modal.style.display = 'none';
            
            // 이벤트 리스너 제거
            document.removeEventListener('keydown', handleCanvasModalKeydown, true);
        }
        
        // Ctrl+E: 마크다운 토글
        if (e.ctrlKey && e.key.toLowerCase() === 'e') {
            e.preventDefault();
            toggleCanvasMarkdownPreview(isMarkdownMode);
            isMarkdownMode = !isMarkdownMode;
        }
        
        // Ctrl+S: 저장
        if (e.ctrlKey && e.key.toLowerCase() === 's') {
            e.preventDefault();
            saveCanvasNoteFromModal(note);
            
            // 저장 알림 표시
            if (typeof showNotification === 'function') {
                showNotification('저장되었습니다!', 'success');
            }
        }
    };
    
    // 키보드 이벤트 리스너 추가
    document.addEventListener('keydown', handleCanvasModalKeydown, true);
    
    // 모달 닫기 버튼들에 Canvas 전용 이벤트 리스너 설정
    const closeBtn = document.getElementById('modalCloseBtn') as HTMLButtonElement;
    const cancelBtn = document.getElementById('modalCancelBtn') as HTMLButtonElement;
    
    if (closeBtn) {
        const newCloseBtn = closeBtn.cloneNode(true) as HTMLButtonElement;
        closeBtn.parentNode?.replaceChild(newCloseBtn, closeBtn);
        newCloseBtn.onclick = () => {
            modal.style.display = 'none';
            document.removeEventListener('keydown', handleCanvasModalKeydown, true);
            // 마크다운 모드 초기화
            const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
            const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            if (textarea) textarea.style.display = 'block';
            if (preview) preview.style.display = 'none';
        };
    }
    
    if (cancelBtn) {
        const newCancelBtn = cancelBtn.cloneNode(true) as HTMLButtonElement;
        cancelBtn.parentNode?.replaceChild(newCancelBtn, cancelBtn);
        newCancelBtn.onclick = () => {
            modal.style.display = 'none';
            document.removeEventListener('keydown', handleCanvasModalKeydown, true);
            // 마크다운 모드 초기화
            const textarea = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
            const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
            if (textarea) textarea.style.display = 'block';
            if (preview) preview.style.display = 'none';
        };
    }
    
    // 모달 표시
    modal.style.display = 'flex';
    
    // 색상 팔레트 렌더링
    if (typeof colorManager !== 'undefined' && colorManager.renderColorPalette) {
        colorManager.renderColorPalette();
    }
    
    // 마크다운 토글 초기화
    if (typeof initMarkdownToggle === 'function' && markdownToggleBtn && descInput) {
        const preview = document.getElementById('editTaskDescriptionPreview') as HTMLElement;
        if (preview) {
            initMarkdownToggle(descInput, preview, markdownToggleBtn);
            
            // 저장된 편집 모드 상태 복원
            const savedEditMode = localStorage.getItem('noteEditMode');
            if (savedEditMode === 'preview') {
                toggleCanvasMarkdownPreview(false);
                isMarkdownMode = true;
            }
        }
    }
    
    // 이름 입력 필드에 포커스
    if (nameInput) nameInput.focus();
}

/**
 * 모달에서 Canvas 노트 저장
 */
function saveCanvasNoteFromModal(note: CanvasNote): void {
    const nameInput = document.getElementById('editTaskName') as HTMLInputElement;
    const descInput = document.getElementById('editTaskDescription') as HTMLTextAreaElement;
    const colorInput = document.getElementById('editTaskColor') as HTMLInputElement;
    
    if (!nameInput || !descInput) {
        console.error('입력 필드를 찾을 수 없습니다');
        return;
    }
    
    // 노트 업데이트
    const oldTitle = note.title;
    const oldContent = note.content;
    
    note.title = nameInput.value.trim() || '제목 없음';
    note.content = descInput.value || '';
    note.updatedAt = new Date().toISOString();
    
    // 색상 업데이트
    if (colorInput) {
        note.color = colorInput.value;
    }
    
    // 연관된 작업도 업데이트 (노트에 taskId가 있고, 실제로 그 task가 존재하는 경우에만)
    if (note.taskId) {
        const task = tasks.find(t => t.id === note.taskId);
        if (task) {
            // 해당 task만 업데이트 (다른 task는 건드리지 않음)
            task.name = note.title;
            task.description = note.content;
            
            if (colorInput) {
                task.color = colorInput.value;
            }
            
            // 작업 목록 저장
            if (typeof saveTasksOrder === 'function') {
                saveTasksOrder();
            }
            
            // Gantt 차트 다시 렌더링
            if (typeof renderGantt === 'function' && currentView === 'gantt') {
                renderGantt();
            }
            
            console.log(`Canvas 노트와 연결된 작업 업데이트: ${task.id} - ${task.name}`);
        } else {
            console.warn(`Canvas 노트의 taskId(${note.taskId})에 해당하는 작업을 찾을 수 없습니다.`);
        }
    }
    
    // Canvas 다시 렌더링
    renderCanvas();
    
    // Canvas 데이터 저장
    scheduleSaveCanvasData();
    
    // 성공 알림
    if (typeof showNotification === 'function') {
        showNotification('저장되었습니다!', 'success');
    }
    
    // 모달 닫기
    const modal = document.getElementById('taskEditModal') as HTMLElement;
    if (modal) modal.style.display = 'none';
    
    // 성공 알림
    if (typeof showNotification === 'function') {
        showNotification('노트가 수정되었습니다', 'success');
    }
}

/**
 * Canvas 데이터 백업
 */
async function backupCanvasData(): Promise<void> {
    try {
        const data = await canvasStorage.loadAllCanvasData();
        const backup = {
            timestamp: new Date().toISOString(),
            notes: data.notes,
            connections: data.connections,
            state: data.state
        };
        
        // localStorage에 백업 저장 (최대 5개 유지)
        const backups = JSON.parse(localStorage.getItem('canvasBackups') || '[]');
        backups.unshift(backup);
        if (backups.length > 5) {
            backups.pop();
        }
        localStorage.setItem('canvasBackups', JSON.stringify(backups));
        console.log('Canvas 데이터 백업 완료');
    } catch (error) {
        console.error('Canvas 데이터 백업 실패:', error);
    }
}

/**
 * Canvas 데이터 복구
 */
async function restoreCanvasData(index: number = 0): Promise<void> {
    try {
        const backups = JSON.parse(localStorage.getItem('canvasBackups') || '[]');
        if (backups.length > index) {
            const backup = backups[index];
            if (confirm(`${backup.timestamp}의 백업을 복구하시겠습니까?`)) {
                canvasNotes = backup.notes;
                canvasConnections = backup.connections;
                if (backup.state) {
                    canvasZoom = backup.state.zoom || 1;
                    canvasPanX = backup.state.panX || 0;
                    canvasPanY = backup.state.panY || 0;
                }
                
                await saveAllCanvasData();
                renderCanvas();
                alert('백업이 복구되었습니다.');
            }
        } else {
            alert('복구할 백업이 없습니다.');
        }
    } catch (error) {
        console.error('Canvas 데이터 복구 실패:', error);
        alert('백업 복구에 실패했습니다.');
    }
}

/* ===== 초기화 ===== */

/**
 * Canvas 모듈 초기화
 */
function initializeCanvasModule(): void {
    initializeViewToggle();
    
    // 정기적으로 백업 (5분마다)
    setInterval(backupCanvasData, 5 * 60 * 1000);
    
    // 초기 백업
    setTimeout(backupCanvasData, 1000);
}

// DOM 로드 시 초기화
document.addEventListener('DOMContentLoaded', initializeCanvasModule);

// 전역 스코프에 복구 함수 노출 (콘솔에서 사용 가능)
(window as any).restoreCanvasData = restoreCanvasData;

/* ===== Canvas 도구바 기능 구현 ===== */

let selectedCanvasElement: SVGElement | null = null;

/**
 * Canvas에 텍스트 추가
 */
async function addCanvasText(): Promise<void> {
    const svg = document.getElementById('canvasSvg') as unknown as SVGSVGElement;
    const content = document.getElementById('canvasContent') as unknown as SVGGElement;
    
    if (!svg || !content) return;
    
    // SVG 좌표계에서 중앙 위치 계산
    const rect = svg.getBoundingClientRect();
    const centerX = (rect.width / 2 - canvasPanX) / canvasZoom;
    const centerY = (rect.height / 2 - canvasPanY) / canvasZoom;
    
    // Canvas 요소 데이터 생성
    const newElement: CanvasElement = {
        id: `text_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'text',
        x: centerX,
        y: centerY,
        text: '새 텍스트',
        fontSize: 14,
        fontWeight: 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        fill: '#000000',
        createdAt: new Date().toISOString()
    };
    
    // 배열에 추가
    canvasElements.push(newElement);
    
    // PostgreSQL에 저장
    try {
        await postgresApi.saveCanvasElement(newElement);
    } catch (error) {
        console.error('텍스트 저장 실패:', error);
    }
    
    // 화면에 렌더링
    renderCanvasElement(newElement);
}

/**
 * Canvas에 도형 추가
 */
async function addCanvasShape(): Promise<void> {
    const svg = document.getElementById('canvasSvg') as unknown as SVGSVGElement;
    const content = document.getElementById('canvasContent') as unknown as SVGGElement;
    
    if (!svg || !content) return;
    
    // SVG 좌표계에서 중앙 위치 계산
    const rect = svg.getBoundingClientRect();
    const centerX = (rect.width / 2 - canvasPanX) / canvasZoom;
    const centerY = (rect.height / 2 - canvasPanY) / canvasZoom;
    
    // Canvas 요소 데이터 생성
    const newElement: CanvasElement = {
        id: `rect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'rect',
        x: centerX - 50,
        y: centerY - 30,
        width: 100,
        height: 60,
        fill: '#ffffff',
        stroke: '#000000',
        strokeWidth: 2,
        createdAt: new Date().toISOString()
    };
    
    // 배열에 추가
    canvasElements.push(newElement);
    
    // PostgreSQL에 저장
    try {
        await postgresApi.saveCanvasElement(newElement);
    } catch (error) {
        console.error('도형 저장 실패:', error);
    }
    
    // 화면에 렌더링
    renderCanvasElement(newElement);
}

/**
 * Canvas 요소 선택
 */
function selectCanvasElement(element: SVGElement): void {
    // 이전 선택 해제
    if (selectedCanvasElement) {
        selectedCanvasElement.classList.remove('selected');
    }
    
    selectedCanvasElement = element;
    element.classList.add('selected');
    
    // 선택된 요소의 스타일 정보 도구바에 반영
    if (element.tagName === 'text') {
        const fontSize = element.getAttribute('font-size') || '14';
        const color = element.getAttribute('fill') || '#000000';
        
        const fontSizeInput = document.getElementById('canvasFontSize') as HTMLInputElement;
        const colorInput = document.getElementById('canvasTextColor') as HTMLInputElement;
        
        if (fontSizeInput) fontSizeInput.value = fontSize;
        if (colorInput) colorInput.value = color;
    }
}

/**
 * 텍스트 편집
 */
async function editCanvasText(textElement: SVGTextElement): Promise<void> {
    const elementId = textElement.getAttribute('data-element-id');
    if (!elementId) return;
    
    // 현재 텍스트 가져오기 (tspan 요소들도 고려)
    let currentText = '';
    if (textElement.children.length > 0) {
        // tspan 요소들이 있는 경우
        const tspans = textElement.querySelectorAll('tspan');
        currentText = Array.from(tspans).map(tspan => tspan.textContent || '').join('\n');
    } else {
        // 단일 텍스트인 경우
        currentText = textElement.textContent || '';
    }
    
    // 텍스트 편집용 모달 생성
    const modal = document.createElement('div');
    modal.className = 'canvas-text-edit-modal';
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 30px;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.12);
        z-index: 10000;
        min-width: 500px;
        max-width: 90vw;
        box-sizing: border-box;
    `;
    
    modal.innerHTML = `
        <h3 style="
            margin: 0 0 20px 0;
            font-size: 18px;
            font-weight: 600;
            color: #333;
        ">텍스트 편집</h3>
        <textarea id="canvasTextEditArea" style="
            width: 100%;
            min-height: 200px;
            max-height: 60vh;
            padding: 12px;
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            font-family: 'Noto Sans KR', sans-serif;
            font-size: 14px;
            line-height: 1.5;
            resize: vertical;
            outline: none;
            transition: border-color 0.2s;
            box-sizing: border-box;
        "></textarea>
        <div style="
            margin-top: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        ">
            <span style="
                font-size: 12px;
                color: #666;
            ">Ctrl+Enter 또는 ESC로 저장</span>
            <div>
                <button id="canvasTextCancelBtn" style="
                    padding: 10px 20px;
                    margin-right: 10px;
                    border: 2px solid #e0e0e0;
                    background: white;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                ">취소</button>
                <button id="canvasTextSaveBtn" style="
                    padding: 10px 20px;
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                ">저장</button>
            </div>
        </div>
    `;
    
    // 오버레이 생성
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        z-index: 9999;
    `;
    
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    
    // 텍스트 영역에 포커스
    const textarea = document.getElementById('canvasTextEditArea') as HTMLTextAreaElement;
    const cancelBtn = document.getElementById('canvasTextCancelBtn') as HTMLButtonElement;
    const saveBtn = document.getElementById('canvasTextSaveBtn') as HTMLButtonElement;
    
    // 텍스트 값 설정 (HTML 엔티티 문제 해결)
    textarea.value = currentText;
    
    textarea.focus();
    textarea.select();
    
    // 텍스트 영역 포커스 스타일
    textarea.addEventListener('focus', () => {
        textarea.style.borderColor = '#4CAF50';
    });
    
    textarea.addEventListener('blur', () => {
        textarea.style.borderColor = '#e0e0e0';
    });
    
    // 버튼 hover 효과
    cancelBtn.addEventListener('mouseenter', () => {
        cancelBtn.style.background = '#f5f5f5';
        cancelBtn.style.borderColor = '#ccc';
    });
    
    cancelBtn.addEventListener('mouseleave', () => {
        cancelBtn.style.background = 'white';
        cancelBtn.style.borderColor = '#e0e0e0';
    });
    
    saveBtn.addEventListener('mouseenter', () => {
        saveBtn.style.background = '#45a049';
    });
    
    saveBtn.addEventListener('mouseleave', () => {
        saveBtn.style.background = '#4CAF50';
    });
    
    // 저장 함수
    const saveText = async () => {
        const newText = textarea.value; // trim() 제거 - 공백 유지
        
        // SVG text 요소는 여러 줄을 tspan으로 처리해야 함
        const lines = newText.split('\n');
        
        // 기존 내용 제거
        while (textElement.firstChild) {
            textElement.removeChild(textElement.firstChild);
        }
        
        // xml:space 속성 확인 및 추가 (공백 유지)
        if (!textElement.hasAttribute('xml:space')) {
            textElement.setAttribute('xml:space', 'preserve');
        }
        
        // 여러 줄 텍스트 추가
        if (lines.length === 1) {
            textElement.textContent = lines[0];
        } else {
            const x = textElement.getAttribute('x') || '0';
            const fontSize = parseInt(textElement.getAttribute('font-size') || '14');
            
            lines.forEach((line, index) => {
                const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
                tspan.setAttribute('x', x);
                tspan.setAttribute('dy', index === 0 ? '0' : `${fontSize * 1.2}`);
                tspan.setAttribute('xml:space', 'preserve'); // 공백 유지
                tspan.textContent = line || ' '; // 빈 줄도 표시
                textElement.appendChild(tspan);
            });
        }
        
        // Canvas 요소 데이터 업데이트
        const canvasElement = canvasElements.find(el => el.id === elementId);
        if (canvasElement && canvasElement.type === 'text') {
            canvasElement.text = newText;
            
            // PostgreSQL에 업데이트 저장
            try {
                await postgresApi.updateCanvasElement(canvasElement);
                console.log('텍스트 업데이트 저장됨');
            } catch (error) {
                console.error('텍스트 업데이트 실패:', error);
            }
        }
        
        // 모달 닫기
        document.body.removeChild(modal);
        document.body.removeChild(overlay);
    };
    
    // 이벤트 리스너
    document.getElementById('canvasTextSaveBtn')?.addEventListener('click', saveText);
    document.getElementById('canvasTextCancelBtn')?.addEventListener('click', () => {
        document.body.removeChild(modal);
        document.body.removeChild(overlay);
    });
    
    // Enter+Ctrl/Cmd로 저장, ESC로도 저장
    textarea.addEventListener('keydown', (e) => {
        // 스페이스바 입력 시 이벤트 전파 중지 (Canvas 패닝 방지)
        if (e.key === ' ') {
            e.stopPropagation();
            return; // 스페이스바는 정상적으로 입력되도록 함
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            saveText();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            saveText(); // ESC 키도 저장 후 닫기
        }
    });
}

/**
 * 텍스트 스타일 토글
 */
async function toggleTextStyle(style: 'bold' | 'italic' | 'underline'): Promise<void> {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== 'text') return;
    
    const textElement = selectedCanvasElement as SVGTextElement;
    const elementId = textElement.getAttribute('data-element-id');
    if (!elementId) return;
    
    const canvasElement = canvasElements.find(el => el.id === elementId);
    if (!canvasElement || canvasElement.type !== 'text') return;
    
    switch (style) {
        case 'bold':
            const currentWeight = textElement.getAttribute('font-weight');
            const newWeight = currentWeight === 'bold' ? 'normal' : 'bold';
            textElement.setAttribute('font-weight', newWeight);
            canvasElement.fontWeight = newWeight as 'normal' | 'bold';
            break;
        case 'italic':
            const currentStyle = textElement.getAttribute('font-style');
            const newStyle = currentStyle === 'italic' ? 'normal' : 'italic';
            textElement.setAttribute('font-style', newStyle);
            canvasElement.fontStyle = newStyle as 'normal' | 'italic';
            break;
        case 'underline':
            const currentDecoration = textElement.getAttribute('text-decoration');
            const newDecoration = currentDecoration === 'underline' ? 'none' : 'underline';
            textElement.setAttribute('text-decoration', newDecoration);
            canvasElement.textDecoration = newDecoration as 'none' | 'underline';
            break;
    }
    
    // PostgreSQL에 업데이트 저장
    try {
        await postgresApi.updateCanvasElement(canvasElement);
    } catch (error) {
        console.error('텍스트 스타일 업데이트 실패:', error);
    }
}

/**
 * 선택된 텍스트 크기 업데이트
 */
async function updateSelectedTextSize(size: string): Promise<void> {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== 'text') return;
    
    selectedCanvasElement.setAttribute('font-size', size);
    
    // Canvas 요소 데이터 업데이트
    const elementId = selectedCanvasElement.getAttribute('data-element-id');
    if (elementId) {
        const canvasElement = canvasElements.find(el => el.id === elementId);
        if (canvasElement && canvasElement.type === 'text') {
            canvasElement.fontSize = parseInt(size);
            
            // PostgreSQL에 업데이트 저장
            try {
                await postgresApi.updateCanvasElement(canvasElement);
            } catch (error) {
                console.error('텍스트 크기 업데이트 실패:', error);
            }
        }
    }
}

/**
 * 선택된 텍스트 색상 업데이트
 */
async function updateSelectedTextColor(color: string): Promise<void> {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== 'text') return;
    
    selectedCanvasElement.setAttribute('fill', color);
    
    // Canvas 요소 데이터 업데이트
    const elementId = selectedCanvasElement.getAttribute('data-element-id');
    if (elementId) {
        const canvasElement = canvasElements.find(el => el.id === elementId);
        if (canvasElement && canvasElement.type === 'text') {
            canvasElement.fill = color;
            
            // PostgreSQL에 업데이트 저장
            try {
                await postgresApi.updateCanvasElement(canvasElement);
            } catch (error) {
                console.error('텍스트 색상 업데이트 실패:', error);
            }
        }
    }
}

/**
 * Canvas 요소를 드래그 가능하게 만들기
 */
function makeCanvasElementDraggable(element: SVGElement): void {
    let isDragging = false;
    let startX = 0, startY = 0;
    let originalX = 0, originalY = 0;
    let animationFrameId: number | null = null;
    
    // 초기 transform 설정
    if (!element.style.transform) {
        element.style.transform = 'translate(0, 0)';
    }
    
    const handleMouseDown = (e: MouseEvent) => {
        const target = e.target as SVGElement;
        
        // tspan을 클릭한 경우에도 드래그 가능하도록
        if (target !== element && (target.parentElement as unknown) !== element) return;
        
        // 크기 조정 중이면 드래그 비활성화
        if (element.getAttribute('data-resizing') === 'true') return;
        
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        
        // 현재 위치 저장
        if (element.tagName === 'text') {
            originalX = parseFloat(element.getAttribute('x') || '0');
            originalY = parseFloat(element.getAttribute('y') || '0');
        } else if (element.tagName === 'rect') {
            originalX = parseFloat(element.getAttribute('x') || '0');
            originalY = parseFloat(element.getAttribute('y') || '0');
        }
        
        // 드래그 중 선택 방지
        element.style.userSelect = 'none';
        element.style.cursor = 'grabbing';
        
        // 다른 요소들 위로 올리기
        element.style.zIndex = '1000';
        
        // 드래그 클래스 추가
        element.classList.add('dragging');
        
        e.preventDefault();
        e.stopPropagation();
    };
    
    const updatePosition = (clientX: number, clientY: number) => {
        if (!isDragging) return;
        
        const dx = (clientX - startX) / canvasZoom;
        const dy = (clientY - startY) / canvasZoom;
        
        // transform을 사용하여 빠르게 이동
        element.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    
    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;
        
        e.preventDefault();
        
        // 애니메이션 프레임 취소
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
        
        // 새 애니메이션 프레임 요청
        animationFrameId = requestAnimationFrame(() => {
            updatePosition(e.clientX, e.clientY);
        });
    };
    
    const handleMouseUp = async (e: MouseEvent) => {
        if (!isDragging) return;
        
        isDragging = false;
        
        // 애니메이션 프레임 취소
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        
        // 최종 위치 계산
        const dx = (e.clientX - startX) / canvasZoom;
        const dy = (e.clientY - startY) / canvasZoom;
        const finalX = originalX + dx;
        const finalY = originalY + dy;
        
        // transform 제거하고 실제 위치 설정
        element.style.transform = 'translate(0, 0)';
        if (element.tagName === 'text') {
            element.setAttribute('x', finalX.toString());
            element.setAttribute('y', finalY.toString());
            
            // tspan 요소들의 x 속성도 업데이트
            const tspans = element.querySelectorAll('tspan');
            tspans.forEach(tspan => {
                tspan.setAttribute('x', finalX.toString());
            });
        } else if (element.tagName === 'rect') {
            element.setAttribute('x', finalX.toString());
            element.setAttribute('y', finalY.toString());
        }
        
        // 스타일 복원
        element.style.userSelect = '';
        element.style.cursor = 'move';
        element.style.zIndex = '';
        
        // 드래그 클래스 제거
        element.classList.remove('dragging');
        
        // Canvas 요소 데이터 업데이트 (비동기로 처리)
        const elementId = element.getAttribute('data-element-id');
        if (elementId) {
            const canvasElement = canvasElements.find(el => el.id === elementId);
            if (canvasElement) {
                canvasElement.x = finalX;
                canvasElement.y = finalY;
                
                // 백그라운드에서 저장
                postgresApi.updateCanvasElement(canvasElement).catch(error => {
                    console.error('요소 위치 업데이트 실패:', error);
                });
            }
        }
    };
    
    element.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
}

/**
 * Canvas 요소를 크기 조정 가능하게 만들기
 */
function makeCanvasElementResizable(element: SVGElement): void {
    if (element.tagName !== 'rect') return;
    
    let isResizing = false;
    let startX = 0, startY = 0;
    let startWidth = 0, startHeight = 0;
    let originalX = 0, originalY = 0;
    
    const handleMouseDown = (e: MouseEvent) => {
        const rect = element.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 우하단 모서리 근처에서만 크기 조정
        if (x > rect.width - 10 && y > rect.height - 10) {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = parseFloat(element.getAttribute('width') || '0');
            startHeight = parseFloat(element.getAttribute('height') || '0');
            // 원래 위치 저장
            originalX = parseFloat(element.getAttribute('x') || '0');
            originalY = parseFloat(element.getAttribute('y') || '0');
            
            // 크기 조정 중임을 표시
            element.setAttribute('data-resizing', 'true');
            
            e.stopPropagation();
            e.preventDefault();
        }
    };
    
    const handleMouseMove = (e: MouseEvent) => {
        if (!isResizing) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        const dx = (e.clientX - startX) / canvasZoom;
        const dy = (e.clientY - startY) / canvasZoom;
        
        const newWidth = Math.max(20, startWidth + dx);
        const newHeight = Math.max(20, startHeight + dy);
        
        // 크기만 변경하고 위치는 유지
        element.setAttribute('width', newWidth.toString());
        element.setAttribute('height', newHeight.toString());
        // 위치가 변경되지 않도록 명시적으로 설정
        element.setAttribute('x', originalX.toString());
        element.setAttribute('y', originalY.toString());
    };
    
    const handleMouseUp = async () => {
        if (isResizing) {
            isResizing = false;
            
            // 크기 조정 중임을 해제
            element.removeAttribute('data-resizing');
            
            // Canvas 요소 데이터 업데이트 및 저장
            const elementId = element.getAttribute('data-element-id');
            if (elementId) {
                const canvasElement = canvasElements.find(el => el.id === elementId);
                if (canvasElement && canvasElement.type === 'rect') {
                    canvasElement.width = parseFloat(element.getAttribute('width') || '0');
                    canvasElement.height = parseFloat(element.getAttribute('height') || '0');
                    // 위치는 변경하지 않음
                    canvasElement.x = originalX;
                    canvasElement.y = originalY;
                    
                    // PostgreSQL에 업데이트 저장
                    try {
                        await postgresApi.updateCanvasElement(canvasElement);
                        console.log('도형 크기 업데이트 저장됨');
                    } catch (error) {
                        console.error('도형 크기 업데이트 실패:', error);
                    }
                }
            }
        }
    };
    
    element.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    // 마우스 커서 변경
    element.addEventListener('mousemove', (e) => {
        const rect = element.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (x > rect.width - 10 && y > rect.height - 10) {
            element.style.cursor = 'nwse-resize';
        } else {
            element.style.cursor = 'move';
        }
    });
}

/**
 * Canvas 요소를 화면에 렌더링
 */
function renderCanvasElement(element: CanvasElement): void {
    const content = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!content) return;
    
    // 이미 존재하는 요소인지 확인
    const existingElement = content.querySelector(`[data-element-id="${element.id}"]`) as SVGElement;
    if (existingElement) {
        // 이미 존재하면 위치만 업데이트
        if (existingElement.tagName === 'text') {
            existingElement.setAttribute('x', element.x.toString());
            existingElement.setAttribute('y', element.y.toString());
            existingElement.textContent = element.text || '';
        } else if (existingElement.tagName === 'rect') {
            existingElement.setAttribute('x', element.x.toString());
            existingElement.setAttribute('y', element.y.toString());
            existingElement.setAttribute('width', (element.width || 100).toString());
            existingElement.setAttribute('height', (element.height || 60).toString());
        }
        return;
    }
    
    let svgElement: SVGElement;
    
    switch (element.type) {
        case 'text':
            svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            svgElement.setAttribute('x', element.x.toString());
            svgElement.setAttribute('y', element.y.toString());
            svgElement.setAttribute('font-size', (element.fontSize || 14).toString());
            svgElement.setAttribute('fill', element.fill || '#000000');
            svgElement.setAttribute('xml:space', 'preserve'); // 공백 유지
            if (element.fontWeight === 'bold') svgElement.setAttribute('font-weight', 'bold');
            if (element.fontStyle === 'italic') svgElement.setAttribute('font-style', 'italic');
            if (element.textDecoration === 'underline') svgElement.setAttribute('text-decoration', 'underline');
            svgElement.setAttribute('cursor', 'move');
            svgElement.classList.add('canvas-element', 'canvas-text');
            
            // 여러 줄 텍스트 처리
            const text = element.text || '';
            const lines = text.split('\n');
            
            if (lines.length === 1) {
                svgElement.textContent = lines[0];
            } else {
                const fontSize = element.fontSize || 14;
                lines.forEach((line, index) => {
                    const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
                    tspan.setAttribute('x', element.x.toString());
                    tspan.setAttribute('dy', index === 0 ? '0' : `${fontSize * 1.2}`);
                    tspan.setAttribute('xml:space', 'preserve'); // 공백 유지
                    tspan.textContent = line || ' ';
                    svgElement.appendChild(tspan);
                });
            }
            break;
            
        case 'rect':
            svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            svgElement.setAttribute('x', element.x.toString());
            svgElement.setAttribute('y', element.y.toString());
            svgElement.setAttribute('width', (element.width || 100).toString());
            svgElement.setAttribute('height', (element.height || 60).toString());
            svgElement.setAttribute('fill', element.fill || '#ffffff');
            svgElement.setAttribute('stroke', element.stroke || '#000000');
            svgElement.setAttribute('stroke-width', (element.strokeWidth || 2).toString());
            svgElement.setAttribute('rx', '5');
            svgElement.setAttribute('cursor', 'move');
            svgElement.classList.add('canvas-element', 'canvas-shape');
            
            // 크기 조정 가능하게 만들기
            makeCanvasElementResizable(svgElement);
            break;
            
        default:
            return;
    }
    
    // 공통 속성 설정
    svgElement.setAttribute('data-element-id', element.id);
    svgElement.setAttribute('data-element-type', element.type);
    
    // 드래그 가능하게 만들기
    makeCanvasElementDraggable(svgElement);
    
    content.appendChild(svgElement);
}

/**
 * 모든 Canvas 요소 렌더링
 */
async function renderAllCanvasElements(): Promise<void> {
    const content = document.getElementById('canvasContent') as unknown as SVGGElement;
    if (!content) return;
    
    // 기존 요소들 제거 (노트와 연결선 제외)
    const elementsToRemove = content.querySelectorAll('[data-element-id]');
    elementsToRemove.forEach(el => el.remove());
    
    // 모든 요소 렌더링
    canvasElements.forEach(element => {
        renderCanvasElement(element);
    });
}

/**
 * Canvas 요소들을 PostgreSQL에서 로드
 */
async function loadCanvasElements(): Promise<void> {
    try {
        // PostgreSQL에서 모든 Canvas 요소 가져오기
        const elements = await postgresApi.getAllCanvasElements();
        canvasElements = elements;
        console.log(`Canvas 요소 ${elements.length}개 로드됨`);
    } catch (error) {
        console.error('Canvas 요소 로드 실패:', error);
        canvasElements = [];
    }
}

/**
 * Canvas 요소 삭제
 */
async function deleteCanvasElement(element: SVGElement): Promise<void> {
    const elementId = element.getAttribute('data-element-id');
    if (!elementId) return;
    
    // 화면에서 제거
    element.remove();
    
    // 배열에서 제거
    canvasElements = canvasElements.filter(el => el.id !== elementId);
    
    // 선택 해제
    if (selectedCanvasElement === element) {
        selectedCanvasElement = null;
    }
    
    // PostgreSQL에서 삭제
    try {
        await postgresApi.deleteCanvasElement(elementId);
        console.log(`Canvas 요소 삭제됨: ${elementId}`);
    } catch (error) {
        console.error('Canvas 요소 삭제 실패:', error);
    }
}

// 전역 노출 (다른 모듈에서 접근 가능)
if (typeof window !== 'undefined') {
    (window as any).renderCanvas = renderCanvas;
    (window as any).currentView = currentView;
}