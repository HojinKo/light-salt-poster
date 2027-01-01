// 빛과 소금 안내 만들기 — 오프라인에서도 열리게 파일을 보관 (인터넷이 되면 항상 새 판을 먼저 확인)
const CACHE = 'light-salt-v13';
const FILES = ['./', './index.html', './PretendardVariable.woff2', './manifest.json', './icon-192.png', './icon-512.png', './icon-192-maskable.png', './icon-512-maskable.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  let old = false;
  e.waitUntil(caches.keys().then(ks => {
    old = ks.some(k => /^light-salt-v(\d|1[0-2])$/.test(k)); // 스스로 바뀔 줄 모르는 예전 판
    return Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
  }).then(() => self.clients.claim()).then(() => {
    // 예전 판 화면은 여기서 새로 열어 줌. 새 판은 물어보면 대답하므로 건드리지 않음 (기다리지 않음: 기다리면 서로 멈춤)
    if (old) self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => {
      const ch = new MessageChannel(), t = setTimeout(() => c.navigate(c.url).catch(() => {}), 1500);
      ch.port1.onmessage = () => clearTimeout(t);
      c.postMessage('new', [ch.port2]);
    }));
  }));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // 화면 파일은 서버에 바뀌었는지 꼭 물어봄 (그냥 두면 10분 동안 예전 화면이 나옴)
  const ask = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request);
  e.respondWith(
    ask.then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
