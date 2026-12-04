// Kalender: tampilan bulan (+ panel hari terpilih) dan minggu (blok waktu). Sumber: tugas, tenggat target & proyek.
// Catatan: tugas SELESAI hanya ditampilkan untuk 45 hari terakhir (data riwayat yang dimuat); tugas aktif selalu tampil.
import { pageHeader, emptyState, errorState, skeletonRows } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { appStore } from '../store.js';
import { dateKey, addDays, addMonths, monthGrid, monthTitle, weekdayShort, dayNumber, timeLabel, minutesOfDay, dateLabel } from '../utils/date.js';
import { weekKeys } from '../utils/stats.js';
import { weekOverview } from '../utils/habit-stats.js';
import { friendlyError } from '../services/auth-service.js';
import { subscribeTasks, getOpenTasks, getRecentCompleted, getTaskMeta, loadRecentCompleted, restartTaskSync } from '../services/task-service.js';
import { subscribeGoals, getGoals, getGoalMeta } from '../services/goal-service.js';
import { subscribeProjects, getProjects, getProjectMeta } from '../services/project-service.js';
import { subscribeHabits, getHabits, getDoneMap, getHabitMeta } from '../services/habit-service.js';
import { categoryById, subscribeCategories } from '../services/category-service.js';
import { openTaskForm } from './task-form.js';
import { openTaskDetail } from './task-detail.js';
import { openGoalDetail } from './goal-detail.js';
import { openProjectDetail } from './project-detail.js';
import { getRule } from '../utils/rules.js';
import { playEnter } from '../utils/fx.js';

const ROW = 48;                           // tinggi satu jam pada tampilan minggu (px); jam awal/akhir dari aturan
const fmtUTC = (key, o) => new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }).format(new Date(key + 'T00:00:00Z'));
const KIND = { task: 'Tugas', goal: 'Tenggat target', project: 'Tenggat proyek' };

