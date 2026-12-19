// Ringkasan (Dashboard). Semua angka dihitung dari data aktual; tanpa data tiruan.
// Phase 6: kartu streak (saat ada kebiasaan aktif) dan widget "kebiasaan hari ini" ditambahkan.
import { pageHeader, emptyState, errorState, progressBar, badge, kpiIcon } from '../components/ui.js';
import { ring } from '../components/ring.js';
import { barChart } from '../components/charts.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { playEnter, replay, burst, rectOf, snapshotRects, flipFrom } from '../utils/fx.js';
import { appStore } from '../store.js';
import { dateKey, addDays, dateLabel, formatDue, isOverdue, greeting } from '../utils/date.js';
import { weekKeys, monthKeys, bucketByDay, sum, pctChange, todayPlan } from '../utils/stats.js';
import { computeGoalProgress } from '../utils/progress.js';
import { progressOpts, getRule } from '../utils/rules.js';
import { friendlyError } from '../services/auth-service.js';
import { subscribeTasks, getOpenTasks, getRecentCompleted, getLinkedTasks, getTaskMeta, loadRecentCompleted, restartTaskSync, findTask } from '../services/task-service.js';
import { subscribeGoals, getGoals, getGoalMeta } from '../services/goal-service.js';
import { categoryById } from '../services/category-service.js';
import { openTaskDetail } from './task-detail.js';
import { openGoalDetail } from './goal-detail.js';
import { openGoalForm } from './goal-form.js';
import { toast } from '../components/toast.js';
import { openNewTask, toggleTask } from './task-actions.js';
import { subscribeHabits, getHabits, getHabitMeta, toggleHabitLog } from '../services/habit-service.js';
import { computeAll as computeHabits, streakText } from './habits.js';
import { priorityCell } from './task-ui.js';
import { progressText } from './goal-ui.js';
import { t } from '../i18n/id.js';

const keyOf = d => dateKey(d);
const num = v => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v);
const duration = min => (min < 60 ? `${Math.round(min)} mnt` : `${num(min / 60)} jam`);
const fmtUTC = (key, o) => new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }).format(new Date(key + 'T00:00:00Z'));
const historyDays = () => getRule('statsHistoryDays');   // aturan; minimal 45 agar bulan berjalan + pembanding minggu lalu lengkap

