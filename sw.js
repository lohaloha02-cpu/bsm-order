// 방사몰계산기 — 홈 화면 설치용. 항상 인터넷에서 새로 받고, 안 될 때만 저장본을 씀 (가격은 항상 창구가 계산)
const C = 'bsm-calc-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'logo.png', 'icon-192.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/cost/')) return; // 원가계산기는 저장본 안 만듦 (항상 로그인 후 새로 받음)
  e.respondWith(fetch(e.request).then(r => { if (r.ok && (e.request.mode === 'navigate' || /\.(png|woff2)$/.test(u.pathname))) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request.mode === 'navigate' ? './' : e.request, cp)); } return r; })
    .catch(() => caches.match(e.request.mode === 'navigate' ? './' : e.request)));
});
