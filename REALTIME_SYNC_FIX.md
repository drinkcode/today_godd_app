# 실시간 동기화 UI 렌더링 문제 해결

## 🐛 문제 상황

WebSocket 이벤트는 정상적으로 수신되고 데이터도 로드되지만, 화면에 표시된 UI가 갱신되지 않는 문제가 있었습니다.

### 콘솔 로그 상황
```javascript
[Phoenix receive] project:511d345c... task:created {task: {...}}
[RealtimeSync] 작업 생성됨: {...}
[RealtimeSync] handleTaskCreated 호출됨: ㅋㅋㅋ
[RealtimeSync] 데이터베이스에서 최신 데이터 로드 중...
=== 데이터 검증 시작 ===
로드된 전체 작업 수: 51
정리 후 유효한 작업 수: 51
=== 데이터 검증 종료 ===
[RealtimeSync] 데이터베이스에서 최신 데이터 로드 완료
// BUT: UI는 업데이트되지 않음!
```

## ✅ 해결 방법

### 1. 전역 변수 노출 문제
TypeScript 모듈에서 정의된 변수와 함수들이 전역 스코프에 노출되지 않아 모듈 간 통신이 제대로 이루어지지 않았습니다.

### 2. 적용된 수정 사항

#### **data.ts**
```typescript
// 파일 끝에 추가
if (typeof window !== 'undefined') {
    (window as any).tasks = tasks;
    (window as any).loadTasksOrder = loadTasksOrder;
    (window as any).saveTasksOrder = saveTasksOrder;
}
```

#### **render.ts**
```typescript
// 파일 끝에 추가
if (typeof window !== 'undefined') {
    (window as any).renderGantt = renderGantt;
}
```

#### **canvas.ts**
```typescript
// 파일 끝에 추가
if (typeof window !== 'undefined') {
    (window as any).renderCanvas = renderCanvas;
    (window as any).currentView = currentView;
}
```

#### **syncManager.ts**
```typescript
// reloadTasksFromServer 함수 수정
async function reloadTasksFromServer(): Promise<void> {
    try {
        console.log('[SyncManager] 서버에서 최신 데이터 로드 중...');

        if (typeof loadTasksOrder === 'function') {
            await loadTasksOrder();
            console.log('[SyncManager] 데이터 로드 완료, tasks 개수:', (window as any).tasks?.length);

            // 무조건 렌더링 (currentView 체크 제거)
            if (typeof renderGantt === 'function') {
                console.log('[SyncManager] Gantt 차트 렌더링 중...');
                renderGantt();
            }

            // Canvas도 렌더링이 필요한 경우
            if (typeof renderCanvas === 'function' && (window as any).currentView === 'canvas') {
                console.log('[SyncManager] Canvas 렌더링 중...');
                renderCanvas();
            }

            await validateDataSync();
        }
    } catch (error) {
        console.error('[SyncManager] 서버 데이터 로드 실패:', error);
    }
}

// 전역 함수로 노출
(window as any).initRealtimeSync = initRealtimeSync;
(window as any).broadcastTaskChange = broadcastTaskChange;
(window as any).handleTaskDeletion = handleTaskDeletion;
(window as any).syncTaskToCanvas = syncTaskToCanvas;
(window as any).notifyCanvasUpdate = notifyCanvasUpdate;
(window as any).validateDataSync = validateDataSync;
```

## 🧪 테스트 방법

### 1. 서버 재시작
```bash
# Ctrl+C로 서버 중지 후 다시 시작
mix phx.server
```

### 2. 브라우저 캐시 클리어
- 브라우저 개발자 도구 열기 (F12)
- Network 탭에서 "Disable cache" 체크
- 페이지 강제 새로고침 (Ctrl+Shift+R)

### 3. 실시간 동기화 테스트

#### 두 개의 브라우저 창 준비
1. 브라우저 A: http://localhost:4000
2. 브라우저 B: http://localhost:4000 (시크릿 모드 권장)

#### 동일한 프로젝트 선택
- 양쪽 브라우저에서 같은 프로젝트 ID 선택

#### 테스트 시나리오
1. **작업 추가 테스트**
   - 브라우저 A: 새 작업 추가 버튼 클릭
   - 브라우저 B: 자동으로 새 작업이 나타나는지 확인

2. **작업 수정 테스트**
   - 브라우저 A: 작업 이름이나 날짜 변경
   - 브라우저 B: 변경사항이 실시간으로 반영되는지 확인

3. **작업 삭제 테스트**
   - 브라우저 A: 작업 삭제
   - 브라우저 B: 작업이 자동으로 사라지는지 확인

### 4. 콘솔 로그 확인

정상 작동 시 다음과 같은 로그가 표시됩니다:

```javascript
[PhoenixSocket] Connection established
[PhoenixSocket] Joined project channel successfully
[SyncManager] 실시간 동기화 초기화 중... 511d345c-1fbf-4747-a622-346fd4ca8829
[SyncManager] 실시간 동기화 활성화됨

// 이벤트 수신 시
[SyncManager] 작업 생성 이벤트 수신: {task: {...}}
[SyncManager] 서버에서 최신 데이터 로드 중...
[SyncManager] 데이터 로드 완료, tasks 개수: 51
[SyncManager] Gantt 차트 렌더링 중...
// UI가 자동으로 업데이트됨!
```

## 🎯 핵심 변경사항

1. **전역 변수 노출**: 모든 핵심 변수와 함수를 window 객체에 노출
2. **명시적 렌더링 호출**: 데이터 로드 후 무조건 renderGantt() 호출
3. **디버그 로그 추가**: 각 단계별로 상세한 로그 출력

## 📝 추가 개선사항

향후 다음 사항들을 개선하면 더 좋을 것입니다:

1. **TypeScript 모듈 시스템 개선**
   - ES6 모듈 또는 AMD 모듈 시스템 도입
   - Webpack 또는 Rollup 같은 번들러 사용

2. **이벤트 시스템 개선**
   - 커스텀 이벤트 또는 이벤트 버스 패턴 도입
   - RxJS 같은 반응형 프로그래밍 라이브러리 활용

3. **성능 최적화**
   - 변경된 부분만 렌더링하는 Virtual DOM 패턴
   - 디바운싱/스로틀링 적용

---

*수정 일자: 2025년 11월 4일*