// Titik masuk aplikasi: tema, shell (sidebar, topbar, bottom nav), lalu router.
import { sidebarItems, bottomItems, routes } from './nav.js';
import { startRouter, navigate } from './router.js';
import { applyTheme } from './utils/theme.js';
import { appStore } from './store.js';
import { t, applyI18n } from './i18n/id.js';
import { esc, refreshIcons } from './utils/helpers.js';
import { attachPopover } from './components/popover.js';
import { toast } from './components/toast.js';
import { longDate } from './utils/date.js';

const $id = id => document.getElementById(id);
const html = document.documentElement;
let currentPath = '';

/* ---------- Sidebar: ciut / rail ---------- */
const SIDEBAR_KEY = 'lt.sidebar';
const tabletMq = window.matchMedia('(max-width: 1023px)');
const isCollapsedPref = () => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'; } catch { return false; } };

function applyRail() {
  const rail = tabletMq.matches || isCollapsedPref();
  html.dataset.rail = String(rail);
  const btn = $id('collapse-btn');
  btn.setAttribute('aria-pressed', String(isCollapsedPref()));
  $id('collapse-text').textContent = t(isCollapsedPref() ? 'shell.expand' : 'shell.collapse');
}

/* ---------- Navigasi ---------- */
function renderNav() {
  const { badges } = appStore.get();
  $id('sidebar-nav').innerHTML = sidebarItems.map(([path, r]) => {
    const n = badges[path];
    return `<a class="nav-item" href="#/${path}" data-route="${path}" title="${esc(t(r.title))}">
      <i data-lucide="${r.icon}"></i><span class="nav-label">${esc(t(r.title))}</span>
      ${n > 0 ? `<span class="nav-badge">${n}</span>` : ''}</a>`;
  }).join('');

  $id('bottom-nav').innerHTML = bottomItems.map(([path, r]) =>
    `<a class="bottom-item" href="#/${path}" data-route="${path}">
       <span class="pill"><i data-lucide="${r.icon}"></i></span><span>${esc(t(r.short || r.title))}</span></a>`).join('');
  refreshIcons();
  setActive(currentPath);
}

function setActive(path) {
  currentPath = path;
  document.querySelectorAll('[data-route]').forEach(a => {
    const r = a.dataset.route;
    // "Lainnya" aktif untuk halaman yang hanya bisa dicapai lewat menu itu (mobile)
    const active = r === path || (r === 'more' && routes[path]?.more);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ---------- Topbar ---------- */
function renderUser() {
  const name = appStore.get().user?.name || t('shell.guest');
  $id('user-name').textContent = name;
  $id('user-name-2').textContent = name;
  $id('user-avatar').textContent = name.trim().charAt(0).toUpperCase() || 'P';
}

function renderConn() {
  const online = appStore.get().online;
  $id('conn').classList.toggle('offline', !online);
  $id('conn-text').textContent = t(online ? 'shell.online' : 'shell.offline');
}

function bindTopbar() {
  const bell = attachPopover($id('bell-btn'), $id('bell-panel'));
  const user = attachPopover($id('user-btn'), $id('user-panel'));
  $id('user-btn').addEventListener('click', () => bell.close());
  $id('bell-btn').addEventListener('click', () => user.close());
  $id('user-panel').addEventListener('click', e => { if (e.target.closest('a')) user.close(); });

  const input = $id('global-search');
  $id('kbd-hint').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.focus(); input.select(); }
  });
  // Pencarian sebenarnya dihubungkan ke daftar tugas pada Phase 3 (parameter ?q=)
  $id('search-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    navigate('tasks', q ? { q } : undefined);
    input.blur();
  });
}

/* ---------- Boot ---------- */
function boot() {
  applyTheme();
  applyI18n();
  applyRail();
  renderNav();
  renderUser();
  renderConn();
  bindTopbar();
  $id('today-label').textContent = longDate();

  $id('collapse-btn').addEventListener('click', () => {
    try { localStorage.setItem(SIDEBAR_KEY, isCollapsedPref() ? 'expanded' : 'collapsed'); } catch { /* diabaikan */ }
    applyRail();
  });
  tabletMq.addEventListener('change', applyRail);

  appStore.subscribe(() => { renderNav(); renderUser(); renderConn(); });
  window.addEventListener('online', () => { appStore.set({ online: true }); toast({ title: t('shell.backOnline'), type: 'info', duration: 3000 }); });
  window.addEventListener('offline', () => { appStore.set({ online: false }); toast({ title: t('shell.offline'), message: t('shell.offlineToast'), type: 'info' }); });

  startRouter({
    container: $id('view'),
    onChange: ({ path, route }) => {
      setActive(path);
      document.title = `${t(route.title)} · ${t('app.name')}`;
      $id('bell-panel').hidden = true;
      $id('user-panel').hidden = true;
      window.scrollTo(0, 0);
      $id('main').focus({ preventScroll: true });
    }
  });
}

boot();
