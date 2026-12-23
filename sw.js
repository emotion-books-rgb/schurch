/* 서대문교회 앱 — 오프라인 지원
 * 항상 인터넷의 최신 내용을 먼저 보여주고, 연결이 안 될 때만 저장본을 보여줍니다.
 * 그래서 홈페이지를 고쳐도 이 파일은 바꿀 필요가 없습니다.
 */
const CACHE = 'schurch-app-v1';
const WAIT_MS = 6000; // 저장본이 있으면 이 시간까지만 인터넷을 기다림

const PAGES = [
  '/', '/index.html', '/about.html', '/worship.html', '/belief.html', '/sunday.html',
  '/wednesday.html', '/live.html', '/location.html', '/ministry.html', '/install.html',
  '/offline.html', '/app.js', '/app.css', '/manifest.json', '/icon-192.png', '/favicon.png'
];

// 홈 화면에서 쓰는 구글 시트 (index.html의 주소와 같아야 함)
const SHEET = 'https://docs.google.com/spreadsheets/d/1gZWDIrnAuRWEhSXoBatPmF4nzoBGU4CU2nkDW9oMpx0/gviz/tq?tqx=out:json&headers=1&sheet=';
const SHEETS = ['주보', '암송', '행사안내', '추천영상'].map(n => SHEET + encodeURIComponent(n));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 파일 하나가 빠져도 설치가 실패하지 않도록 따로따로 저장
    await Promise.allSettled([...PAGES, ...SHEETS].map(u => cache.add(u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('schurch-app-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 관리자 페이지와 거기서 부르는 자료는 저장하지 않음
  if (url.pathname === '/admin.html' || /\/admin\.html/.test(req.referrer)) return;

  const own = url.origin === self.location.origin;
  const sheet = url.hostname === 'docs.google.com' && url.pathname.includes('/gviz/');
  if (!own && !sheet) return; // 유튜브·지도·글꼴은 그대로 통과
  if (own && url.pathname === '/sw.js') return;

  e.respondWith(latestFirst(e, req));
});

async function latestFirst(e, req) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });

  const online = fetch(req).then(res => {
    if (res.ok && res.type !== 'opaque') e.waitUntil(cache.put(req, res.clone()).catch(() => {}));
    return res;
  });
  e.waitUntil(online.catch(() => {}));

  try {
    if (!saved) return await online;
    const late = new Promise(ok => setTimeout(ok, WAIT_MS, saved));
    return await Promise.race([online, late]);
  } catch (err) {
    if (saved) return saved;
    if (req.mode === 'navigate') return (await cache.match('/offline.html')) || Response.error();
    return Response.error();
  }
}
