// Halaman Proyek: kartu proyek dengan progres dari tugas terhubung.
import { pageHeader, emptyState, errorState, skeletonRows, progressBar } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { esc } from '../utils/helpers.js';
import { dateKey, dateLabel, addDays } from '../utils/date.js';
import { weekKeys } from '../utils/stats.js';
import { appStore } from '../store.js';
import { computeProjectProgress } from '../utils/progress.js';
import { progressOpts, getRule } from '../utils/rules.js';
import { friendlyError } from '../services/auth-service.js';
import { subscribeProjects, getProjects, getProjectMeta } from '../services/project-service.js';
import { subscribeTasks, getProjectTasks, getTaskMeta, getRecentCompleted, loadRecentCompleted, restartTaskSync } from '../services/task-service.js';
import { categoryById, subscribeCategories } from '../services/category-service.js';
import { openProjectForm } from './project-form.js';
import { playEnter, burst } from '../utils/fx.js';
import { openProjectDetail } from './project-detail.js';
import { PROJECT_STATUS_LABEL, projectStatusBadge, projectProgressText, projectIcon, projectColor } from './project-ui.js';

const TABS = [['all', 'Semua'], ['in_progress', 'Berjalan'], ['planning', 'Perencanaan'], ['completed', 'Selesai'], ['on_hold', 'Ditunda']];

export function render(el) {
  const f = { tab: 'all', sort: 'updated' };
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  el.innerHTML = pageHeader({
    title: 'Proyek', subtitle: 'Beri setiap ide jalur yang jelas dari awal sampai selesai.',
    action: '<button type="button" class="btn btn-primary" id="new-project" aria-label="Proyek baru"><i data-lucide="plus"></i><span class="hide-sm">Proyek baru</span></button>'
  }) + `<div class="row" style="justify-content:space-between;margin-bottom:16px"><div class="tabs" id="ptabs" role="tablist" aria-label="Status proyek"></div>
      <select id="p-sort" class="input" style="width:auto" aria-label="Urutkan"><option value="updated">Terakhir diperbarui</option><option value="deadline">Tenggat terdekat</option><option value="title">Nama (A–Z)</option></select></div>
    <div id="plist"></div><div id="pnote"></div>`;
  const $ = s => el.querySelector(s);
  el.querySelector('#new-project').addEventListener('click', () => openProjectForm({ onSaved: () => toast({ title: 'Proyek dibuat', duration: 2500 }) }));

  function draw() {
    const pm = getProjectMeta(), tm = getTaskMeta();
    const err = pm.error || tm.projLinkedError;
    if (err) { $('#plist').innerHTML = `<section class="card">${errorState({ title: 'Tidak dapat memuat proyek', message: friendlyError(err) })}</section>`; return; }
    if (!pm.loaded || !tm.projLinkedLoaded) { $('#plist').innerHTML = `<section class="card">${skeletonRows(3)}</section>`; return; }
    const all = getProjects(), prog = computeProjectProgress(all, getProjectTasks(), progressOpts()), today = dateKey();
    $('#ptabs').innerHTML = TABS.map(([k, l]) => { const n = k === 'all' ? all.length : all.filter(p => p.status === k).length;
      return k === 'on_hold' && !n ? '' : `<button type="button" class="tab" role="tab" data-tab="${k}" aria-selected="${f.tab === k}">${l}<small>${n}</small></button>`; }).join('');
    let list = all.filter(p => f.tab === 'all' || p.status === f.tab);
    list = [...list].sort((a, b) => f.sort === 'title' ? a.title.localeCompare(b.title, 'id')
      : f.sort === 'deadline' ? (a.deadlineKey || '9999').localeCompare(b.deadlineKey || '9999') : (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!list.length) {
      $('#plist').innerHTML = `<section class="card">${all.length ? emptyState({ title: 'Tidak ada proyek di sini.', message: 'Ubah tab status.' })
        : emptyState({ art: 'projects', title: 'Belum ada proyek.', message: 'Mulai dari satu ide, lalu pecah menjadi tugas.', action: '<button type="button" class="btn btn-primary" data-act="new">+ Buat proyek pertama</button>' })}</section>`;
    } else {
      $('#plist').innerHTML = `<div class="grid-cards">${list.map(p => { const r = prog.get(p.id), cat = categoryById(p.categoryId), late = p.deadlineKey && p.deadlineKey < today && p.status !== 'completed';
        return `<button type="button" class="card pcard" data-id="${esc(p.id)}"><div class="row" style="justify-content:space-between;width:100%">${projectIcon(p, cat)}${projectStatusBadge(p.status)}</div>
          <b class="pcard-title">${esc(p.title)}</b>${p.description ? `<span class="muted small pcard-desc">${esc(p.description)}</span>` : ''}
          ${cat ? `<span class="small" style="color:${esc(projectColor(cat))};font-weight:500">${esc(cat.name)}</span>` : ''}
          <div class="row" style="justify-content:space-between;width:100%"><span class="muted small">${esc(projectProgressText(r))}</span><b class="small">${r.pct == null ? '' : Math.round(r.pct) + '%'}</b></div>
          ${r.pct != null ? progressBar(r.pct, p.status === 'completed' ? 'success' : 'primary') : ''}
          <span class="small ${late ? 'overdue-text' : 'muted'}">${p.deadlineKey ? 'Tenggat ' + esc(dateLabel(p.deadlineKey)) : 'Tanpa tenggat'}</span></button>`; }).join('')}</div>`;
    }
    // Catatan nyata (bukan teks tiruan): jumlah tugas proyek yang selesai minggu ini
    const wk = new Set(weekKeys(today, appStore.get().prefs?.weekStartsOn ?? 1)), ids = new Set(all.map(p => p.id));
    const n = getRecentCompleted().filter(t => t.projectId && ids.has(t.projectId) && t.completedAt && wk.has(dateKey(t.completedAt))).length;
    $('#pnote').innerHTML = n ? `<p class="notice notice-ok" style="margin-top:16px">Proyek Anda maju lewat ${n} tugas selesai minggu ini.</p>` : '';
    reveal();
  }

  $('#ptabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { f.tab = b.dataset.tab; draw(); } });
  $('#p-sort').addEventListener('change', e => { f.sort = e.target.value; draw(); });
  $('#plist').addEventListener('click', e => {
    if (e.target.closest('[data-retry]')) { restartTaskSync(); return; }
    if (e.target.closest('[data-act=new]')) { openProjectForm(); return; }
    const c = e.target.closest('[data-id]'); if (c) openProjectDetail(c.dataset.id);
  });

  draw();
  loadRecentCompleted(addDays(dateKey(), -getRule('statsHistoryDays')));
  const offs = [subscribeProjects(draw), subscribeTasks(draw), subscribeCategories(draw)];
  return () => offs.forEach(o => o());
}
