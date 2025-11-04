# 실시간 동기화 구현 가이드

## 📋 구현 완료 사항

json.godd.app API를 활용한 Phoenix WebSocket 실시간 동기화 기능이 구현되었습니다.

### 구현된 파일들

1. **`assets/ts/phoenix_socket.ts`** (새 파일)
   - Phoenix Socket 연결 관리
   - 프로젝트 채널 join/leave
   - 이벤트 송수신 처리

2. **`assets/ts/syncManager.ts`** (수정됨)
   - 실시간 동기화 초기화 함수 (`initRealtimeSync`)
   - WebSocket 이벤트 수신 핸들러
   - json.godd.app에서 데이터 리로드
   - 이벤트 브로드캐스트 함수

3. **`assets/ts/data.ts`** (수정됨)
   - `saveTasksOrder()` 함수에 브로드캐스트 추가

4. **`assets/ts/tasks.ts`** (수정됨)
   - `addTask()` 함수에 작업 생성 브로드캐스트 추가
   - `deleteTaskAndChildren()` 함수에 작업 삭제 브로드캐스트 추가

5. **`assets/ts/main.ts`** (수정됨)
   - 애플리케이션 초기화 시 실시간 동기화 시작

6. **`assets/ts/types.ts`** (수정됨)
   - 전역 함수 선언 추가

---

## 🚀 동작 방식

### 데이터 흐름

```
사용자 A가 작업 생성/수정/삭제
    ↓
1. json.godd.app API에 저장
    ↓
2. WebSocket으로 이벤트 브로드캐스트
    ↓
3. 다른 모든 사용자가 이벤트 수신
    ↓
4. json.godd.app에서 최신 데이터 fetch
    ↓
5. UI 자동 업데이트
```

### 지원되는 실시간 이벤트

- `task:created` - 새 작업 생성
- `task:updated` - 작업 수정
- `task:deleted` - 작업 삭제
- `tasks:reordered` - 작업 순서 변경
- `canvas:note:updated` - 캔버스 노트 수정
- `canvas:note:deleted` - 캔버스 노트 삭제

---

## 🧪 테스트 방법

### 1. 서버 시작

```bash
cd /c/Users/User/Documents/Dropbox/drinkcode/gantt/gantt_phoenix
mix phx.server
```

서버가 http://localhost:4000 에서 실행됩니다.

### 2. 다중 브라우저 테스트

1. **두 개의 브라우저 창 열기**
   - 브라우저 A: http://localhost:4000
   - 브라우저 B: http://localhost:4000 (시크릿/프라이빗 모드 권장)

2. **동일한 프로젝트 선택**
   - 양쪽 브라우저에서 동일한 프로젝트 선택
   - 프로젝트 매니저에서 같은 프로젝트 ID 입력

3. **실시간 동기화 테스트**

   **작업 생성 테스트:**
   - 브라우저 A에서 새 작업 추가
   - 브라우저 B에서 자동으로 나타나는지 확인

   **작업 수정 테스트:**
   - 브라우저 A에서 작업 이름/날짜 수정
   - 브라우저 B에서 자동으로 업데이트되는지 확인

   **작업 삭제 테스트:**
   - 브라우저 A에서 작업 삭제
   - 브라우저 B에서 자동으로 사라지는지 확인

   **작업 순서 변경 테스트:**
   - 브라우저 A에서 드래그 앤 드롭으로 순서 변경
   - 브라우저 B에서 순서가 자동 업데이트되는지 확인

### 3. 개발자 콘솔 모니터링

브라우저 개발자 도구 콘솔에서 다음 로그를 확인할 수 있습니다:

```javascript
// Socket 연결 상태
[PhoenixSocket] Connection established

// 채널 참여
[PhoenixSocket] Joined project channel successfully

// 이벤트 송신
[PhoenixSocket] Pushing event: task:create

// 이벤트 수신
[SyncManager] 작업 생성 이벤트 수신: {...}
[SyncManager] 서버에서 최신 데이터 로드 중...
```

---

## 🔍 디버깅

### WebSocket 연결 확인

1. 브라우저 개발자 도구 → Network 탭
2. WS 필터 선택
3. `socket` 연결 확인
4. Messages 탭에서 실시간 메시지 확인

### 문제 해결

**연결이 안 될 때:**
- Phoenix 서버가 실행 중인지 확인
- 브라우저 콘솔에서 에러 메시지 확인
- CORS 설정 확인 (`endpoint.ex`)

**이벤트가 전달되지 않을 때:**
- 같은 프로젝트 ID를 사용하는지 확인
- 채널 join 성공 여부 확인
- 서버 로그에서 채널 메시지 확인

**데이터가 동기화되지 않을 때:**
- json.godd.app API 접근 가능 여부 확인
- 네트워크 탭에서 API 요청/응답 확인

---

## 📝 주요 코드 스니펫

### WebSocket 이벤트 브로드캐스트 (TypeScript)

```typescript
// 작업 생성 시
if (typeof broadcastTaskChange === 'function') {
    broadcastTaskChange('created', newTask);
}

// 작업 삭제 시
if (typeof broadcastTaskChange === 'function') {
    broadcastTaskChange('deleted', taskId);
}
```

### 이벤트 수신 및 처리 (TypeScript)

```typescript
onTaskCreated: async (payload) => {
    console.log('[SyncManager] 작업 생성 이벤트 수신:', payload);
    // json.godd.app에서 최신 데이터 가져오기
    await reloadTasksFromServer();
}
```

### Phoenix Channel 핸들러 (Elixir)

```elixir
def handle_in("task:create", %{"task" => task}, socket) do
  broadcast_from!(socket, "task:created", %{task: task})
  {:reply, :ok, socket}
end
```

---

## 🎯 향후 개선 사항

1. **충돌 해결**
   - 동시 편집 시 충돌 감지
   - 버전 관리 시스템

2. **사용자 프레즌스**
   - 현재 접속 중인 사용자 표시
   - 누가 어떤 작업을 편집 중인지 표시

3. **오프라인 지원**
   - 오프라인 시 큐에 저장
   - 온라인 복귀 시 자동 동기화

4. **성능 최적화**
   - 변경된 부분만 업데이트
   - 디바운싱/스로틀링 적용

---

## 📚 관련 문서

- [Phoenix Channels 문서](https://hexdocs.pm/phoenix/channels.html)
- [json.godd.app API 문서](https://json.godd.app/docs)
- [프로젝트 분석 문서](./PROJECT_ANALYSIS.md)

---

*구현 일자: 2025년 11월 4일*