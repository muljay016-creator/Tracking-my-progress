// Detail goal: progres, tugas terhubung, turunan, dan aksi.
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { progressBar, badge } from '../components/ui.js';
import { esc } from '../utils/helpers.js';
import { rangeLabel } from '../utils/date.js';
import { computeGoalProgress } from '../utils/progress.js';
import { progressOpts, getRule } from '../utils/rules.js';
import { friendlyError } from '../services/auth-service.js';
import { getGoals, goalById, setGoalStatus, setManualCurrent, deleteGoal, countLinks } from '../services/goal-service.js';
import { getLinkedTasks, getTasksOfGoal } from '../services/task-service.js';
import { openGoalForm } from './goal-form.js';
import { openTaskForm } from './task-form.js';
import { statusCell } from './task-ui.js';
import { PERIOD_LABEL, MODE_LABEL, GOAL_STATUS_LABEL, progressText, pctText, lowerPeriod, sortByRank } from './goal-ui.js';

export function openGoalDetail(id) {
  const goal = goalById(id);
  if (!goal) return null;
  const p = computeGoalProgress(getGoals(), getLinkedTasks(), progressOpts()).get(id);
  const kids = getGoals().filter(g => g.parentGoalId === id).sort(sortByRank);
  const tasks = getTasksOfGoal(id);
  const parent = goalById(goal.parentGoalId);
  const btn = (act, label, cls = 'btn-secondary') => `<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
  const ready = getRule('suggestComplete') && goal.status === 'active' && p?.pct != null && p.pct >= 100;

  const m = openModal({
    title: goal.title, size: 'md',
    body: `<div class="stack" style="gap:16px">
      <div><div class="row" style="justify-content:space-between"><b style="font-size:28px">${esc(pctText(p))}</b>${ready ? badge('Siap ditandai tercapai', 'success') : ''}</div>
        ${p?.pct != null ? progressBar(p.pct) : ''}<p class="muted small" style="margin-top:6px">${esc(progressText(goal, p))}</p></div>
      ${goal.description ? `<p class="prewrap">${esc(goal.description)}</p>` : ''}
      <div class="detail-grid">
        <span class="muted">Periode</span><span>${esc(PERIOD_LABEL[goal.periodType])} · ${esc(rangeLabel(goal))}</span>
        <span class="muted">Status</span><span>${esc(GOAL_STATUS_LABEL[goal.status])}${goal.pinned ? ' · North Star' : ''}</span>
        <span class="muted">Induk</span><span>${parent ? esc(parent.title) : '—'}</span>
        <span class="muted">Pengukuran</span><span>${esc(MODE_LABEL[goal.mode])}</span>
      </div>
      ${goal.mode === 'manual' ? `<form id="manual-form" class="row" style="flex-wrap:nowrap;align-items:flex-end" novalidate>
          <div class="field" style="flex:1"><label for="mf-cur">Perbarui capaian${goal.unit ? ` (${esc(goal.unit)})` : ''}</label>
          <input class="input" id="mf-cur" name="current" inputmode="decimal" value="${esc(goal.current ?? 0)}" aria-describedby="mf-err"><span class="field-error" id="mf-err" data-err="current" role="alert"></span></div>
          <button class="btn btn-primary" type="submit">Simpan</button></form>` : ''}
      ${goal.mode === 'tasks' ? `<div><h3 class="card-title" style="margin-bottom:6px">Tugas terhubung (${tasks.length})</h3>${tasks.length
        ? tasks.slice(0, 8).map(t => `<div class="cat-row"><span style="flex:1;min-width:0" class="${t.status === 'completed' ? 'muted' : ''}">${esc(t.title)}</span>${statusCell(t)}</div>`).join('') + (tasks.length > 8 ? `<p class="muted small">+${tasks.length - 8} lainnya</p>` : '')
        : '<p class="muted small">Belum ada tugas. Tambahkan tugas agar progres terhitung.</p>'}</div>` : ''}
      ${kids.length ? `<div><h3 class="card-title" style="margin-bottom:6px">Target turunan (${kids.length})</h3>${kids.map(k => `<div class="cat-row"><span style="flex:1;min-width:0">${esc(k.title)}</span><span class="muted small">${esc(PERIOD_LABEL[k.periodType])}</span></div>`).join('')}</div>` : ''}
    </div>`,
    footer: [
      goal.mode === 'tasks' && goal.status === 'active' ? btn('add-task', 'Tambah tugas', 'btn-primary') : '',
      lowerPeriod(goal.periodType) ? btn('add-child', 'Tambah turunan') : '',
      btn('edit', 'Ubah'),
      goal.status === 'active' ? btn('complete', 'Tandai tercapai') + btn('archive', 'Arsipkan') : btn('reactivate', 'Aktifkan kembali'),
      btn('delete', 'Hapus', 'btn-danger')
    ].join('')
  });

  const done = (msg, undoFn) => { m.close(true); toast({ title: msg, message: goal.title, duration: 4000, ...(undoFn ? { actionLabel: 'Urungkan', onAction: undoFn } : {}) }); };
  const fail = e => { console.error(e); toast({ title: friendlyError(e), type: 'error' }); };
  const setStatus = (st, msg, back) => setGoalStatus(goal, st).then(() => done(msg, back && (() => setGoalStatus(goalById(id) || goal, back).catch(fail)))).catch(fail);

  m.el.querySelector('.modal-foot').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'add-task': m.close(true); return openTaskForm({ defaults: { goalId: id }, onSaved: () => toast({ title: 'Tugas dibuat', message: goal.title, duration: 3000 }) });
      case 'add-child': m.close(true); return openGoalForm({ defaults: { parentGoalId: id, periodType: lowerPeriod(goal.periodType) } });
      case 'edit': m.close(true); return openGoalForm({ goal });
      case 'complete': return setStatus('completed', 'Target tercapai', 'active');
      case 'archive': return setStatus('archived', 'Target diarsipkan', 'active');
      case 'reactivate': return setStatus('active', 'Target diaktifkan kembali');
      case 'delete': {
        const n = countLinks(id);
        const parts = [];
        if (n.children) parts.push(`${n.children} target turunan akan menjadi target tanpa induk`);
        if (n.tasks) parts.push(`${n.tasks} tugas akan dilepas dari target ini`);
        const ok = await confirmDialog({
          title: 'Hapus target ini?',
          message: `“${goal.title}” akan dihapus permanen.${parts.length ? ' ' + parts.join(' dan ') + ' (tidak ada yang ikut terhapus).' : ''}`,
          confirmLabel: 'Hapus target', cancelLabel: 'Simpan target', variant: 'danger'
        });
        if (ok) deleteGoal(goal).then(() => done('Target dihapus')).catch(fail);
      }
    }
  });

  m.el.querySelector('#manual-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    form.querySelector('[data-err]').textContent = '';
    try { await setManualCurrent(goal, form.elements.current.value); done('Capaian diperbarui'); }
    catch (err) { if (err.errors) form.querySelector('[data-err]').textContent = err.errors.current; else fail(err); }
  });
  return m;
}
