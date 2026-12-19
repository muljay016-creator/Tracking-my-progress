// Komponen UI kecil yang dapat dipakai ulang. Semua mengembalikan string HTML (teks selalu di-escape).
import { esc, icon } from '../utils/helpers.js';
import { t } from '../i18n/id.js';
import { art as artSvg } from './art.js';

export const pageHeader = ({ title, subtitle = '', action = '' }) => `
  <header class="page-head">
    <div>
      <p class="brand-eyebrow">Learning Tracker</p>
      <h1 id="page-title">${esc(title)}</h1>
      ${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}
    </div>
    ${action}
  </header>`;

export const badge = (text, tone = 'primary') => `<span class="badge badge-${esc(tone)}">${esc(text)}</span>`;

// value: 0-100, atau null jika belum ada aktivitas (jangan tampilkan 0% / 100% palsu)
export function progressBar(value, tone = 'primary') {
  if (value == null) return `<p class="muted small">Belum memiliki aktivitas</p>`;
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return `<div class="progress progress-${esc(tone)}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><i style="width:${v}%"></i></div>`;
}

export const emptyState = ({ title = t('state.emptyTitle'), message = t('state.emptyText'), action = '', art = '' } = {}) =>
  `<div class="state">${art ? artSvg(art) : ''}<h2>${esc(title)}</h2><p class="muted">${esc(message)}</p>${action}</div>`;

export const errorState = ({ title = t('state.errorTitle'), message = t('state.errorText') } = {}) =>
  `<div class="state" role="alert">${icon('cloud-off')}<h2>${esc(title)}</h2><p class="muted">${esc(message)}</p>
   <button type="button" class="btn btn-secondary" data-retry>${esc(t('common.retry'))}</button></div>`;

export function skeletonRows(n = 3) {
  const row = `<div class="skeleton-row"><div class="sk" style="width:36px;height:36px"></div><div style="flex:1;display:grid;gap:8px"><div class="sk" style="height:12px;width:70%"></div><div class="sk" style="height:10px;width:45%"></div></div></div>`;
  return `<div aria-busy="true" aria-label="${esc(t('common.loading'))}">${row.repeat(n)}</div>`;
}

export const skeletonPage = () => `
  <div aria-busy="true">
    <div class="sk" style="height:32px;width:240px;margin-bottom:12px"></div>
    <div class="sk" style="height:14px;width:320px;margin-bottom:28px"></div>
    <div class="card">${skeletonRows(4)}</div>
  </div>`;

// Halaman sementara untuk modul yang belum dibangun (tanpa angka dummy, tanpa tombol palsu)
export function placeholderPage(el, { title, subtitle, phase }) {
  el.innerHTML = pageHeader({ title: t(title), subtitle: t(subtitle) }) +
    `<section class="card">${emptyState({ title: t('placeholder.title'), message: t('placeholder.text', { phase }) })}</section>`;
}

// Chip ikon pada kartu KPI (berdasarkan label). Ikon Lucide dirender oleh refreshIcons().
const KPI_ICONS = {
  'Tugas selesai hari ini': ['circle-check', 'primary'], 'Waktu tercatat minggu ini': ['clock', 'info'], 'Target aktif': ['target', 'success'],
  'Streak saat ini': ['flame', 'warning'], 'Tugas terlambat': ['alarm-clock', 'danger'], 'Konsistensi bulan ini': ['gauge', 'primary'],
  'Kebiasaan aktif': ['repeat', 'success'], 'Tugas selesai': ['circle-check', 'primary'], 'Tingkat penyelesaian': ['gauge', 'info'],
  'Waktu tercatat': ['clock', 'info'], 'Konsistensi kebiasaan': ['repeat', 'success'], 'Target bergerak': ['target', 'success']
};
export const kpiIcon = label => { const k = KPI_ICONS[label]; return k ? `<span class="k-ic k-ic-${k[1]}" aria-hidden="true"><i data-lucide="${k[0]}"></i></span>` : ''; };