export function render(el) {
  const st = { metric: getRule('chartDefaultMetric'), range: getRule('chartDefaultRange') };
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  const name = appStore.get().user?.name?.split(' ')[0];
  el.innerHTML = pageHeader({
    title: 'Sedikit kemajuan, setiap hari.',
    subtitle: `${greeting()}${name ? ', ' + name : ''}. ${t('dashboard.tagline')}`,
    action: '<button type="button" class="btn btn-primary" id="new-task" aria-label="Buat tugas"><i data-lucide="plus"></i><span class="hide-sm">Buat tugas</span></button>'
  }) + '<div id="dash"></div>';
  const dash = el.querySelector('#dash');
  el.querySelector('#new-task').addEventListener('click', () => openNewTask());
  let model = null;

  /* ---------- model ---------- */
  function buildModel() {
    const today = dateKey(), wso = appStore.get().prefs?.weekStartsOn ?? 1;
    const open = getOpenTasks(), recent = getRecentCompleted(), goals = getGoals();
    const wk = weekKeys(today, wso), prevWk = weekKeys(addDays(today, -7), wso);
    const prog = computeGoalProgress(goals, getLinkedTasks(), progressOpts());
    const active = goals.filter(g => g.status === 'active');
    return {
      today, open, recent, goals, prog, active, wk,
      plan: todayPlan(open, recent, today, keyOf),
      minThis: sum(bucketByDay(recent, wk, 'minutes', keyOf)), minPrev: sum(bucketByDay(recent, prevWk, 'minutes', keyOf)),
      near: active.filter(g => { const p = prog.get(g.id)?.pct; return p != null && p >= getRule('nearThreshold') && p < 100; }),
      overdue: open.filter(x => isOverdue(x)),
      hab: getHabitMeta().loaded && !getHabitMeta().error ? computeHabits() : null   // kebiasaan bersifat opsional: galat tidak memblokir dashboard
    };
  }

  /* ---------- potongan tampilan ---------- */
  const kpi = (label, value, sub, cls = '', count = null) => `<div class="card kpi">${kpiIcon(label)}<span class="k-label">${esc(label)}</span><b ${count != null ? `data-count="${count}"` : ''}>${esc(value)}</b><span class="k-sub ${cls}">${esc(sub)}</span></div>`;

  function kpisHtml(m) {
    const { plan } = m, ch = pctChange(m.minThis, m.minPrev);
    const timeSub = m.minThis === 0 && m.minPrev === 0 ? 'Isi “Waktu aktual” saat menyelesaikan tugas'
      : ch != null ? `${ch >= 0 ? '↑' : '↓'} ${Math.abs(ch)}% dibanding minggu lalu`
      : m.minThis > 0 ? 'Belum ada pembanding minggu lalu' : 'Belum ada waktu tercatat minggu ini';
    return `<div class="kpis">
      ${kpi('Tugas selesai hari ini', plan.total ? `${plan.done} / ${plan.total}` : '—', plan.pct != null ? `${plan.pct}% dari rencana hari ini` : 'Belum ada rencana hari ini', plan.pct != null ? 'k-primary' : '')}
      ${kpi('Waktu tercatat minggu ini', m.minThis || m.minPrev ? duration(m.minThis) : '—', timeSub, ch == null ? '' : ch >= 0 ? 'k-up' : 'k-warn')}
      ${kpi('Target aktif', String(m.active.length), m.near.length ? `${m.near.length} hampir tercapai` : m.active.length ? 'Belum ada yang hampir tercapai' : 'Buat target pertama Anda', m.near.length ? 'k-primary' : '', m.active.length)}
      ${m.hab && m.hab.active.length ? (() => { const s = m.hab.top ? m.hab.stats.get(m.hab.top.id) : null;
        return kpi('Streak saat ini', s && s.streak ? streakText(s) : '—', s && s.streak ? `${m.hab.top.title} · terbaik ${s.best} ${s.unit}` : 'Centang kebiasaan hari ini', s && s.streak ? 'k-warn' : ''); })()
        : kpi('Tugas terlambat', String(m.overdue.length), m.overdue.length ? 'Perlu perhatian' : 'Semua tepat waktu', m.overdue.length ? 'k-danger' : 'k-up', m.overdue.length)}
    </div>`;
  }

  function chartBody(m) {
    const keys = st.range === 'week' ? m.wk : monthKeys(m.today), minutes = st.metric === 'minutes';
    const vals = bucketByDay(m.recent, keys, st.metric, keyOf).map(v => (minutes ? Math.round((v / 60) * 100) / 100 : v));
    const items = keys.map((k, i) => ({
      label: st.range === 'week' ? fmtUTC(k, { weekday: 'short' }) : String(Number(k.slice(8))),
      title: fmtUTC(k, { weekday: 'long', day: 'numeric', month: 'short' }), value: vals[i], highlight: k === m.today
    }));
    const total = sum(vals), period = st.range === 'week' ? 'minggu ini' : 'bulan ini';
    return `${barChart({ items, fmt: v => (minutes ? `${num(v)} j` : num(v)), minMax: minutes ? 1 : 4, labelEvery: st.range === 'week' ? 1 : 5,
        ariaLabel: `${minutes ? 'Jam belajar' : 'Tugas selesai'} per hari, ${period}` })}
      <p class="muted small" style="margin-top:12px">${minutes ? `${num(total)} jam tercatat ${period}` : `${total} tugas selesai ${period}`}.
      ${minutes && total === 0 ? 'Isi “Waktu aktual” saat mengubah atau menyelesaikan tugas agar jam tercatat.' : ''}</p>`;
  }

  const seg = (attr, cur, opts) => opts.map(([v, l]) => `<button type="button" class="seg-btn" data-${attr}="${v}" aria-pressed="${cur === v}">${l}</button>`).join('');
  const chartCard = m => `<section class="card" aria-labelledby="ch-t">
      <div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:16px">
        <div><h2 class="card-title" id="ch-t">Aktivitas belajar</h2><p class="muted small">Jejak penyelesaian tugas Anda per hari.</p></div>
        <div class="row" style="gap:8px"><div class="seg" id="seg-metric">${seg('metric', st.metric, [['count', 'Tugas'], ['minutes', 'Jam']])}</div>
        <div class="seg" id="seg-range">${seg('range', st.range, [['week', 'Minggu'], ['month', 'Bulan']])}</div></div></div>
      <div id="chart">${chartBody(m)}</div></section>`;

  function focusCard(m) {
    const p = m.plan;
    const title = p.total === 0 ? 'Hari ini masih lapang.' : p.remaining === 0 ? 'Rencana hari ini selesai.' : `${p.remaining} tugas lagi hari ini.`;
    const text = p.total === 0 ? 'Belum ada tugas bertenggat hari ini. Tambahkan satu langkah kecil.' : `Anda sudah menyelesaikan ${p.done} dari ${p.total} tugas hari ini.`;
    return `<section class="card card-hero focus"><p class="eyebrow-w">FOKUS HARIAN</p>
      <div class="focus-row">${p.total ? ring({ pct: p.pct, size: 92, stroke: 10, light: true, label: 'Rencana hari ini' }) : ''}<div><h2>${esc(title)}</h2><p>${esc(text)}</p></div></div>
      ${p.total ? `<div class="row" style="justify-content:space-between"><span>${p.pct}% selesai</span><a href="#/tasks?tab=today" class="focus-link">Lihat tugas hari ini →</a></div>`
      : '<button type="button" class="btn btn-primary" data-act="new">+ Buat tugas</button>'}</section>`;
  }

  function nextCard(m) {
    const attention = m.open.filter(x => isOverdue(x) || x.dueDateKey === m.today);
    const upcoming = m.open.filter(x => x.dueDateKey && x.dueDateKey > m.today);
    const list = (attention.length ? attention : upcoming).slice(0, getRule('nextStepsLimit'));
    const sub = attention.length ? `${attention.length} tugas perlu perhatian hari ini${m.overdue.length ? ` (${m.overdue.length} terlambat)` : ''}` : list.length ? 'Tidak ada tugas hari ini. Berikut yang akan datang.' : '';
    const row = x => `<li class="nrow" data-id="${esc(x.id)}">
      <button type="button" class="tcheck" role="checkbox" aria-checked="false" data-act="toggle" aria-label="${esc('Selesaikan: ' + x.title)}"></button>
      <button type="button" class="ttitle" data-act="open"><span>${esc(x.title)}</span>
        <span class="small ${isOverdue(x) ? 'overdue-text' : 'muted'}">${esc([categoryById(x.categoryId)?.name, formatDue(x)].filter(Boolean).join(' · '))}</span></button>
      <span>${priorityCell(x)}</span></li>`;
    return `<section class="card" aria-labelledby="nx-t"><div class="row" style="justify-content:space-between;margin-bottom:12px">
        <div><h2 class="card-title" id="nx-t">Langkah berikutnya</h2>${sub ? `<p class="muted small">${esc(sub)}</p>` : ''}</div>
        <a href="#/tasks" class="link small">Semua tugas →</a></div>
      ${list.length ? `<ul class="tlist">${list.map(row).join('')}</ul>`
        : emptyState({ art: 'tasks', title: 'Belum ada tugas aktif.', message: 'Tambahkan tugas untuk mengisi langkah berikutnya.', action: '<button type="button" class="btn btn-primary" data-act="new">+ Buat tugas</button>' })}</section>`;
  }

  function habitsCard(m) {
    const hb = m.hab;
    if (!hb || !hb.active.length) return '';
    const todays = hb.active.filter(h => hb.stats.get(h.id).todayScheduled).sort((a, b) => Number(hb.stats.get(a.id).todayDone) - Number(hb.stats.get(b.id).todayDone)), done = todays.filter(h => hb.stats.get(h.id).todayDone).length;
    return `<section class="card" aria-labelledby="hb-t"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 class="card-title" id="hb-t">Kebiasaan hari ini</h2>
      <a href="#/habits" class="link small">${todays.length ? `${done} dari ${todays.length} selesai` : 'Kelola →'}</a></div>
      ${todays.length ? todays.map(h => { const s = hb.stats.get(h.id);
        return `<div class="nrow ${s.todayDone ? 'is-done' : ''}" data-hid="${esc(h.id)}" style="grid-template-columns:28px minmax(0,1fr) auto"><button type="button" class="tcheck" role="checkbox" aria-checked="${s.todayDone}" data-act="hab" aria-label="${esc((s.todayDone ? 'Batalkan: ' : 'Centang: ') + h.title)}">${s.todayDone ? '<i data-lucide="check"></i>' : ''}</button>
          <span class="${s.todayDone ? 'muted' : ''}">${esc(h.title)}</span><span class="small k-warn">${s.streak ? esc(streakText(s)) : ''}</span></div>`; }).join('')
        : '<p class="muted small">Tidak ada kebiasaan terjadwal hari ini.</p>'}</section>`;
  }

  function deadlinesCard(m) {
    const limit = addDays(m.today, getRule('upcomingDays')), items = [];
    m.active.forEach(g => { if (g.endKey >= m.today && g.endKey <= limit) items.push({ kind: 'goal', id: g.id, title: g.title, key: g.endKey, pct: m.prog.get(g.id)?.pct ?? null, sub: progressText(g, m.prog.get(g.id)) }); });
    m.open.forEach(x => { if (x.dueDateKey && x.dueDateKey > m.today && x.dueDateKey <= limit) items.push({ kind: 'task', id: x.id, title: x.title, key: x.dueDateKey }); });
    items.sort((a, b) => a.key.localeCompare(b.key) || a.kind.localeCompare(b.kind));
    const row = i => `<li><button type="button" class="dl-item" data-kind="${i.kind}" data-id="${esc(i.id)}">
        <span class="dl-top">${badge(i.kind === 'goal' ? 'Target' : 'Tugas', i.kind === 'goal' ? 'primary' : 'neutral')}<b>${esc(i.title)}</b></span>
        <span class="muted small">Tenggat ${esc(dateLabel(i.key))}${i.sub ? ' · ' + esc(i.sub) : ''}</span>${i.pct != null ? progressBar(i.pct) : ''}</button></li>`;
    return `<section class="card" aria-labelledby="dl-t"><h2 class="card-title" id="dl-t" style="margin-bottom:4px">Tenggat mendatang</h2><p class="muted small" style="margin-bottom:8px">${getRule('upcomingDays')} hari ke depan</p>
      ${items.length ? `<ul class="glist">${items.slice(0, 5).map(row).join('')}</ul>` : `<p class="muted">Tidak ada tenggat dalam ${getRule('upcomingDays')} hari ke depan.</p>`}</section>`;
  }

  /* ---------- gambar ulang ---------- */
  const skeleton = () => `<div class="kpis">${'<div class="card kpi"><div class="sk" style="height:14px;width:60%"></div><div class="sk" style="height:32px;width:40%"></div><div class="sk" style="height:12px;width:70%"></div></div>'.repeat(4)}</div>
    <div class="card"><div class="sk" style="height:220px"></div></div>`;

  function draw() {
    const tm = getTaskMeta(), gm = getGoalMeta();
    const err = tm.error || tm.linkedError || tm.recentError || gm.error;
    if (err) { dash.innerHTML = `<section class="card">${errorState({ title: 'Tidak dapat memuat ringkasan', message: friendlyError(err) })}</section>`; return; }
    if (!(tm.loaded && tm.linkedLoaded && tm.recentLoaded && gm.loaded)) { dash.innerHTML = skeleton(); return; }
    const before = snapshotRects(dash, 'section[aria-labelledby=hb-t] .nrow', 'data-hid');
    model = buildModel();
    if (!model.open.length && !model.recent.length && !model.goals.length && !model.hab?.habits.length) {
      dash.innerHTML = `<section class="card">${emptyState({ art: 'generic', title: 'Selamat datang di Learning Tracker.', message: 'Mulai dengan satu arah besar (target), lalu pecah menjadi tugas kecil yang bisa Anda selesaikan hari ini.',
        action: '<div class="row"><button type="button" class="btn btn-primary" data-act="new-goal">+ Buat target</button><button type="button" class="btn btn-secondary" data-act="new">+ Buat tugas</button></div>' })}</section>`;
      reveal();
      return;
    }
    dash.innerHTML = `${kpisHtml(model)}<div class="dash-main">${chartCard(model)}${focusCard(model)}</div><div class="dash-main">${nextCard(model)}<div class="stack" style="gap:24px">${habitsCard(model)}${deadlinesCard(model)}</div></div>`;
    refreshIcons();
    flipFrom(dash, 'section[aria-labelledby=hb-t] .nrow', 'data-hid', before);
    reveal();
  }

  dash.addEventListener('click', e => {
    const metric = e.target.closest('[data-metric]'), range = e.target.closest('[data-range]');
    if (metric || range) {
      if (metric) st.metric = metric.dataset.metric; else st.range = range.dataset.range;
      dash.querySelector('#chart').innerHTML = chartBody(model);
      replay(dash.querySelector('#chart'));
      dash.querySelectorAll('[data-metric]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.metric === st.metric)));
      dash.querySelectorAll('[data-range]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.range === st.range)));
      return;
    }
    if (e.target.closest('[data-retry]')) { restartTaskSync(); loadRecentCompleted(addDays(dateKey(), -historyDays())); return; }
    const dl = e.target.closest('[data-kind]');
    if (dl) { dl.dataset.kind === 'goal' ? openGoalDetail(dl.dataset.id) : openTaskDetail(dl.dataset.id); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'hab') {
      const h = getHabits().find(x => x.id === b.closest('[data-hid]')?.dataset.hid);
      const pos = rectOf(b);
      if (h) toggleHabitLog(h, dateKey()).then(done => { if (done) burst(pos); }).catch(err => toast({ title: err.errors?.date || friendlyError(err), type: 'error' }));
      return;
    }
    const task = findTask(b.closest('[data-id]')?.dataset.id);
    if (b.dataset.act === 'toggle' && task) toggleTask(task, b);
    if (b.dataset.act === 'open' && task) openTaskDetail(task.id);
    if (b.dataset.act === 'new') openNewTask();
    if (b.dataset.act === 'new-goal') openGoalForm();
  });

  draw();
  loadRecentCompleted(addDays(dateKey(), -historyDays()));
  const offT = subscribeTasks(draw), offG = subscribeGoals(draw), offH = subscribeHabits(draw);
  return () => { offT(); offG(); offH(); };
}
