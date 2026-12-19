// Halaman Kebiasaan: check-in hari ini, kalender konsistensi, ringkasan mingguan, dan daftar kebiasaan.
import { pageHeader, emptyState, errorState, skeletonRows, kpiIcon } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { appStore } from '../store.js';
import { dateKey, monthGrid, addMonths, monthTitle, weekdayShort, dayNumber, daysInMonth } from '../utils/date.js';
import { habitStats, dayCells, weekOverview, monthStartOf } from '../utils/habit-stats.js';
import { weekKeys } from '../utils/stats.js';
import { friendlyError } from '../services/auth-service.js';
import { subscribeHabits, getHabits, getDoneSet, getDoneMap, getHabitMeta, toggleHabitLog } from '../services/habit-service.js';
import { categoryById, subscribeCategories } from '../services/category-service.js';
import { openHabitForm, scheduleText } from './habit-form.js';
import { playEnter, burst, rectOf, snapshotRects, flipFrom } from '../utils/fx.js';

export const streakText = s => `${s.streak}${s.streakTruncated ? '+' : ''} ${s.unit}`;

export function computeAll() {
  const today = dateKey(), wso = appStore.get().prefs?.weekStartsOn ?? 1, meta = getHabitMeta();
  const habits = getHabits(), stats = new Map();
  habits.forEach(h => stats.set(h.id, habitStats(h, getDoneSet(h.id), today, { weekStartsOn: wso, windowStartKey: meta.windowStartKey || '0000-01-01' })));
  const active = habits.filter(h => h.isActive);
  const top = active.reduce((b, h) => (!b || stats.get(h.id).streak > stats.get(b.id).streak ? h : b), null);
  const m = active.reduce((a, h) => ({ done: a.done + stats.get(h.id).month.done, total: a.total + stats.get(h.id).month.total }), { done: 0, total: 0 });
  return { today, wso, habits, active, stats, top, month: m, windowStartKey: meta.windowStartKey };
}

