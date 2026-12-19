// Titik masuk aplikasi: tema, shell (sidebar, topbar, bottom nav), lalu router.
import { sidebarItems, bottomItems, routes } from './nav.js';
import { startRouter, navigate, setGuard, refresh } from './router.js';
import { applyTheme, setTheme } from './utils/theme.js';
import { appStore } from './store.js';
import { t, applyI18n } from './i18n/id.js';
import { esc, refreshIcons } from './utils/helpers.js';
import { attachPopover } from './components/popover.js';
import { toast } from './components/toast.js';
import { longDate, DEFAULT_TZ } from './utils/date.js';
import { isConfigured } from './firebase/config.js';
import { watchAuth } from './firebase/auth.js';
import { ensureUserProfile, completeOnboarding, DEFAULT_PREFS } from './services/user-service.js';
import { friendlyError } from './services/auth-service.js';
import { openModal } from './components/modal.js';
import { skeletonPage } from './components/ui.js';
import { requestLogout } from './actions.js';
import { openPalette } from './components/palette.js';
import { quickCreate } from './quick-actions.js';
import { startSync, stopSync } from './services/sync.js';
import { loadRules, subscribeRules } from './utils/rules.js';
import { initSyncStatus, checkStartupPending } from './services/sync-status.js';
import { registerServiceWorker } from './pwa.js';
import { applyMotion } from './utils/fx.js';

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

// Status jaringan & sinkronisasi: indikator sidebar + banner. Banner "menyinkronkan" baru muncul bila berlangsung > 0,9 dtk (hindari berkedip).
let syncTimer = null, syncReady = false, lastBanner = '';
function renderConn() {
  const { online, pending, startupPending } = appStore.get();
  const syncing = online && (pending > 0 || startupPending);
  $id('conn').classList.toggle('offline', !online);
  $id('conn').classList.toggle('syncing', syncing);
  $id('conn-text').textContent = !online ? t('shell.offline') : syncing ? 'Menyinkronkan…' : t('shell.online');

  if (syncing && !syncReady && !syncTimer) syncTimer = setTimeout(() => { syncTimer = null; syncReady = true; renderConn(); }, 900);
  if (!syncing) { clearTimeout(syncTimer); syncTimer = null; syncReady = false; }

  let key = '', cls = '', icon = '', msg = '';
  if (!online) { key = `off${pending}`; cls = ''; icon = 'wifi-off'; msg = `Anda sedang offline. Perubahan disimpan di perangkat ini dan disinkronkan saat kembali online.${pending ? ` (${pending} menunggu)` : ''}`; }
  else if (syncing && syncReady) { key = `sync${pending}${startupPending}`; cls = 'is-sync'; icon = 'refresh-cw'; msg = pending ? `Menyinkronkan ${pending} perubahan…` : 'Menyinkronkan perubahan yang tersimpan di perangkat…'; }
  if (key === lastBanner) return;
  lastBanner = key;
  const b = $id('net-banner');
  b.hidden = !key;
  if (key) { b.className = `net-banner ${cls}`; b.innerHTML = `<i data-lucide="${icon}"></i><span id="net-text">${esc(msg)}</span>`; refreshIcons(); }
}

function bindTopbar() {
  const bell = attachPopover($id('bell-btn'), $id('bell-panel'));
  const user = attachPopover($id('user-btn'), $id('user-panel'));
  $id('user-btn').addEventListener('click', () => bell.close());
  $id('bell-btn').addEventListener('click', () => user.close());
  $id('user-panel').addEventListener('click', e => { if (e.target.closest('a')) user.close(); });

  const input = $id('global-search');
  $id('kbd-hint').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  const openSearch = () => { input.blur(); openPalette(); };            // pencarian & perintah ada di palet (Ctrl/⌘ + K)
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });
  input.addEventListener('focus', openSearch); input.addEventListener('click', openSearch);
  $id('search-form').addEventListener('submit', e => e.preventDefault());

  const create = attachPopover($id('create-btn'), $id('create-panel'));      // menu "Buat" cepat
  $id('create-btn').addEventListener('click', () => { bell.close(); user.close(); });
  $id('create-panel').addEventListener('click', e => { const b = e.target.closest('[data-create]'); if (b) { create.close(); quickCreate(b.dataset.create); } });
}


