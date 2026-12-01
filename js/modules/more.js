// Menu "Lainnya" (mobile): rute yang tidak muat di bottom nav.
import { pageHeader } from '../components/ui.js';
import { moreItems } from '../nav.js';
import { esc } from '../utils/helpers.js';
import { t } from '../i18n/id.js';

export function render(el) {
  el.innerHTML = pageHeader({ title: t('nav.more'), subtitle: t('more.subtitle') }) +
    `<div class="stack" style="gap:12px">${moreItems.map(([path, r]) => `
      <a class="card menu-link" href="#/${path}">
        <i data-lucide="${r.icon}"></i>
        <div><b>${esc(t(r.title))}</b><span class="muted small">${esc(t(r.desc))}</span></div>
        <i data-lucide="chevron-right"></i>
      </a>`).join('')}</div>`;
}
