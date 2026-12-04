// Detail proyek: progres, tugas terhubung, dan aksi.
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { progressBar } from '../components/ui.js';
import { esc } from '../utils/helpers.js';
import { dateLabel } from '../utils/date.js';
import { computeProjectProgress } from '../utils/progress.js';
import { progressOpts, getRule } from '../utils/rules.js';
import { friendlyError } from '../services/auth-service.js';
import { getProjects, projectById, setProjectStatus, deleteProject } from '../services/project-service.js';
import { getProjectTasks, getTasksOfProject } from '../services/task-service.js';
import { categoryById } from '../services/category-service.js';
import { openProjectForm } from './project-form.js';
import { openTaskForm } from './task-form.js';
import { statusCell } from './task-ui.js';
import { PROJECT_STATUS_LABEL, projectStatusBadge, projectProgressText } from './project-ui.js';

export function openProjectDetail(id) {
  const p = projectById(id);
  if (!p) return null;
  const r = computeProjectProgress(getProjects(), getProjectTasks(), progressOpts()).get(id);
  const tasks = getTasksOfProject(id);
  const btn = (act, label, cls = 'btn-secondary') => `<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
  const m = openModal({
    title: p.title, size: 'md',
    body: `<div class="stack" style="gap:16px">
      <div><div class="row" style="justify-content:space-between"><b style="font-size:28px">${r.pct == null ? '—' : Math.round(r.pct) + '%'}</b>${projectStatusBadge(p.status)}</div>
        ${r.pct != null ? progressBar(r.pct) : ''}<p class="muted small" style="margin-top:6px">${esc(projectProgressText(r))}</p></div>
      ${p.description ? `<p class="prewrap">${esc(p.description)}</p>` : ''}
      <div class="detail-grid"><span class="muted">Status</span><span>${esc(PROJECT_STATUS_LABEL[p.status])}</span>
        <span class="muted">Kategori</span><span>${esc(categoryById(p.categoryId)?.name || '—')}</span>
        <span class="muted">Mulai</span><span>${p.startKey ? esc(dateLabel(p.startKey)) : '—'}</span><span class="muted">Tenggat</span><span>${p.deadlineKey ? esc(dateLabel(p.deadlineKey)) : '—'}</span></div>
      <div><h3 class="card-title" style="margin-bottom:6px">Tugas proyek (${tasks.length})</h3>${tasks.length
        ? tasks.slice(0, 10).map(t => `<div class="cat-row"><span style="flex:1;min-width:0" class="${t.status === 'completed' ? 'muted' : ''}">${esc(t.title)}</span>${statusCell(t)}</div>`).join('') + (tasks.length > 10 ? `<p class="muted small">+${tasks.length - 10} lainnya</p>` : '')
        : '<p class="muted small">Belum ada tugas. Tambahkan tugas agar progres terhitung.</p>'}</div></div>`,
    footer: [btn('add-task', 'Tambah tugas', 'btn-primary'), btn('edit', 'Ubah'),
      p.status === 'planning' ? btn('start', 'Mulai proyek') : '', p.status === 'in_progress' ? btn('hold', 'Tunda') + btn('complete', 'Tandai selesai') : '',
      p.status === 'on_hold' ? btn('resume', 'Lanjutkan') : '', p.status === 'completed' ? btn('resume', 'Buka kembali') : '', btn('delete', 'Hapus', 'btn-danger')].join('')
  });
  const fail = e => { console.error(e); toast({ title: friendlyError(e), type: 'error' }); };
  const setSt = (st, msg) => setProjectStatus(p, st).then(() => { m.close(true); toast({ title: msg, message: p.title, duration: 3000 }); }).catch(fail);
  m.el.querySelector('.modal-foot').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'add-task': m.close(true); return openTaskForm({ defaults: { projectId: id }, onSaved: () => toast({ title: 'Tugas dibuat', message: p.title, duration: 3000 }) });
      case 'edit': m.close(true); return openProjectForm({ project: p });
      case 'start': case 'resume': return setSt('in_progress', 'Proyek berjalan');
      case 'hold': return setSt('on_hold', 'Proyek ditunda');
      case 'complete': return setSt('completed', 'Proyek selesai');
      case 'delete': {
        const n = tasks.length;
        const ok = await confirmDialog({ title: 'Hapus proyek ini?', message: `“${p.title}” akan dihapus permanen.${n ? ` ${n} tugas akan dilepas dari proyek ini (tugasnya tidak ikut terhapus).` : ''}`, confirmLabel: 'Hapus proyek', cancelLabel: 'Simpan proyek', variant: 'danger' });
        if (ok) deleteProject(p).then(() => { m.close(true); toast({ title: 'Proyek dihapus', type: 'info', duration: 3000 }); }).catch(fail);
      }
    }
  });
  return m;
}
