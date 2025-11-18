# PWA 설정 완료 가이드

Phoenix 프로젝트에 PWA(Progressive Web App) 기능이 성공적으로 추가되었습니다.

## 적용된 변경사항

### 1. 생성된 파일

- **`priv/static/manifest.json`** - Web App Manifest 파일 (앱 메타데이터)
- **`priv/static/sw.js`** - Service Worker 파일 (오프라인 캐싱 및 백그라운드 작업)
- **`priv/static/images/icons/README.md`** - PWA 아이콘 생성 가이드

### 2. 수정된 파일

- **`lib/gantt_phoenix_web.ex`**
  - `static_paths`에 `manifest.json`, `sw.js` 추가

- **`lib/gantt_phoenix_web/components/layouts/root.html.heex`**
  - PWA Manifest 링크 추가
  - 테마 색상 meta 태그 추가
  - iOS Safari용 아이콘 링크 추가
  - PWA 디스플레이 모드 설정

- **`assets/ts/main.ts`**
  - Service Worker 등록 함수 추가 (`registerServiceWorker`)
  - 앱 초기화 시 Service Worker 자동 등록

## 다음 단계

### 1. PWA 아이콘 생성 (필수)

현재 아이콘 파일이 없으므로 반드시 생성해야 합니다.

**빠른 방법 - 온라인 도구 사용:**

