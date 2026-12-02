/* =========================================================================
   奇幻豬豬物語 Service Worker（離線快取引擎）
   註：所有路徑皆採用相對路徑 (./)，確保可順利部署於 GitHub Pages 子路徑
   ========================================================================= */

const CACHE_NAME = 'oinklings-v5.15';

// 需要預先快取的核心靜態檔案清單
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './data.js',
  './render.js',
  './battle.js',
  './minigames.js',
  './game.js'
];

// 安裝階段：下載並快取核心檔案，等待主畫面確認後再接管（避免戰鬥中突然重整）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
});

// 監聽來自主畫面的手動更新指令，收到 SKIP_WAITING 才立即接管頁面
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 啟用階段：清除舊版快取並立即接管所有開啟的頁面
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((oldName) => caches.delete(oldName))
      );
    }).then(() => self.clients.claim())
  );
});

// 請求攔截：採用「快取優先 + 背景更新（Stale-While-Revalidate）」策略，離線時自動回傳快取
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 只處理同源的 GET 請求
  if (request.method !== 'GET') return;
  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  // 頁面導覽請求：優先嘗試網路，失敗時（離線）回傳快取的 index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 其他靜態資源：快取命中立即回傳，同時在背景更新快取
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
