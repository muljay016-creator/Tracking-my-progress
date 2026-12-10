// Pengaturan: profil (nama), tampilan (tema), zona waktu, akun & keluar. Tersimpan di users/{uid}.
import { pageHeader } from '../components/ui.js';
import { field, clearErrors, showErrors, setLoading } from '../components/form.js';
import { toast } from '../components/toast.js';
import { appStore } from '../store.js';
import { getTheme, setTheme } from '../utils/theme.js';
import { validateName } from '../utils/validation.js';
import { updateProfileName, updatePreferences } from '../services/user-service.js';
import { friendlyError } from '../services/auth-service.js';
import { requestLogout, requestWipeLocal } from '../actions.js';
import { cacheMode } from '../utils/device.js';
import { isStandalone, canInstall, promptInstall, swState, subscribePwa } from '../pwa.js';
import { esc } from '../utils/helpers.js';
import { t } from '../i18n/id.js';

const MODES = [['light', 'settings.light'], ['dark', 'settings.dark'], ['system', 'settings.system']];
const ZONES = [['Asia/Jakarta', 'WIB — Jakarta (UTC+7)'], ['Asia/Makassar', 'WITA — Makassar (UTC+8)'], ['Asia/Jayapura', 'WIT — Jayapura (UTC+9)'],
  ['Asia/Singapore', 'Singapura (UTC+8)'], ['UTC', 'UTC']];

const themeButtons = () => MODES.map(([m, k]) =>
  `<button type="button" class="theme-opt" data-theme="${m}" aria-pressed="${getTheme() === m}">${esc(t(k))}</button>`).join('');