export function render(el) {
  const today0 = dateKey();
  const st = { view: 'month', cursor: today0, selected: today0 };
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  el.innerHTML = pageHeader({
    title: 'Kalender', subtitle: 'Sediakan waktu untuk hal yang ingin Anda jadi.',
    action: '<button type="button" class="btn btn-primary" id="add-act" aria-label="Tambah aktivitas"><i data-lucide="plus"></i><span class="hide-sm">Tambah aktivitas</span></button>'
  }) + '<div id="cal"></div>';
  const root = el.querySelector('#cal');
  el.querySelector('#add-act').addEventListener('click', () => openTaskForm({ defaults: { dueDate: st.selected }, onSaved: () => toast({ title: 'Aktivitas dibuat', duration: 2500 }) }));

  /* ---------- data ---------- */
  function buildEvents() {
    const map = new Map(), push = (k, e) => { if (k) (map.get(k) || map.set(k, []).get(k)).push(e); };
    const seen = new Set();
    for (const t of [...getOpenTasks(), ...(getRule('calShowCompleted') ? getRecentCompleted() : [])]) {
      if (seen.has(t.id)) continue; seen.add(t.id);
      push(t.dueDateKey, { kind: 'task', id: t.id, title: t.title, task: t, done: t.status === 'completed', time: t.hasDueTime && t.dueAt ? timeLabel(t.dueAt) : null,
        sub: categoryById(t.categoryId)?.name || '' });
    }
    getGoals().filter(g => g.status === 'active').forEach(g => push(g.endKey, { kind: 'goal', id: g.id, title: g.title, sub: 'Target' }));
    getProjects().filter(p => p.status !== 'completed').forEach(p => push(p.deadlineKey, { kind: 'project', id: p.id, title: p.title, sub: 'Proyek' }));
    for (const arr of map.values()) arr.sort((a, b) => (a.time || '99').localeCompare(b.time || '99') || a.kind.localeCompare(b.kind));
    return map;
  }
  const open = e => (e.kind === 'task' ? openTaskDetail(e.id) : e.kind === 'goal' ? openGoalDetail(e.id) : openProjectDetail(e.id));
  const chip = e => `<button type="button" class="chip chip-${e.kind} ${e.done ? 'chip-done' : ''}" data-ev="${e.kind}:${esc(e.id)}" title="${esc(e.title)}">${e.time ? `<b>${esc(e.time)}</b> ` : ''}${esc(e.title)}</button>`;

  /* ---------- bulan ---------- */
  function monthHtml(ev, wso, today) {
    const keys = monthGrid(st.cursor, wso), curMonth = st.cursor.slice(0, 7);
    const heads = weekKeys(today, wso).map(k => `<span>${esc(weekdayShort(k))}</span>`).join('');
    return `<div class="mhead" aria-hidden="true">${heads}</div><div class="mgrid" role="grid" aria-label="${esc(monthTitle(st.cursor))}">${keys.map(k => {
      const items = ev.get(k) || [], other = k.slice(0, 7) !== curMonth;
      return `<div class="mcell ${other ? 'mcell-out' : ''} ${k === today ? 'mcell-today' : ''} ${k === st.selected ? 'mcell-sel' : ''}" role="gridcell" data-cell="${k}">
        <button type="button" class="mday" data-day="${k}" aria-label="${esc(fmtUTC(k, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${items.length} aktivitas">${dayNumber(k)}</button>
        <div class="mchips">${items.slice(0, 3).map(chip).join('')}${items.length > 3 ? `<button type="button" class="chip chip-more" data-day="${k}">+${items.length - 3} lagi</button>` : ''}</div>
        <div class="mdots" aria-hidden="true">${items.slice(0, 4).map(e => `<i class="mdot mdot-${e.kind}"></i>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }

  function dayPanel(ev, today) {
    const items = ev.get(st.selected) || [];
    const hab = st.selected <= today && getHabitMeta().loaded ? weekOverview(getHabits(), getDoneMap(), [st.selected], today)[0] : null;
    return `<aside class="stack" style="gap:16px"><section class="card" aria-labelledby="dp-t"><h2 class="card-title" id="dp-t">${esc(fmtUTC(st.selected, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
        <p class="muted small" style="margin-bottom:8px">${items.length} aktivitas dijadwalkan</p>
        ${items.length ? items.map(e => `<button type="button" class="dp-item dp-${e.kind}" data-ev="${e.kind}:${esc(e.id)}"><span class="dp-time">${esc(e.time || '—')}</span><span style="min-width:0"><b class="${e.done ? 'chip-done' : ''}">${esc(e.title)}</b><span class="muted small">${esc(e.sub || KIND[e.kind])}</span></span></button>`).join('')
          : '<p class="muted">Belum ada aktivitas. Tambahkan satu langkah kecil.</p>'}
        ${hab && hab.total ? `<p class="small" style="margin-top:12px;color:rgb(var(--c-success))">Kebiasaan: ${hab.done} dari ${hab.total} selesai</p>` : ''}</section>
      <section class="card"><h2 class="card-title" style="margin-bottom:8px">Keterangan</h2>
        <p class="small"><i class="mdot mdot-task"></i> Tugas &nbsp; <i class="mdot mdot-goal"></i> Tenggat target &nbsp; <i class="mdot mdot-project"></i> Tenggat proyek</p>
        <p class="muted small" style="margin-top:8px">Tugas selesai ditampilkan untuk 45 hari terakhir.</p></section></aside>`;
  }

  /* ---------- minggu ---------- */
  function weekHtml(ev, wso, today) {
    const H0 = getRule('calHourStart'), H1 = getRule('calHourEnd');
    const keys = weekKeys(st.cursor, wso);
    const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
    const allDay = k => (ev.get(k) || []).filter(e => !(e.kind === 'task' && e.time));
    return `<div class="wscroll"><div class="wgrid" style="--rows:${H1 - H0};--row:${ROW}px">
      <div class="wcorner"></div>${keys.map(k => `<button type="button" class="whead ${k === today ? 'whead-today' : ''}" data-day="${k}"><span>${esc(weekdayShort(k))}</span><b>${dayNumber(k)}</b></button>`).join('')}
      <div class="wlabel">Seharian</div>${keys.map(k => `<div class="wallday">${allDay(k).map(chip).join('')}</div>`).join('')}
      <div class="whours">${hours.map(h => `<span style="height:${ROW}px">${String(h).padStart(2, '0')}:00</span>`).join('')}</div>
      ${keys.map(k => `<div class="wcol" style="height:${(H1 - H0) * ROW}px" data-col="${k}">${(ev.get(k) || []).filter(e => e.kind === 'task' && e.time).map(e => {
        const t = e.task, s = minutesOfDay(t.scheduledStart || t.dueAt), en = t.scheduledEnd ? minutesOfDay(t.scheduledEnd) : s + getRule('calBlockMinutes');
        const a = Math.max(H0 * 60, Math.min(s, H1 * 60 - 30)), b = Math.min(H1 * 60, Math.max(en, a + 30));
        return `<button type="button" class="wblock ${e.done ? 'chip-done' : ''}" style="top:${((a - H0 * 60) / 60) * ROW}px;height:${Math.max(24, ((b - a) / 60) * ROW)}px" data-ev="task:${esc(e.id)}">
          <b>${esc(e.title)}</b><span>${esc(timeLabel(t.scheduledStart || t.dueAt))}${t.scheduledEnd ? ' – ' + esc(timeLabel(t.scheduledEnd)) : ''}</span></button>`; }).join('')}</div>`).join('')}
    </div></div>`;
  }

  /* ---------- gambar ---------- */
  function draw() {
    const tm = getTaskMeta(), gm = getGoalMeta(), pm = getProjectMeta();
    const err = tm.error || gm.error || pm.error;
    if (err) { root.innerHTML = `<section class="card">${errorState({ title: 'Tidak dapat memuat kalender', message: friendlyError(err) })}</section>`; return; }
    if (!(tm.loaded && gm.loaded && pm.loaded)) { root.innerHTML = `<section class="card">${skeletonRows(5)}</section>`; return; }
    const wso = appStore.get().prefs?.weekStartsOn ?? 1, today = dateKey(), ev = buildEvents();
    const wk = weekKeys(st.cursor, wso);
    const title = st.view === 'month' ? monthTitle(st.cursor) : `${fmtUTC(wk[0], { day: 'numeric', month: 'short' })} – ${fmtUTC(wk[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
    root.innerHTML = `<div class="${st.view === 'month' ? 'cal-layout' : ''}"><section class="card cal-main" style="padding:16px 20px">
        <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2 class="card-title" style="font-size:22px">${esc(title)}</h2>
          <div class="row" style="gap:8px"><button type="button" class="btn btn-secondary" data-nav="today" style="height:38px">Hari ini</button>
            <button type="button" class="icon-btn" data-nav="-1" aria-label="Sebelumnya"><i data-lucide="chevron-left"></i></button><button type="button" class="icon-btn" data-nav="1" aria-label="Berikutnya"><i data-lucide="chevron-right"></i></button>
            <div class="seg"><button type="button" class="seg-btn" data-view="month" aria-pressed="${st.view === 'month'}">Bulan</button><button type="button" class="seg-btn" data-view="week" aria-pressed="${st.view === 'week'}">Minggu</button></div></div></div>
        ${st.view === 'month' ? monthHtml(ev, wso, today) : weekHtml(ev, wso, today)}</section>${st.view === 'month' ? dayPanel(ev, today) : ''}</div>`;
    refreshIcons();
    reveal();
  }

  root.addEventListener('click', e => {
    if (e.target.closest('[data-retry]')) { restartTaskSync(); return; }
    const evb = e.target.closest('[data-ev]');
    if (evb) { const [kind, ...rest] = evb.dataset.ev.split(':'); open({ kind, id: rest.join(':') }); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const n = nav.dataset.nav;
      if (n === 'today') { st.cursor = st.selected = dateKey(); }
      else if (st.view === 'month') { st.cursor = addMonths(st.cursor, Number(n)); st.selected = st.cursor; }
      else { st.cursor = addDays(st.cursor, 7 * Number(n)); st.selected = st.cursor; }
      draw(); return;
    }
    const v = e.target.closest('[data-view]');
    if (v) { st.view = v.dataset.view; draw(); return; }
    const day = e.target.closest('[data-day]') || e.target.closest('[data-cell]');
    if (day) { st.selected = day.dataset.day || day.dataset.cell; if (st.view === 'week') st.cursor = st.selected; if (st.view === 'month' && st.selected.slice(0, 7) !== st.cursor.slice(0, 7)) st.cursor = st.selected; draw(); }
  });

  draw();
  loadRecentCompleted(addDays(dateKey(), -getRule('statsHistoryDays')));
  const offs = [subscribeTasks(draw), subscribeGoals(draw), subscribeProjects(draw), subscribeHabits(draw), subscribeCategories(draw)];
  return () => offs.forEach(o => o());
}
