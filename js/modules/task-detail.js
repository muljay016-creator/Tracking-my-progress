// Detail tugas + aksi cepat (mulai, selesai, buka kembali, batalkan, ubah, hapus).
import { openModal, confirmDelete } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { esc } from '../utils/helpers.js';
import { formatDue, getTimeZone, isOverdue, timeLabel } from '../utils/date.js';
import { friendlyError } from '../services/auth-service.js';
import { findTask, changeStatus, deleteTask } from '../services/task-service.js';
import { categoryById } from '../services/category-service.js';
import { goalById } from '../services/goal-service.js';
import { projectById } from '../services/project-service.js';
import { openTaskForm } from './task-form.js';
import { statusCell, priorityCell, categoryCell } from './task-ui.js';

const dt = d => (d ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: getTimeZone() }).format(d) : '—');
const mins = n => (n == null ? '—' : `${n} menit`);

export function openTaskDetail(id) {
  const task = findTask(id);
  if (!task) return null;
  const open = task.status === 'todo' || task.status === 'in_progress';
  const due = task.dueDateKey ? formatDue(task) : 'Tanpa tenggat';
  const btn = (act, label, cls = 'btn-secondary') => `<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
  const actions = [
    task.status === 'todo' ? btn('start', 'Mulai kerjakan', 'btn-secondary') : '',
    open ? btn('complete', 'Selesaikan', 'btn-primary') : btn('reopen', 'Buka kembali', 'btn-primary'),
    btn('edit', 'Ubah'), open ? btn('cancel', 'Batalkan tugas') : '', btn('delete', 'Hapus', 'btn-danger')
  ].join('');

  const m = openModal({
    title: task.title, size: 'md',
    body: `<div class="detail-grid">
        <span class="muted">Status</span><span>${statusCell(task)}</span>
        <span class="muted">Prioritas</span><span>${priorityCell(task)}</span>
        <span class="muted">Kategori</span><span>${categoryCell(categoryById(task.categoryId))}</span>
        <span class="muted">Target</span><span>${esc(goalById(task.goalId)?.title || '—')}</span>
        <span class="muted">Proyek</span><span>${esc(projectById(task.projectId)?.title || '—')}</span>
        <span class="muted">Tenggat</span><span class="${isOverdue(task) ? 'overdue-text' : ''}">${esc(due)}</span>
        ${task.scheduledStart && task.scheduledEnd ? `<span class="muted">Jadwal</span><span>${esc(timeLabel(task.scheduledStart))} – ${esc(timeLabel(task.scheduledEnd))}</span>` : ''}
        <span class="muted">Estimasi</span><span>${esc(mins(task.estimatedMinutes))}</span>
        <span class="muted">Waktu aktual</span><span>${esc(mins(task.actualMinutes))}</span>
        <span class="muted">Dibuat</span><span>${esc(dt(task.createdAt))}</span>
        ${task.status === 'completed' ? `<span class="muted">Selesai</span><span>${esc(dt(task.completedAt))}</span>` : ''}
      </div>
      ${task.description ? `<h3 class="card-title" style="margin:20px 0 6px">Deskripsi</h3><p class="prewrap">${esc(task.description)}</p>` : ''}
      ${task.notes ? `<h3 class="card-title" style="margin:20px 0 6px">Catatan pengerjaan</h3><p class="prewrap">${esc(task.notes)}</p>` : ''}`,
    footer: actions
  });

  const run = async (fn, okMsg, undoStatus) => {
    try {
      await fn();
      m.close(true);
      toast({
        title: okMsg, message: task.title, duration: 5000, ...(undoStatus ? {
          actionLabel: 'Urungkan',
          onAction: () => { const cur = findTask(task.id); if (cur) changeStatus(cur, undoStatus).catch(e => toast({ title: friendlyError(e), type: 'error' })); }
        } : {})
      });
    } catch (e) { console.error(e); toast({ title: friendlyError(e), type: 'error' }); }
  };

  m.el.querySelector('.modal-foot').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    switch (b.dataset.act) {
      case 'start': return run(() => changeStatus(task, 'in_progress'), 'Tugas dimulai', task.status);
      case 'complete': return run(() => changeStatus(task, 'completed'), 'Tugas selesai', task.status);
      case 'reopen': return run(() => changeStatus(task, 'todo'), 'Tugas dibuka kembali');
      case 'cancel': return run(() => changeStatus(task, 'cancelled'), 'Tugas dibatalkan', task.status);
      case 'edit': m.close(true); return openTaskForm({ task });
      case 'delete': if (await confirmDelete(task.title, 'tugas')) return run(() => deleteTask(task), 'Tugas dihapus');
    }
  });
  return m;
}
