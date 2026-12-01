// Phase 1: hanya tema (fungsional). Profil, zona waktu, notifikasi dihubungkan ke Firestore di Phase 2/8.
import { pageHeader } from '../components/ui.js';
import { getTheme, setTheme } from '../utils/theme.js';
import { toast } from '../components/toast.js';
import { esc } from '../utils/helpers.js';
import { t } from '../i18n/id.js';

const MODES = [['light', 'settings.light'], ['dark', 'settings.dark'], ['system', 'settings.system']];

const options = () => MODES.map(([m, k]) =>
  `<button type="button" class="theme-opt" data-theme="${m}" aria-pressed="${getTheme() === m}">${esc(t(k))}</button>`).join('');

export function render(el) {
  el.innerHTML = pageHeader({ title: t('nav.settings'), subtitle: t('settings.subtitle') }) + `
    <section class="card stack" style="gap:16px;max-width:640px">
      <div><h2 class="card-title">${esc(t('settings.appearance'))}</h2><p class="muted">${esc(t('settings.appearanceHint'))}</p></div>
      <div class="row" id="theme-options">${options()}</div>
    </section>`;

  const box = el.querySelector('#theme-options');
  const onClick = e => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    setTheme(b.dataset.theme);
    box.innerHTML = options();
    toast({ title: t('settings.themeSaved'), duration: 2500 });
  };
  box.addEventListener('click', onClick);
  return () => box.removeEventListener('click', onClick);
}
