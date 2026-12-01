import { pageHeader, emptyState } from '../components/ui.js';
import { appStore } from '../store.js';
import { greeting } from '../utils/date.js';
import { t } from '../i18n/id.js';

// Phase 5 mengisi kartu statistik dari data nyata. Sekarang: tanpa angka dummy.
export function render(el) {
  const name = appStore.get().user?.name?.split(' ')[0];
  el.innerHTML = pageHeader({
    title: t('nav.overview'),
    subtitle: `${greeting()}${name ? ', ' + name : ''}. ${t('dashboard.tagline')}`
  }) + `<section class="card">${emptyState({ title: t('placeholder.title'), message: t('placeholder.text', { phase: 5 }) })}</section>`;
}
