// Router berbasis hash (#/tasks?q=abc) — aman untuk GitHub Pages (tanpa fallback SPA).
import { routes, DEFAULT_ROUTE } from './nav.js';
import { skeletonPage, errorState } from './components/ui.js';
import { refreshIcons } from './utils/helpers.js';
import { playEnter } from './utils/fx.js';

let guard = null;      // (path, route) => path alternatif | undefined — dipakai Auth di Phase 2
let cleanup = null;
let token = 0;
let ctx = null;

export const setGuard = fn => { guard = fn; };

export function parseHash(h = location.hash) {
  const raw = h.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  return { path: path || DEFAULT_ROUTE, query: Object.fromEntries(new URLSearchParams(qs)) };
}

export function navigate(path, query) {
  const qs = query && Object.keys(query).length ? '?' + new URLSearchParams(query) : '';
  const next = `#/${path}${qs}`;
  if (location.hash === next) render(); else location.hash = next;
}

async function render() {
  const { container, onChange } = ctx;
  const my = ++token;
  const { path, query } = parseHash();
  const route = routes[path];
  if (!route) { location.replace(`#/${DEFAULT_ROUTE}`); return; }
  if (guard) {
    const alt = guard(path, route);
    if (alt && alt !== path) { location.replace(`#/${alt}`); return; }
  }
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  container.innerHTML = skeletonPage();
  container.setAttribute('aria-busy', 'true');
  onChange?.({ path, route, query });
  try {
    const mod = await route.load();
    if (my !== token) return;                         // pengguna sudah pindah halaman
    container.innerHTML = '';
    cleanup = await mod.render(container, { path, query });
    if (my !== token) { if (typeof cleanup === 'function') cleanup(); cleanup = null; return; }
  } catch (e) {
    if (my !== token) return;
    console.error(`Gagal memuat rute "${path}":`, e);
    container.innerHTML = errorState();
  }
  container.removeAttribute('aria-busy');
  refreshIcons();
  playEnter();
}

export const refresh = () => { if (ctx) render(); };

export function startRouter({ container, onChange }) {
  ctx = { container, onChange };
  container.addEventListener('click', e => { if (e.target.closest('[data-retry]')) render(); });
  window.addEventListener('hashchange', render);
  if (!location.hash || location.hash === '#') location.replace(`#/${DEFAULT_ROUTE}`);
  else render();
}
