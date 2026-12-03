// Potongan tampilan bersama untuk proyek.
import { badge } from '../components/ui.js';
import { esc } from '../utils/helpers.js';

export const PROJECT_STATUS_LABEL = { planning: 'Perencanaan', in_progress: 'Berjalan', completed: 'Selesai', on_hold: 'Ditunda' };
const TONE = { planning: 'neutral', in_progress: 'primary', completed: 'success', on_hold: 'warning' };
export const projectStatusBadge = s => badge(PROJECT_STATUS_LABEL[s] || s, TONE[s] || 'neutral');
export const projectProgressText = r => (r?.pct == null ? 'Belum memiliki aktivitas' : `${r.done} / ${r.total} tugas`);
export const projectColor = cat => cat?.color || '#6254D9';
export const projectIcon = (p, cat) => `<span class="pcard-ic" style="background:${esc(projectColor(cat))}22;color:${esc(projectColor(cat))}" aria-hidden="true">${esc((p.title || '?').trim().charAt(0).toUpperCase())}</span>`;
