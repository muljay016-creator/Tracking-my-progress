// Halaman Tugas: statistik, tab, filter, pencarian (di klien), daftar, buat/ubah/detail.
import { pageHeader, emptyState, errorState, skeletonRows } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { esc, debounce, refreshIcons } from '../utils/helpers.js';
import { dateKey, addDays, formatDue, isOverdue } from '../utils/date.js';
import { friendlyError } from '../services/auth-service.js';
import {
  subscribeTasks, getOpenTasks, getCompletedTasks, getCancelledTasks, getTaskMeta, findTask,
  changeStatus, deleteTask, loadClosed, restartTaskSync
} from '../services/task-service.js';
import { getCategories, categoryById, subscribeCategories } from '../services/category-service.js';
import { openTaskForm } from './task-form.js';
import { openTaskDetail } from './task-detail.js';
import { openNewTask, toggleTask, quickAddTask } from './task-actions.js';
import { getRule } from '../utils/rules.js';
import { playEnter } from '../utils/fx.js';
import { openCategoryManager } from './categories.js';
import { statusCell, priorityCell, categoryCell, PRIORITY_LABEL } from './task-ui.js';

const TABS = [['all', 'Semua'], ['today', 'Hari ini'], ['upcoming', 'Mendatang'], ['completed', 'Selesai']];
const STATUS_FILTER = [['', 'Semua status'], ['todo', 'Belum mulai'], ['in_progress', 'Berjalan'], ['overdue', 'Terlambat'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan']];
const DUE_FILTER = [['', 'Semua tenggat'], ['today', 'Hari ini'], ['week', '7 hari ke depan'], ['overdue', 'Terlambat'], ['none', 'Tanpa tenggat']];
const optHtml = (list, sel) => list.map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');

export function render(el, { query }) {
  const PAGE = getRule('taskPageSize');
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  const f = { tab: TABS.some(([k]) => k === query.tab) ? query.tab : 'all', q: query.q || '', category: '', priority: '', status: '', due: '', limit: PAGE };

  el.innerHTML = pageHeader({
    title: 'Tugas', subtitle: 'Ubah niat menjadi langkah kecil yang bermakna.',
    action: '<button type="button" class="btn btn-primary" id="new-task" aria-label="Buat tugas"><i data-lucide="plus"></i><span class="hide-sm">Buat tugas</span></button>'
  }) + `
    <form id="quick-add" class="quick-add" autocomplete="off"><i data-lucide="plus"></i>
      <input id="qa-input" type="text" maxlength="200" placeholder="Tambah tugas cepat… ketik lalu tekan Enter" aria-label="Tambah tugas cepat"><kbd>Enter</kbd></form>
    <div class="stats" id="stats"></div>
    <div class="tabs" id="tabs" role="tablist" aria-label="Tampilan tugas" style="margin-bottom:16px"></div>
    <section class="card" style="padding:0">
      <div class="filters">
        <label class="search search-lite"><i data-lucide="search"></i>
          <input id="f-q" type="search" placeholder="Cari tugas…" aria-label="Cari tugas" value="${esc(f.q)}"></label>
        <select id="f-cat" class="input" aria-label="Filter kategori"></select>
        <select id="f-prio" class="input" aria-label="Filter prioritas">${optHtml([['', 'Semua prioritas'], ...Object.entries(PRIORITY_LABEL)], '')}</select>
        <select id="f-status" class="input" aria-label="Filter status">${optHtml(STATUS_FILTER, '')}</select>
        <select id="f-due" class="input" aria-label="Filter tenggat">${optHtml(DUE_FILTER, '')}</select>
        <button type="button" class="btn btn-secondary" id="manage-cats">Kelola kategori</button>
      </div>
      <div id="list"></div>
    </section>`;

  const $ = id => el.querySelector(id);
  const listEl = $('#list');

  /* ---------- data tampilan ---------- */
  const source = () => {
    if (f.status === 'completed' || f.tab === 'completed') return { kind: 'completed', items: getCompletedTasks() };
    if (f.status === 'cancelled') return { kind: 'cancelled', items: getCancelledTasks() };
    return { kind: 'open', items: getOpenTasks() };
  };

  function visible() {
    const { kind, items } = source();
    const today = dateKey(), q = f.q.trim().toLowerCase();
    let r = items;
    if (kind === 'open') {
      if (f.tab === 'today') r = r.filter(x => x.dueDateKey === today);
      else if (f.tab === 'upcoming') r = r.filter(x => x.dueDateKey && x.dueDateKey > today);
      if (f.status === 'todo' || f.status === 'in_progress') r = r.filter(x => x.status === f.status);
      if (f.status === 'overdue') r = r.filter(x => isOverdue(x));
    }
    if (f.category) r = r.filter(x => (f.category === '__none' ? !categoryById(x.categoryId) : x.categoryId === f.category));
    if (f.priority) r = r.filter(x => x.priority === f.priority);
    if (f.due) {
      const wk = addDays(today, 7);
      r = r.filter(x => f.due === 'none' ? !x.dueDateKey
        : f.due === 'today' ? x.dueDateKey === today
        : f.due === 'week' ? !!x.dueDateKey && x.dueDateKey >= today && x.dueDateKey <= wk
        : isOverdue(x));
    }
    if (q) r = r.filter(x => [x.title, x.description, x.notes, categoryById(x.categoryId)?.name || ''].join(' ').toLowerCase().includes(q));
    return { kind, items: r };
  }

  /* ---------- render bagian dinamis ---------- */
  function drawStats() {
    const open = getOpenTasks(), meta = getTaskMeta();
    const done = meta.completedCount;
    const cell = (n, label, cls = '') => `<div class="card stat"><b class="${cls}">${n ?? '–'}</b><span>${label}</span></div>`;
    const loaded = meta.loaded && !meta.error;
    const overdue = open.filter(x => isOverdue(x)).length;
    $('#stats').innerHTML =
      cell(loaded && done != null ? open.length + done : null, 'Total tugas') +
      cell(loaded ? open.filter(x => x.status === 'in_progress').length : null, 'Berjalan') +
      cell(done, 'Selesai') + cell(loaded ? overdue : null, 'Terlambat', overdue ? 'overdue-text' : '');
  }

  function drawTabs() {
    const open = getOpenTasks(), today = dateKey(), meta = getTaskMeta();
    const counts = { all: open.length, today: open.filter(x => x.dueDateKey === today).length, upcoming: null, completed: meta.completedCount };
    $('#tabs').innerHTML = TABS.map(([k, l]) =>
      `<button type="button" class="tab" role="tab" data-tab="${k}" aria-selected="${f.tab === k}">${l}${counts[k] != null ? `<small>${counts[k]}</small>` : ''}</button>`).join('');
  }

  function drawCatSelect() {
    const cur = f.category;
    $('#f-cat').innerHTML = `<option value="">Semua kategori</option>${getCategories().map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}<option value="__none">Tanpa kategori</option>`;
    $('#f-cat').value = [...$('#f-cat').options].some(o => o.value === cur) ? cur : '';
    f.category = $('#f-cat').value;
  }

  const row = x => {
    const done = x.status === 'completed', over = isOverdue(x);
    return `<li class="trow ${done ? 'done' : ''} ${!done && over ? 'is-over' : !done && x.priority === 'high' ? 'is-high' : ''}" data-id="${esc(x.id)}">
      <button type="button" class="tcheck" role="checkbox" aria-checked="${done}" data-act="toggle" ${x.status === 'cancelled' ? 'disabled' : ''}
        aria-label="${esc((done ? 'Buka kembali: ' : 'Selesaikan: ') + x.title)}">${done ? '<i data-lucide="check"></i>' : ''}</button>
      <button type="button" class="ttitle" data-act="open"><span>${esc(x.title)}</span></button>
      <div class="tmeta">${categoryCell(categoryById(x.categoryId))}<span>${priorityCell(x)}</span>
        <span class="${over ? 'overdue-text' : 'muted'}">${esc(formatDue(x) || '—')}</span><span>${statusCell(x)}</span></div></li>`;
  };

  function drawList() {
    const meta = getTaskMeta(), { kind, items } = visible();
    if (meta.error) { listEl.innerHTML = `<div style="padding:24px">${errorState({ title: 'Tidak dapat memuat tugas', message: friendlyError(meta.error) })}</div>`; return; }
    if (!meta.loaded) { listEl.innerHTML = `<div style="padding:8px 20px">${skeletonRows(5)}</div>`; return; }
    if (kind !== 'open' && meta.closedError) { listEl.innerHTML = `<div style="padding:24px">${errorState({ title: 'Tidak dapat memuat riwayat', message: friendlyError(meta.closedError) })}</div>`; return; }
    if (kind !== 'open' && !meta.closedLoaded) { listEl.innerHTML = `<div style="padding:8px 20px">${skeletonRows(4)}</div>`; return; }

    const anyTask = getOpenTasks().length || meta.completedCount || getCancelledTasks().length;
    if (!items.length) {
      listEl.innerHTML = `<div style="padding:28px 24px">${!anyTask && meta.closedLoaded
        ? emptyState({ art: 'tasks', title: 'Belum ada tugas.', message: 'Hal besar dimulai dari satu langkah kecil. Buat tugas pertama Anda.', action: '<button type="button" class="btn btn-primary" data-act="new">+ Buat tugas pertama</button>' })
        : emptyState({ art: 'generic', title: 'Tidak ada tugas yang cocok.', message: 'Coba ubah atau reset filter.', action: '<button type="button" class="btn btn-secondary" data-act="reset">Reset filter</button>' })}</div>`;
      return;
    }
    const shown = items.slice(0, f.limit);
    const more = shown.length < items.length ? '<button type="button" class="btn btn-secondary" data-act="more">Tampilkan lebih banyak</button>'
      : (kind === 'completed' && meta.hasMoreCompleted ? `<button type="button" class="btn btn-secondary" data-act="more-completed" ${meta.loadingClosed ? 'disabled' : ''}>Muat lebih banyak</button>` : '');
    listEl.innerHTML = `<div class="thead" aria-hidden="true"><span></span><span>Nama tugas</span><span>Kategori</span><span>Prioritas</span><span>Tenggat</span><span>Status</span></div>
      <ul class="tlist" aria-label="Daftar tugas">${shown.map(row).join('')}</ul>
      <div class="list-foot"><span class="muted small">Menampilkan ${shown.length} dari ${items.length}</span>${more}</div>`;
    refreshIcons();
    reveal();
  }

  const drawAll = () => { drawStats(); drawTabs(); drawList(); };

  /* ---------- aksi ---------- */
  const openNew = () => openNewTask();
  const toggle = toggleTask;

  function resetFilters() {
    Object.assign(f, { q: '', category: '', priority: '', status: '', due: '', limit: PAGE });
    $('#f-q').value = ''; $('#f-prio').value = ''; $('#f-status').value = ''; $('#f-due').value = ''; $('#f-cat').value = '';
    drawAll();
  }

  $('#new-task').addEventListener('click', openNew);
  $('#quick-add').addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#qa-input'), title = inp.value.trim();
    if (!title) return;
    inp.disabled = true;
    try { await quickAddTask(title, f.tab === 'today' ? dateKey() : ''); inp.value = ''; }
    catch (err) { toast({ title: err.errors?.title || friendlyError(err), type: 'error' }); }
    inp.disabled = false; inp.focus();
  });
  $('#manage-cats').addEventListener('click', () => openCategoryManager());
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    f.tab = b.dataset.tab; f.limit = PAGE; drawTabs(); drawList();
  });
  const onFilter = () => { Object.assign(f, { category: $('#f-cat').value, priority: $('#f-prio').value, status: $('#f-status').value, due: $('#f-due').value, limit: PAGE }); drawList(); };
  ['#f-cat', '#f-prio', '#f-status', '#f-due'].forEach(s => $(s).addEventListener('change', onFilter));
  $('#f-q').addEventListener('input', debounce(e => { f.q = e.target.value; f.limit = PAGE; drawList(); }, 200));

  listEl.addEventListener('click', e => {
    if (e.target.closest('[data-retry]')) { restartTaskSync(); loadClosed(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const task = findTask(b.closest('[data-id]')?.dataset.id);
    switch (b.dataset.act) {
      case 'toggle': if (task) toggle(task, b); break;
      case 'open': if (task) openTaskDetail(task.id); break;
      case 'more': f.limit += PAGE; drawList(); break;
      case 'more-completed': loadClosed({ more: true }); break;
      case 'reset': resetFilters(); break;
      case 'new': openNew(); break;
    }
  });

  /* ---------- mulai ---------- */
  drawCatSelect();
  drawAll();
  const meta = getTaskMeta();
  if (!meta.closedLoaded && !meta.loadingClosed) loadClosed();
  const offT = subscribeTasks(drawAll);
  const offC = subscribeCategories(() => { drawCatSelect(); drawList(); });
  return () => { offT(); offC(); };
}
