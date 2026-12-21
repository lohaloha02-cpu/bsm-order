// 속도 시험판 전용: 아무것도 저장하지 않음 (실제 계산기의 저장본과 섞이지 않게)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
