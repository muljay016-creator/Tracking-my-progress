// Potongan tampilan bersama untuk tugas (daftar & detail).
import { badge } from '../components/ui.js';
import { esc } from '../utils/helpers.js';
import { isOverdue } from '../utils/date.js';

export const STATUS_LABEL = { todo: 'Belum mulai', in_progress: 'Berjalan', completed: 'Selesai', cancelled: 'Dibatalkan' };
export const PRIORITY_LABEL = { low: 'Rendah', medium: 'Sedang', high: 'Tinggi' };

export function statusCell(task) {
  if (isOverdue(task)) return badge('Terlambat', 'danger');
  if (task.status === 'in_progress') return badge(STATUS_LABEL.in_progress, 'primary');
  if (task.status === 'completed') return badge(STATUS_LABEL.completed, 'success');
  if (task.status === 'cancelled') return badge(STATUS_LABEL.cancelled, 'neutral');
  return `<span class="muted">○ ${STATUS_LABEL.todo}</span>`;
}

export const priorityCell = task =>
  task.priority === 'high' ? badge(PRIORITY_LABEL.high, 'warning') : `<span class="muted">${esc(PRIORITY_LABEL[task.priority] || '')}</span>`;

export const categoryCell = cat => cat
  ? `<span class="tcat"><i class="dot" style="background:${esc(cat.color)}"></i>${esc(cat.name)}</span>`
  : `<span class="muted">Tanpa kategori</span>`;
