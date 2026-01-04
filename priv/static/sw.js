// Service Worker for Gantt Chart PWA
const CACHE_VERSION = 'v1.0.0';
const CACHE_NAME = `gantt-chart-${CACHE_VERSION}`;

// 캐시할 정적 리소스 목록
const STATIC_ASSETS = [
  '/',
  '/assets/app.css',
  '/assets/js/app.bundle.js',
  '/images/logo.svg',
  '/manifest.json'
];

// CDN 리소스 (선택적 캐싱)
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/marked/marked.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js',
  'https://cdn.jsdelivr.net/npm/phoenix@1.7.10/priv/static/phoenix.min.js'
];

// Service Worker 설치 이벤트
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets...');
        // 정적 리소스 캐싱 (실패해도 설치 계속)
        return cache.addAll(STATIC_ASSETS)
          .catch((error) => {
            console.warn('[SW] Failed to cache some static assets:', error);
          });
      })
      .then(() => {
        // CDN 리소스도 캐싱 시도 (실패해도 무시)
        return caches.open(CACHE_NAME)
          .then((cache) => {
            return Promise.all(
              CDN_ASSETS.map((url) =>
                cache.add(url).catch((err) => {
                  console.warn('[SW] Failed to cache CDN asset:', url, err);
                })
              )
            );
          });
      })
      .then(() => {
        console.log('[SW] Service worker installed successfully');
        // 즉시 활성화
        return self.skipWaiting();
      })
  );
});

// Service Worker 활성화 이벤트
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        // 이전 버전의 캐시 삭제
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              return cacheName.startsWith('gantt-chart-') && cacheName !== CACHE_NAME;
            })
            .map((cacheName) => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('[SW] Service worker activated');
        // 모든 클라이언트를 즉시 제어
        return self.clients.claim();
      })
  );
});

// Fetch 이벤트 - 네트워크 요청 처리
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // WebSocket 연결은 무시
  if (url.protocol === 'ws:' || url.protocol === 'wss:') {
    return;
  }

  // Phoenix LiveView 관련 요청은 항상 네트워크 우선
  if (url.pathname.includes('/phoenix/live_reload/') ||
      url.pathname.includes('/live/websocket')) {
    event.respondWith(fetch(request));
    return;
  }

  // API 요청은 Network First 전략
  if (url.pathname.startsWith('/api/')) {
    // 파일 관련 API(백업 등)는 캐싱하지 않고 네트워크 직접 사용 (Network Only)
    if (url.pathname.startsWith('/api/files/')) {
      event.respondWith(fetch(request));
      return;
    }

    event.respondWith(networkFirst(request));
    return;
  }

  // 정적 리소스는 Cache First 전략
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // 기본적으로 Network First 전략 사용
  event.respondWith(networkFirst(request));
});

// Cache First 전략: 캐시 우선, 없으면 네트워크
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    console.log('[SW] Serving from cache:', request.url);
    return cached;
  }

  try {
    console.log('[SW] Fetching from network:', request.url);
    const response = await fetch(request);

    // 성공한 응답만 캐시에 저장
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    console.error('[SW] Fetch failed:', request.url, error);

    // 오프라인 시 기본 응답 반환
    if (request.destination === 'document') {
      return cache.match('/');
    }

    throw error;
  }
}

// Network First 전략: 네트워크 우선, 실패하면 캐시
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);

    // 성공한 응답을 캐시에 저장 (GET 요청만)
    if (request.method === 'GET' && response && response.status === 200) {
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    console.warn('[SW] Network request failed, trying cache:', request.url);

    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    throw error;
  }
}

// 정적 리소스 판별 함수
function isStaticAsset(url) {
  const staticExtensions = ['.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.woff', '.woff2', '.ttf', '.eot'];
  const pathname = url.pathname.toLowerCase();

  return staticExtensions.some(ext => pathname.endsWith(ext)) ||
         pathname.startsWith('/assets/') ||
         pathname.startsWith('/images/');
}

// 주기적인 백그라운드 동기화 (선택적)
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync event:', event.tag);

  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  }
});

async function syncTasks() {
  // 백그라운드에서 작업 동기화 로직
  // 필요시 구현
  console.log('[SW] Syncing tasks in background...');
}

// 푸시 알림 (선택적)
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received');

  const options = {
    body: event.data ? event.data.text() : 'New update available',
    icon: '/images/icons/icon-192x192.png',
    badge: '/images/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    }
  };

  event.waitUntil(
    self.registration.showNotification('Gantt Chart', options)
  );
});

// 알림 클릭 이벤트
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked');

  event.notification.close();

  event.waitUntil(
    clients.openWindow('/')
  );
});