export function render(el) {
  const st = { selected: null, month: dateKey() };
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  el.innerHTML = pageHeader({
    title: 'Bangun kebiasaan yang bertahan', subtitle: 'Hadir untuk diri sendiri, satu langkah kecil setiap hari.',
    action: '<button type="button" class="btn btn-primary" id="new-habit" aria-label="Kebiasaan baru"><i data-lucide="plus"></i><span class="hide-sm">Kebiasaan baru</span></button>'
  }) + '<div id="hb"></div>';
  const root = el.querySelector('#hb');
  el.querySelector('#new-habit').addEventListener('click', () => openHabitForm({ onSaved: () => toast({ title: 'Kebiasaan dibuat', duration: 2500 }) }));

  const kpi = (label, value, sub, cls = '') => `<div class="card kpi">${kpiIcon(label)}<span class="k-label">${esc(label)}</span><b>${esc(value)}</b><span class="k-sub ${cls}">${esc(sub)}</span></div>`;

  function calendarHtml(c) {
    const h = c.habits.find(x => x.id === st.selected) || c.active[0] || c.habits[0];
    if (!h) return '';
    st.selected = h.id;
    const done = getDoneSet(h.id), cells = dayCells(h, done, st.month, c.today);
    const lead = (new Date(monthStartOf(st.month) + 'T00:00:00Z').getUTCDay() - c.wso + 7) % 7;
    const minMonth = monthStartOf(h.startKey > (c.windowStartKey || '') ? h.startKey : c.windowStartKey || h.startKey);
    const canPrev = monthStartOf(st.month) > minMonth, canNext = monthStartOf(st.month) < monthStartOf(c.today);
    const heads = weekKeys(c.today, c.wso).map(k => `<span>${esc(weekdayShort(k))}</span>`).join('');
    const label = { done: 'selesai', missed: 'terlewat', pending: 'belum dicentang', rest: 'bukan hari terjadwal', future: 'belum tiba', before: 'sebelum kebiasaan dibuat' };
    return `<section class="card" aria-labelledby="cal-t"><div class="row" style="justify-content:space-between;margin-bottom:12px">
        <div><h2 class="card-title" id="cal-t">Kalender konsistensi</h2>
          <select id="hb-sel" class="input" style="width:auto;margin-top:6px" aria-label="Pilih kebiasaan">${c.habits.map(x => `<option value="${esc(x.id)}" ${x.id === h.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></div>
        <div class="row" style="gap:4px"><button type="button" class="icon-btn" data-nav="-1" aria-label="Bulan sebelumnya" ${canPrev ? '' : 'disabled'}><i data-lucide="chevron-left"></i></button>
          <b>${esc(monthTitle(st.month))}</b><button type="button" class="icon-btn" data-nav="1" aria-label="Bulan berikutnya" ${canNext ? '' : 'disabled'}><i data-lucide="chevron-right"></i></button></div></div>
      <div class="cal7 cal7-head" aria-hidden="true">${heads}</div>
      <div class="cal7">${'<span></span>'.repeat(lead)}${cells.map(x => {
        const clickable = x.state !== 'future' && x.state !== 'before';
        return `<button type="button" class="hday hday-${x.state}" data-day="${x.key}" ${clickable ? '' : 'disabled'} aria-label="${esc(`${x.day} ${monthTitle(x.key)}: ${label[x.state]}`)}">${x.day}</button>`;
      }).join('')}</div>
      <div class="row small muted" style="margin-top:12px;gap:16px"><span><i class="dot" style="background:rgb(var(--c-success))"></i>Selesai</span><span><i class="dot" style="background:rgb(var(--c-line))"></i>Terlewat</span><span>Klik tanggal untuk mengubah</span></div></section>`;
  }

  function draw() {
    const meta = getHabitMeta();
    if (meta.error) { root.innerHTML = `<section class="card">${errorState({ title: 'Tidak dapat memuat kebiasaan', message: friendlyError(meta.error) })}</section>`; return; }
    if (!meta.loaded) { root.innerHTML = `<section class="card">${skeletonRows(4)}</section>`; return; }
    const c = computeAll();
    if (!c.habits.length) {
      root.innerHTML = `<section class="card">${emptyState({ art: 'habits', title: 'Belum ada kebiasaan.', message: 'Mulai dengan satu kebiasaan kecil yang mudah dilakukan setiap hari.', action: '<button type="button" class="btn btn-primary" data-act="new">+ Buat kebiasaan pertama</button>' })}</section>`;
      return;
    }
    const topS = c.top ? c.stats.get(c.top.id) : null;
    const pct = c.month.total ? Math.round((c.month.done / c.month.total) * 100) : null;
    // Belum dicentang di atas; yang sudah dicentang turun ke bawah (urutan relatif tetap)
    const todays = c.active.filter(h => c.stats.get(h.id).todayScheduled).sort((a, b) => Number(c.stats.get(a.id).todayDone) - Number(c.stats.get(b.id).todayDone));
    const before = snapshotRects(root, 'section[aria-labelledby=ck-t] .nrow', 'data-hid');
    const wk = weekOverview(c.habits, getDoneMap(), weekKeys(c.today, c.wso), c.today);
    root.innerHTML = `
      <div class="kpis kpis-3">
        ${kpi('Streak saat ini', topS && topS.streak ? streakText(topS) : '—', topS && topS.streak ? `${c.top.title} · terbaik ${topS.best} ${topS.unit}` : 'Centang kebiasaan hari ini untuk memulai', topS?.streak ? 'k-warn' : '')}
        ${kpi('Konsistensi bulan ini', pct != null ? `${pct}%` : '—', pct != null ? `${c.month.done} dari ${c.month.total} jadwal terpenuhi` : 'Belum ada jadwal bulan ini', pct != null ? 'k-primary' : '')}
        ${kpi('Kebiasaan aktif', String(c.active.length), c.habits.length > c.active.length ? `${c.habits.length - c.active.length} dijeda` : 'Semua aktif')}
      </div>
      <div class="hb-grid">
        <div class="stack" style="gap:24px">
          <section class="card" aria-labelledby="ck-t"><h2 class="card-title" id="ck-t">Check-in hari ini</h2>
            <p class="muted small" style="margin-bottom:8px">${todays.filter(h => c.stats.get(h.id).todayDone).length} dari ${todays.length} selesai</p>
            ${todays.length ? todays.map((h, i) => { const s = c.stats.get(h.id), d = s.todayDone; return `${d && (i === 0 || !c.stats.get(todays[i - 1].id).todayDone) ? `<p class="list-sep">Selesai hari ini</p>` : ''}<div class="nrow ${d ? 'is-done' : ''}" data-hid="${esc(h.id)}">
              <button type="button" class="tcheck" role="checkbox" aria-checked="${d}" data-act="today" aria-label="${esc((d ? 'Batalkan: ' : 'Centang: ') + h.title)}">${d ? '<i data-lucide="check"></i>' : ''}</button>
              <div style="min-width:0"><b>${esc(h.title)}</b><p class="small muted">${s.streak ? esc(streakText(s)) + ' streak · ' : ''}${esc(categoryById(h.categoryId)?.name || scheduleText(h))}${s.weekProgress ? ` · ${s.weekProgress.done}/${s.weekProgress.target} minggu ini` : ''}</p></div>
              <button type="button" class="icon-btn" data-act="edit" aria-label="Ubah ${esc(h.title)}"><i data-lucide="pencil"></i></button></div>`; }).join('')
              : '<p class="muted">Tidak ada kebiasaan terjadwal hari ini. Nikmati harinya.</p>'}</section>
          <section class="card card-hero focus"><p class="eyebrow-w">KONSISTENSI</p>
            <h2>${topS && topS.streak ? `${esc(streakText(topS))} hadir.` : 'Mulai hari ini.'}</h2><p>Pertahankan satu janji kecil kepada diri sendiri hari ini.</p></section>
        </div>
        ${calendarHtml(c)}
      </div>
      <section class="card" style="margin-top:24px" aria-labelledby="wk-t"><h2 class="card-title" id="wk-t">Penyelesaian mingguan</h2>
        <p class="muted small" style="margin-bottom:12px">Konsistensi lebih penting daripada kesempurnaan. Hari yang belum tiba tidak dihitung.</p>
        <div class="wk7">${wk.map(d => `<div class="wk-box ${d.future ? 'wk-future' : d.total && d.done === d.total ? 'wk-full' : d.done ? 'wk-part' : ''}" ${d.key === c.today ? 'aria-current="date"' : ''}>
          <b>${d.future || !d.total ? '–' : `${d.done}/${d.total}`}</b><span>${esc(weekdayShort(d.key))}</span></div>`).join('')}</div></section>
      <section class="card" style="margin-top:24px" aria-labelledby="all-t"><h2 class="card-title" id="all-t" style="margin-bottom:8px">Semua kebiasaan</h2>
        ${c.habits.map(h => { const s = c.stats.get(h.id); return `<div class="nrow" data-hid="${esc(h.id)}"><span class="dot" style="background:${esc(categoryById(h.categoryId)?.color || 'rgb(var(--c-muted))')};margin:0 8px"></span>
          <button type="button" class="ttitle" data-act="pick"><span>${esc(h.title)} ${h.isActive ? '' : '<span class="badge badge-neutral">Dijeda</span>'}</span>
            <span class="small muted">${esc(scheduleText(h))} · streak ${esc(streakText(s))} · terbaik ${s.best}</span></button>
          <button type="button" class="icon-btn" data-act="edit" aria-label="Ubah ${esc(h.title)}"><i data-lucide="pencil"></i></button></div>`; }).join('')}</section>`;
    refreshIcons();
    flipFrom(root, 'section[aria-labelledby=ck-t] .nrow', 'data-hid', before);
    reveal();
  }

  async function toggle(h, key, anchor) {
    const pos = rectOf(anchor);
    try { if (await toggleHabitLog(h, key)) burst(pos); }
    catch (e) { console.error(e); toast({ title: e.errors?.date || friendlyError(e), type: 'error' }); }
  }

  root.addEventListener('click', e => {
    if (e.target.closest('[data-act=new]')) { openHabitForm(); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav) { st.month = addMonths(st.month, Number(nav.dataset.nav)); draw(); return; }
    const day = e.target.closest('[data-day]');
    if (day && !day.disabled) { const h = getHabits().find(x => x.id === st.selected); if (h) toggle(h, day.dataset.day, day); return; }
    const b = e.target.closest('[data-act]');
    const h = getHabits().find(x => x.id === b?.closest('[data-hid]')?.dataset.hid);
    if (!b || !h) return;
    if (b.dataset.act === 'today') toggle(h, dateKey(), b);
    if (b.dataset.act === 'edit') openHabitForm({ habit: h });
    if (b.dataset.act === 'pick') { st.selected = h.id; st.month = dateKey(); draw(); root.querySelector('#cal-t')?.scrollIntoView({ block: 'nearest' }); }
  });
  root.addEventListener('change', e => { if (e.target.id === 'hb-sel') { st.selected = e.target.value; st.month = dateKey(); draw(); } });

  draw();
  const offH = subscribeHabits(draw), offC = subscribeCategories(draw);
  return () => { offH(); offC(); };
}
