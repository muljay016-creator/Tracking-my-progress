// Menu "Lainnya" (mobile): rute yang tidak muat di bottom nav.
import { pageHeader } from '../components/ui.js';
import { moreItems } from '../nav.js';
import { esc } from '../utils/helpers.js';
import { t } from '../i18n/id.js';
import { openPalette } from '../components/palette.js';

export function render(el) {
  el.innerHTML = pageHeader({ title: t('nav.more'), subtitle: t('more.subtitle') }) +
    `<div class="stack" style="gap:12px"><button type="button" class="card menu-link" id="more-search" style="text-align:left"><i data-lucide="search"></i><div><b>Pencarian cepat</b><span class="muted small">Cari tugas, target, proyek, atau jalankan perintah</span></div><i data-lucide="chevron-right"></i></button>${moreItems.map(([path, r]) => `
      <a class="card menu-link" href="#/${path}">
        <i data-lucide="${r.icon}"></i>
        <div><b>${esc(t(r.title))}</b><span class="muted small">${esc(t(r.desc))}</span></div>
        <i data-lucide="chevron-right"></i>
      </a>`).join('')}</div>`;
  el.querySelector('#more-search').addEventListener('click', openPalette);
}