/* ---------- Auth ---------- */
async function applyUser(fbUser) {
  if (!fbUser) {
    loadRules({}); applyMotion();
    appStore.set({ user: null, profile: null, prefs: { ...DEFAULT_PREFS, timezone: DEFAULT_TZ }, profileError: false, authReady: true });
    return;
  }
  try {
    const profile = await ensureUserProfile(fbUser);
    setTheme(profile.preferences.theme);
    loadRules(profile.appRules);
    appStore.set({
      user: { uid: fbUser.uid, name: profile.name, email: profile.email || fbUser.email },
      profile, prefs: profile.preferences, profileError: false, authReady: true
    });
    checkStartupPending();     // ada perubahan tersimpan lokal dari sesi lalu yang belum tersinkron?
  } catch (e) {
    console.error('Gagal memuat profil:', e);
    appStore.set({
      user: { uid: fbUser.uid, name: fbUser.displayName || fbUser.email || '', email: fbUser.email },
      profile: null, profileError: true, authReady: true
    });
    toast({ title: friendlyError(e), type: 'error', duration: 8000 });
  }
}

function initAuth() {
  if (!isConfigured()) { appStore.set({ authReady: true, configMissing: true }); return Promise.resolve(); }
  return new Promise(resolve => {
    let first = true;
    watchAuth(async fbUser => { await applyUser(fbUser); if (first) { first = false; resolve(); } });
  });
}

let onboardingShown = false;
function maybeOnboard() {
  const { profile, user } = appStore.get();
  if (!profile || profile.onboardingCompleted || onboardingShown) return;
  onboardingShown = true;
  const m = openModal({
    title: t('onb.title'), size: 'sm',
    body: `<p class="muted">${esc(t('onb.text'))}</p>`,
    footer: `<button type="button" class="btn btn-primary" data-start data-autofocus>${esc(t('onb.start'))}</button>`
  });
  m.el.querySelector('[data-start]').addEventListener('click', async () => {
    m.close();
    try { await completeOnboarding(user.uid); appStore.set({ profile: { ...appStore.get().profile, onboardingCompleted: true } }); }
    catch (e) { console.error(e); onboardingShown = false; }
  });
}

/* ---------- Boot ---------- */
async function boot() {
  applyTheme();
  applyMotion();
  subscribeRules(applyMotion);
  applyI18n();
  applyRail();
  renderNav();
  renderUser();
  renderConn();
  bindTopbar();
  const renderDate = () => { $id('today-label').textContent = longDate(); };
  renderDate();
  $id('logout-btn').addEventListener('click', () => { $id('user-panel').hidden = true; requestLogout(); });

  $id('collapse-btn').addEventListener('click', () => {
    try { localStorage.setItem(SIDEBAR_KEY, isCollapsedPref() ? 'expanded' : 'collapsed'); } catch { /* diabaikan */ }
    applyRail();
  });
  tabletMq.addEventListener('change', applyRail);

  setGuard((path, route) => {
    const { user } = appStore.get();
    if (!route.public && !user) return 'login';
    if (route.public && user) return 'overview';
    return undefined;
  });

  let lastUid = null, routerStarted = false;
  appStore.subscribe(state => {
    renderNav(); renderUser(); renderConn(); renderDate();
    const uid = state.user?.uid || null;
    const changed = uid !== lastUid;
    lastUid = uid;                                    // set dulu: sync mengubah store → handler ini terpanggil lagi
    if (changed) {
      if (uid) startSync(uid); else stopSync();       // data per pengguna (tugas, kategori)
      if (routerStarted) refresh();                   // login/logout → guard mengalihkan halaman
    }
    maybeOnboard();
  });
  initSyncStatus();            // online/offline + penulisan tertunda → store (banner & indikator)
  registerServiceWorker();     // shell aplikasi offline + pemberitahuan versi baru
  const note = sessionStorage.getItem('lt.notice');
  if (note) { sessionStorage.removeItem('lt.notice'); toast({ title: note, type: 'info', duration: 10000 }); }

  $id('view').innerHTML = skeletonPage();
  await initAuth();                       // tunggu status login pertama agar tidak ada kedipan
  lastUid = appStore.get().user?.uid || null;
  routerStarted = true;
  startRouter({
    container: $id('view'),
    onChange: ({ path, route }) => {
      html.dataset.layout = route.layout || 'app';
      setActive(path);
      document.title = `${t(route.title)} · ${t('app.name')}`;
      $id('bell-panel').hidden = true;
      $id('user-panel').hidden = true;
      $id('create-panel').hidden = true;
      window.scrollTo(0, 0);
      $id('main').focus({ preventScroll: true });
    }
  });
}

boot().then(maybeOnboard);
