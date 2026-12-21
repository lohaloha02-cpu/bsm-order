// 모헤어 수당 계산기 — 홈 화면 설치용. 항상 인터넷에서 새로 받고, 안 될 때만 저장본을 씀
const C = 'cmohair-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'icon-192.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cmohair-') && k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const 화면 = e.request.mode === 'navigate';
  const 받기 = 화면 ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(받기.then(r => { if (r.ok && (화면 || /\.(png|woff2|js)$/.test(u.pathname))) { const cp = r.clone(); caches.open(C).then(c => c.put(화면 ? './' : e.request, cp)); } return r; })
    .catch(() => caches.match(화면 ? './' : e.request)));
});
