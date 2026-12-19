/* Learning Tracker — Service Worker (shell aplikasi + pustaka CDN). TIDAK PERNAH menyentuh Auth/Firestore.
 * Daftar PRECACHE dan VERSION dibangkitkan oleh `node scripts/gen-sw.mjs` (atau ubah VERSION manual setiap kali file berubah).
 *  • File aplikasi (same-origin): dilayani dari cache lebih dulu, diperbarui diam-diam di latar belakang (stale-while-revalidate).
 *    Jika ada file berubah, halaman diberi tahu agar menampilkan "Versi baru tersedia".
 *  • Pustaka CDN versi-terkunci (Firebase SDK, Lucide): cache-first (tidak berubah untuk URL yang sama).
 *  • Selain itu (googleapis.com untuk Auth/Firestore, dll.): dibiarkan lewat apa adanya — tidak pernah disimpan.
 */
// BEGIN generated
const VERSION = '284332aa7d6e';
const PRECACHE = [
  "./",
  "index.html",
  "manifest.json",
  "css/print.css",
  "css/style.css",
  "js/actions.js",
  "js/app.js",
  "js/components/art.js",
  "js/components/charts.js",
  "js/components/form.js",
  "js/components/modal.js",
  "js/components/palette.js",
  "js/components/popover.js",
  "js/components/ring.js",
  "js/components/toast.js",
  "js/components/ui.js",
  "js/config/rules-schema.js",
  "js/firebase/auth.js",
  "js/firebase/config.js",
  "js/firebase/firestore.js",
  "js/i18n/id.js",
  "js/modules/auth.js",
  "js/modules/calendar.js",
  "js/modules/categories.js",
  "js/modules/dashboard.js",
  "js/modules/design-system.js",
  "js/modules/goal-detail.js",
  "js/modules/goal-form.js",
  "js/modules/goal-ui.js",
  "js/modules/goals.js",
  "js/modules/habit-form.js",
  "js/modules/habits.js",
  "js/modules/more.js",
  "js/modules/project-detail.js",
  "js/modules/project-form.js",
  "js/modules/project-ui.js",
  "js/modules/projects.js",
  "js/modules/report-sheet.js",
  "js/modules/reports.js",
  "js/modules/rules.js",
  "js/modules/settings.js",
  "js/modules/task-actions.js",
  "js/modules/task-detail.js",
  "js/modules/task-form.js",
  "js/modules/task-ui.js",
  "js/modules/tasks.js",
  "js/nav.js",
  "js/pwa.js",
  "js/quick-actions.js",
  "js/router.js",
  "js/services/auth-service.js",
  "js/services/category-service.js",
  "js/services/goal-service.js",
  "js/services/habit-service.js",
  "js/services/project-service.js",
  "js/services/rules-service.js",
  "js/services/sync-status.js",
  "js/services/sync.js",
  "js/services/task-service.js",
  "js/services/user-service.js",
  "js/store.js",
  "js/utils/date.js",
  "js/utils/device.js",
  "js/utils/fx.js",
  "js/utils/habit-stats.js",
  "js/utils/helpers.js",
  "js/utils/progress.js",
  "js/utils/report-stats.js",
  "js/utils/rules.js",
  "js/utils/stats.js",
  "js/utils/theme.js",
  "js/utils/validation.js",
  "assets/favicon.svg",
  "assets/fonts/Inter-Bold.woff",
  "assets/fonts/Inter-Medium.woff",
  "assets/fonts/Inter-Regular.woff",
  "assets/fonts/Inter-SemiBold.woff",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/logo/logo-mark.svg",
  "assets/logo/zap-original.svg"
];
// END generated

const SHELL = `lt-shell-${VERSION}`;
const RUNTIME = 'lt-runtime-v1';
const RUNTIME_HOSTS = ['www.gstatic.com', 'cdn.jsdelivr.net'];   // hanya host pustaka statis; JANGAN tambahkan host API/data

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lt-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(sameOrigin(e)); return; }
  if (RUNTIME_HOSTS.includes(url.host)) { e.respondWith(runtime(req)); return; }
  // lainnya: tidak ditangani (jaringan langsung)
});

let notified = false;
const notifyUpdate = async () => {
  if (notified) return; notified = true;
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'ASSETS_UPDATED' });
};
const sig = r => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length');

async function sameOrigin(e) {
  const req = e.request, nav = req.mode === 'navigate';
  const cache = await caches.open(SHELL);
  const key = nav ? new Request('index.html') : req;                    // semua navigasi → shell aplikasi (rute memakai #hash)
  const cached = await cache.match(key, { ignoreSearch: true });
  const refresh = fetch(new Request(nav ? key.url : req.url, { cache: 'no-cache' })).then(async res => {
    if (res && res.ok && res.type === 'basic') {
      if (cached && sig(cached) !== sig(res)) notifyUpdate();
      await cache.put(key, res.clone());
    }
    return res;
  }).catch(() => null);
  if (cached) { e.waitUntil(refresh); return cached; }
  const res = await refresh;
  return res || (nav ? (await cache.match('index.html')) || Response.error() : Response.error());
}

async function runtime(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