export function render(el) {
  const { user, profile, prefs, profileError } = appStore.get();
  const disabled = !profile || profileError;
  const zone = prefs?.timezone || 'Asia/Jakarta';
  el.innerHTML = pageHeader({ title: t('nav.settings'), subtitle: t('settings.subtitle') }) + `
  <div class="stack" style="max-width:640px">
    ${disabled ? `<div class="notice" role="alert">${esc(t('settings.profileUnavailable'))}</div>` : ''}
    <section class="card stack" style="gap:16px">
      <div><h2 class="card-title">${esc(t('settings.profile'))}</h2><p class="muted">${esc(t('settings.profileHint'))}</p></div>
      <form id="profile-form" class="stack" style="gap:16px" novalidate>
        ${field({ id: 's-name', name: 'name', label: t('settings.name'), value: user?.name || '', autocomplete: 'name', maxlength: 80 })}
        <div class="field"><label for="s-email">${esc(t('settings.email'))}</label>
          <input id="s-email" class="input" value="${esc(user?.email || '')}" disabled></div>
        <div><button class="btn btn-primary" type="submit" ${disabled ? 'disabled' : ''}>${esc(t('settings.save'))}</button></div>
      </form>
    </section>
    <section class="card stack" style="gap:16px">
      <div><h2 class="card-title">${esc(t('settings.appearance'))}</h2><p class="muted">${esc(t('settings.appearanceHint'))}</p></div>
      <div class="row" id="theme-options">${themeButtons()}</div>
    </section>
    <section class="card stack" style="gap:16px">
      <div><h2 class="card-title">${esc(t('settings.region'))}</h2><p class="muted">${esc(t('settings.regionHint'))}</p></div>
      <div class="field" style="max-width:360px"><label for="s-tz">${esc(t('settings.timezone'))}</label>
        <select id="s-tz" class="input" ${disabled ? 'disabled' : ''}>${ZONES.map(([v, l]) => `<option value="${v}" ${v === zone ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
    </section>
    <section class="card" id="dev-card" aria-labelledby="dev-t"></section>
    <section class="card stack" style="gap:12px">
      <h2 class="card-title">${esc(t('settings.account'))}</h2>
      <div><p class="muted small">${esc(t('settings.uid'))}</p><p class="mono" id="uid">${esc(user?.uid || '')}</p></div>
      <div><button type="button" class="btn btn-danger" id="logout">${esc(t('settings.logout'))}</button></div>
    </section>
  </div>`;

  const form = el.querySelector('#profile-form');
  const onSubmit = async e => {
    e.preventDefault();
    clearErrors(form);
    const err = validateName(form.name.value);
    if (err) { showErrors(form, { name: err }); return; }
    const btn = form.querySelector('button[type=submit]');
    setLoading(btn, true);
    try {
      const name = await updateProfileName(user.uid, form.name.value);
      const s = appStore.get();
      appStore.set({ user: { ...s.user, name }, profile: { ...s.profile, name } });
      toast({ title: t('settings.saved'), duration: 2500 });
    } catch (ex) { console.error(ex); toast({ title: friendlyError(ex), type: 'error' }); }
    setLoading(btn, false);
  };

  const box = el.querySelector('#theme-options');
  const onTheme = async e => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    setTheme(b.dataset.theme);
    box.innerHTML = themeButtons();
    if (!profile) return;
    try {
      await updatePreferences(user.uid, { theme: b.dataset.theme });
      appStore.set({ prefs: { ...appStore.get().prefs, theme: b.dataset.theme } });
      toast({ title: t('settings.themeSaved'), duration: 2000 });
    } catch (ex) { console.error(ex); toast({ title: friendlyError(ex), type: 'error' }); }
  };

  const tz = el.querySelector('#s-tz');
  const onTz = async () => {
    try {
      await updatePreferences(user.uid, { timezone: tz.value });
      appStore.set({ prefs: { ...appStore.get().prefs, timezone: tz.value } });
      toast({ title: t('settings.saved'), duration: 2000 });
    } catch (ex) { console.error(ex); toast({ title: friendlyError(ex), type: 'error' }); tz.value = zone; }
  };
  const onLogout = () => requestLogout();

  // Aplikasi & penyimpanan offline
  const dev = el.querySelector('#dev-card');
  const drawDevice = () => {
    const sw = swState(), standalone = isStandalone();
    dev.innerHTML = `<h2 class="card-title" id="dev-t">Aplikasi & penyimpanan offline</h2>
      <div class="device-row"><div><b>Pasang aplikasi</b><p class="muted small">${standalone ? 'Aplikasi sudah terpasang di perangkat ini.' : canInstall() ? 'Pasang agar terbuka seperti aplikasi dan bisa dipakai offline.' : 'Di iPhone/iPad: Bagikan → Tambahkan ke Layar Utama. Di Chrome/Edge desktop: ikon pasang di bilah alamat.'}</p></div>
        ${!standalone && canInstall() ? '<button type="button" class="btn btn-secondary" data-act="install">Pasang aplikasi</button>' : ''}</div>
      <div class="device-row"><div><b>Mode offline</b><p class="muted small">${cacheMode === 'persistent' ? 'Penyimpanan offline aktif (perangkat pribadi): perubahan tetap tersimpan saat offline.' : 'Penyimpanan offline nonaktif (perangkat bersama — masuk tanpa “Ingat saya”).'}</p>
        <p class="muted small">${sw.controlled ? 'Tampilan aplikasi siap dibuka tanpa internet.' : sw.supported ? 'Tampilan aplikasi belum tersimpan untuk offline (butuh HTTPS/localhost; muat ulang sekali saat online).' : 'Browser ini tidak mendukung mode offline.'}</p></div>
        <span class="badge ${cacheMode === 'persistent' ? 'badge-success' : 'badge-neutral'}">${cacheMode === 'persistent' ? 'Aktif' : 'Nonaktif'}</span></div>
      <div class="device-row"><div><b>Data offline di perangkat ini</b><p class="muted small">Hapus salinan data lokal, misalnya di perangkat bersama. Data Anda di server tidak berubah.</p></div>
        <button type="button" class="btn btn-danger" data-act="wipe">Hapus data offline</button></div>`;
  };
  drawDevice();
  const offPwa = subscribePwa(drawDevice);
  const onDev = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'install') { const r = await promptInstall(); if (r === 'dismissed') toast({ title: 'Pemasangan dibatalkan', type: 'info', duration: 2000 }); }
    if (b.dataset.act === 'wipe') requestWipeLocal();
  };
  dev.addEventListener('click', onDev);

  form.addEventListener('submit', onSubmit);
  box.addEventListener('click', onTheme);
  tz.addEventListener('change', onTz);
  el.querySelector('#logout').addEventListener('click', onLogout);
  return () => { offPwa(); form.removeEventListener('submit', onSubmit); box.removeEventListener('click', onTheme); tz.removeEventListener('change', onTz); };
}
