# WebSocket 오류 해결 가이드

## 🐛 발생했던 오류들

### 1. Import 문 오류
```javascript
Uncaught SyntaxError: Cannot use import statement outside a module
```

### 2. Unmatched Topic 오류
```javascript
[Phoenix receive] error project:511d345c... phx_reply {status: 'error', response: {reason: 'unmatched topic'}}
```

## ✅ 해결 방법

### 1. ES6 Import 문제 해결

#### 수정 전 (TypeScript)
```typescript
// syncManager.ts
import phoenixSocket from './phoenix_socket';

// phoenix_socket.ts
import { Socket, Channel } from "phoenix";
```

#### 수정 후 (TypeScript)
```typescript
// syncManager.ts
// phoenixSocket은 phoenix_socket.ts에서 전역으로 노출됨
const phoenixSocket = (window as any).phoenixSocket;

// phoenix_socket.ts
// Phoenix 라이브러리는 CDN에서 전역으로 로드됨
declare const Phoenix: any;
this.socket = new (window as any).Phoenix.Socket(socketUrl, {...});

// 전역으로 노출
if (typeof window !== 'undefined') {
    (window as any).phoenixSocket = phoenixSocket;
}
```

### 2. Phoenix Channel 핸들러 불일치 해결

#### 문제점
클라이언트와 서버의 이벤트 이름이 일치하지 않았음:
- 클라이언트 송신: `task:create`
- 서버 수신 기대: `task:created` ❌

#### 해결 (server: project_channel.ex)
```elixir
# 수정 전 - 잘못된 이벤트 이름
def handle_in("task:created", %{"task" => task}, socket) do

# 수정 후 - 올바른 이벤트 이름
def handle_in("task:create", %{"task" => task}, socket) do
  broadcast_from!(socket, "task:created", %{task: task})
  {:reply, :ok, socket}  # :ok 응답 추가
end
```

### 3. HTML 스크립트 로드 순서

#### root.html.heex
```html
<!-- Phoenix 라이브러리 (CDN) -->
<script src="https://cdn.jsdelivr.net/npm/phoenix@1.7.10/priv/static/phoenix.min.js"></script>

<!-- 컴파일된 JS 파일들 (순서 중요!) -->
<script src="/assets/js/phoenix_socket.js"></script>  <!-- 추가됨 -->
<script src="/assets/js/syncManager.js"></script>
```

## 📋 이벤트 매핑 정리

| 클라이언트 → 서버 | 서버 → 클라이언트 | 설명 |
|------------------|------------------|------|
| `task:create` | `task:created` | 작업 생성 |
| `task:update` | `task:updated` | 작업 수정 |
| `task:delete` | `task:deleted` | 작업 삭제 |
| `tasks:reorder` | `tasks:reordered` | 작업 순서 변경 |
| `canvas:note:update` | `canvas:note:updated` | 캔버스 노트 수정 |
| `canvas:note:delete` | `canvas:note:deleted` | 캔버스 노트 삭제 |

## 🧪 테스트 방법

### 1. 서버 재시작
```bash
# Phoenix 서버 재시작 (변경사항 반영)
mix phx.server
```

### 2. 브라우저 테스트

1. **브라우저 캐시 클리어**
   - Ctrl+Shift+R (강제 새로고침)

2. **콘솔 확인**
   ```javascript
   // Phoenix 라이브러리 로드 확인
   console.log(window.Phoenix);  // Object {...}

   // phoenixSocket 인스턴스 확인
   console.log(window.phoenixSocket);  // PhoenixSocketManager {...}

   // 연결 상태 확인
   window.phoenixSocket.isConnected();  // true
   ```

3. **실시간 동기화 테스트**
   - 브라우저 A: 작업 추가
   - 브라우저 B: 자동으로 작업 나타남 ✓

### 3. 정상 작동 시 로그

```javascript
[PhoenixSocket] Connection established
[PhoenixSocket] Joined project channel successfully
[PhoenixSocket] Pushing event: task:create
[Phoenix push] project:511d345c... task:create {task: {...}}
[Phoenix receive] ok project:511d345c... phx_reply {status: 'ok'}  // ✓ 성공!
[PhoenixSocket] Event task:create acknowledged
```

## 🎯 핵심 변경사항

1. **ES6 모듈 → 전역 변수**
   - `import/export` 제거
   - `window` 객체를 통한 전역 노출

2. **이벤트 이름 일치**
   - 클라이언트 송신과 서버 수신 이벤트 이름 매칭
   - 서버 응답에 `:ok` 추가

3. **스크립트 로드 순서**
   - phoenix_socket.js를 syncManager.js 전에 로드

---

*해결 일자: 2025년 11월 4일*