1. [PWA Builder](https://www.pwabuilder.com/imageGenerator) 방문
2. 기존 `priv/static/images/logo.svg` 파일 업로드
3. 생성된 아이콘들을 다운로드
4. `priv/static/images/icons/` 폴더에 저장

**필요한 아이콘 크기:**
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png (필수)
- icon-384x384.png
- icon-512x512.png (필수)

자세한 내용은 `priv/static/images/icons/README.md` 참조

### 2. TypeScript 번들 재빌드

Service Worker 등록 코드가 포함되도록 TypeScript를 다시 빌드하세요:

```bash
cd assets
npm run build:bundle
```

### 3. Phoenix 서버 재시작

변경사항을 적용하려면 서버를 재시작하세요:

```bash
mix phx.server
```

## PWA 기능 테스트

### 개발 환경 (localhost)

⚠️ **중요**: Service Worker는 localhost에서 자동으로 등록되지 않습니다.
- Phoenix LiveReload와 충돌을 방지하기 위해 개발 환경에서는 Service Worker가 비활성화됩니다.
- 콘솔에 다음 메시지가 표시됩니다: `[PWA] Service Worker registration skipped in development mode`

**개발 환경에서 테스트하려면:**

1. `assets/ts/main.ts`의 `registerServiceWorker` 함수에서 다음 부분을 임시로 주석 처리:
   ```typescript
   // if (!isProduction) {
   //     console.log('[PWA] Service Worker registration skipped in development mode');
   //     return;
   // }
   ```

2. 또는 HTTPS로 접속 (예: ngrok 사용)

### 프로덕션 환경

프로덕션에서는 Service Worker가 자동으로 등록됩니다.

#### 1. Chrome DevTools로 확인

1. **F12** 키를 눌러 개발자 도구 열기
2. **Application** 탭 선택
3. 왼쪽 메뉴에서 **Manifest** 확인:
   - 앱 이름: "Gantt Chart"
   - 테마 색상: #FF4081 (코럴 핑크)
   - 배경 색상: #f9fafb (연한 회색)
   - 아이콘 목록 확인

4. 왼쪽 메뉴에서 **Service Workers** 확인:
   - Status: "activated and is running"
   - sw.js가 등록되어 있는지 확인

#### 2. PWA 설치 테스트

**데스크톱 (Chrome):**
- 주소창 오른쪽에 설치 아이콘(⊕) 표시
- 클릭하여 "설치" 선택
- 독립 앱으로 실행 확인

**모바일 (Android Chrome):**
1. 메뉴(⋮) > "홈 화면에 추가" 선택
2. 홈 화면에 앱 아이콘 생성 확인
3. 아이콘 탭하여 독립 앱으로 실행 확인

**모바일 (iOS Safari):**
1. 공유 버튼(⬆) 탭
2. "홈 화면에 추가" 선택
3. 홈 화면에 추가 확인

#### 3. 오프라인 기능 테스트

1. 앱을 한 번 실행하여 캐시 생성
2. DevTools > Network 탭에서 "Offline" 체크박스 선택
3. 페이지 새로고침
4. 정상적으로 로드되는지 확인 (캐시된 리소스 사용)

#### 4. PWA 품질 검증

**Lighthouse 감사:**

1. Chrome DevTools > **Lighthouse** 탭
2. Categories에서 **Progressive Web App** 선택
3. **Generate report** 클릭
4. PWA 점수 및 개선 사항 확인

**온라인 도구:**

- [PWA Builder](https://www.pwabuilder.com/) - URL 입력하여 PWA 품질 분석

## 현재 PWA 설정 내용

### Service Worker 캐싱 전략

- **정적 리소스** (CSS, JS, 이미지): Cache First
  - 캐시 우선, 없으면 네트워크에서 가져옴

- **API 요청** (/api/*): Network First
  - 네트워크 우선, 실패하면 캐시 사용

- **페이지 요청**: Network First
  - 항상 최신 버전 시도, 오프라인 시 캐시 사용

- **WebSocket 연결**: 캐싱하지 않음
  - Phoenix LiveView 실시간 연결 유지

### 자동 업데이트

- 1시간마다 새 버전 확인
- 새 버전 발견 시 사용자에게 새로고침 프롬프트 표시

### 선택적 기능 (현재 구현됨, 사용은 선택)

- 백그라운드 동기화 (`sync` 이벤트)
- 푸시 알림 (`push`, `notificationclick` 이벤트)

## manifest.json 커스터마이징

필요에 따라 `priv/static/manifest.json`을 수정할 수 있습니다:

```json
{
  "name": "앱 전체 이름",
  "short_name": "짧은 이름",
  "theme_color": "#색상코드",
  "background_color": "#배경색",
  "display": "standalone",  // "fullscreen", "minimal-ui", "browser"
  "orientation": "any"      // "portrait", "landscape"
}
```

## Service Worker 캐싱 전략 변경

`priv/static/sw.js` 파일에서 `CACHE_VERSION`을 변경하면 새 캐시가 생성됩니다:

```javascript
const CACHE_VERSION = 'v1.0.1';  // 버전 업데이트
```

## 문제 해결

### PWA 설치 버튼이 표시되지 않음

1. HTTPS로 접속 중인지 확인 (또는 localhost)
2. manifest.json이 올바르게 로드되는지 확인
3. 필수 아이콘(192x192, 512x512)이 존재하는지 확인
4. Console에 에러가 없는지 확인

### Service Worker가 등록되지 않음

1. 브라우저가 Service Worker를 지원하는지 확인
2. HTTPS로 접속 중인지 확인 (localhost 제외)
3. Console에서 에러 메시지 확인
4. `static_paths`에 `sw.js`가 포함되어 있는지 확인

### 캐시가 업데이트되지 않음

1. DevTools > Application > Service Workers > "Unregister" 클릭
2. Application > Storage > "Clear site data" 클릭
3. 페이지 새로고침
4. 또는 `sw.js`에서 `CACHE_VERSION` 변경

### iOS에서 아이콘이 표시되지 않음

1. `root.html.heex`에 apple-touch-icon 링크가 있는지 확인
2. 아이콘 파일이 실제로 존재하는지 확인
3. 홈 화면에 추가한 후 확인

## 추가 개선사항

### 프로덕션 배포 시

1. **gzip 압축 활성화**
   - `lib/gantt_phoenix_web/endpoint.ex`에서 `gzip: true` 설정
   - `mix phx.digest` 실행

2. **HTTPS 설정**
   - PWA는 HTTPS 필수 (localhost 제외)
   - Let's Encrypt 또는 클라우드 서비스 SSL 인증서 사용

3. **CDN 사용**
   - 정적 리소스를 CDN에 배포하여 성능 향상

### 추가 PWA 기능

- **백그라운드 동기화**: 오프라인에서 수정한 데이터를 온라인 복귀 시 자동 동기화
- **푸시 알림**: 중요 이벤트 발생 시 사용자에게 알림
- **App Shortcuts**: 자주 사용하는 기능에 빠르게 접근

## 참고 자료

- [PWA Documentation](https://web.dev/progressive-web-apps/)
- [Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Web App Manifest](https://developer.mozilla.org/en-US/docs/Web/Manifest)
- [Workbox (Advanced SW Library)](https://developers.google.com/web/tools/workbox)
