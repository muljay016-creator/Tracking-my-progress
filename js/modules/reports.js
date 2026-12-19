// Halaman Laporan: harian/mingguan/bulanan/tahunan/kustom, grafik, perbandingan periode, dan pratinjau/cetak A4.
import { pageHeader, emptyState, errorState, skeletonRows, kpiIcon } from '../components/ui.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { field } from '../components/form.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { appStore } from '../store.js';
import { dateKey, addDays, isDateKey } from '../utils/date.js';
import { periodRange, shiftAnchor, previousRange, computeReport } from '../utils/report-stats.js';
import { getRule } from '../utils/rules.js';
import { playEnter, replay } from '../utils/fx.js';
import { friendlyError } from '../services/auth-service.js';
import { subscribeTasks, getOpenTasks, getRecentCompleted, loadCompletedBetween } from '../services/task-service.js';
import { subscribeGoals, getGoals } from '../services/goal-service.js';
import { subscribeProjects, getProjects } from '../services/project-service.js';
import { subscribeHabits, getHabits, getDoneMap, getHabitMeta } from '../services/habit-service.js';
import { getCategories, categoryById, subscribeCategories } from '../services/category-service.js';
import { TYPE_LABEL, periodLabel, num, duration, changeText, chartHtml, reportSheet, achievements, reportTitle } from './report-sheet.js';

const keyOf = d => dateKey(d);

export function render(el) {
  const today = dateKey();
  const st = { type: getRule('reportDefaultPeriod'), anchor: today, custom: { startKey: addDays(today, -29), endKey: today }, metric: 'count', error: '' };
  let data = null, loading = true, loadErr = null, token = 0, shown = false, rep = null, range = null;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };

  el.innerHTML = pageHeader({
    title: 'Progres, dalam perspektif.', subtitle: 'Pahami ritme Anda dan rayakan sejauh mana Anda melangkah.',
    action: '<button type="button" class="btn btn-primary" id="print-btn" aria-label="Pratinjau cetak A4"><i data-lucide="printer"></i><span class="hide-sm">Pratinjau A4</span></button>'
  }) + '<div id="rp"></div>';
  const root = el.querySelector('#rp');
  const wso = () => appStore.get().prefs?.weekStartsOn ?? 1;
  const getRange = () => periodRange(st.type, st.anchor, wso(), st.custom);

  async function load() {
    const my = ++token, r = getRange(), pv = previousRange(r, st.type, wso());
    loading = true; loadErr = null; draw();
    try { data = await loadCompletedBetween(pv.startKey, r.endKey); }
    catch (e) { console.error(e); loadErr = e; }
    if (my !== token) return;
    loading = false; draw();
  }

  function build() {
    range = getRange();
    const open = getOpenTasks(), openIds = new Set(open.map(t => t.id)), byId = new Map();
    for (const t of data?.tasks || []) if (!openIds.has(t.id)) byId.set(t.id, t);       // sedang terbuka lagi → bukan selesai
    for (const t of getRecentCompleted()) byId.set(t.id, t);                              // salinan lokal lebih segar
    const cats = new Map(getCategories().map(c => [c.id, { name: c.name, color: c.color }]));
    const hm = getHabitMeta();
    return computeReport({
      type: st.type, range, prev: previousRange(range, st.type, wso()), doneTasks: [...byId.values()], openTasks: open, goals: getGoals(), projects: getProjects(), categories: cats,
      habits: getHabits(), doneMap: getDoneMap(), windowStartKey: hm.windowStartKey || '0000-01-01', today, wso: wso(), keyOf,
      topN: getRule('reportTopCategories'), insightMin: getRule('reportInsightMin'), includeHabits: getRule('reportIncludeHabits') && hm.loaded && !hm.error, includeGoals: getRule('reportIncludeGoals')
    });
  }

  const kpi = (l, v, sub, cls = '', count = null, suffix = '') => `<div class="card kpi">${kpiIcon(l)}<span class="k-label">${esc(l)}</span><b ${count != null ? `data-count="${count}" data-suffix="${esc(suffix)}"` : ''}>${esc(v)}</b><span class="k-sub ${cls}">${esc(sub)}</span></div>`;
  const chg = c => (c == null ? '' : c >= 0 ? 'k-up' : 'k-warn');

  function controls() {
    const r = getRange(), isC = st.type === 'custom';
    return `${!appStore.get().online ? '<p class="notice" role="status" style="margin-bottom:16px">Anda sedang offline — laporan memakai data yang tersimpan di perangkat dan mungkin tidak lengkap.</p>' : ''}<div class="row" style="justify-content:space-between;margin-bottom:16px">
      <div class="tabs" role="tablist" aria-label="Jenis laporan">${Object.entries(TYPE_LABEL).map(([k, l]) => `<button type="button" class="tab" role="tab" data-type="${k}" aria-selected="${st.type === k}">${l}</button>`).join('')}</div>
      ${isC ? '' : `<div class="row" style="gap:6px"><button type="button" class="icon-btn" data-nav="-1" aria-label="Periode sebelumnya"><i data-lucide="chevron-left"></i></button>
        <b style="min-width:180px;text-align:center">${esc(periodLabel(st.type, r))}</b><button type="button" class="icon-btn" data-nav="1" aria-label="Periode berikutnya"><i data-lucide="chevron-right"></i></button>
        <button type="button" class="btn btn-secondary" data-nav="today" style="height:38px">Sekarang</button></div>`}</div>
      ${isC ? `<form id="custom-form" class="row" style="align-items:flex-end;margin-bottom:16px" novalidate>${field({ id: 'rc-s', name: 'startKey', label: 'Dari', type: 'date', value: st.custom.startKey })}${field({ id: 'rc-e', name: 'endKey', label: 'Sampai', type: 'date', value: st.custom.endKey })}
        <button class="btn btn-primary" type="submit">Terapkan</button><span class="field-error" id="rc-err" role="alert">${esc(st.error)}</span></form>` : ''}`;
  }

  function draw() {
    if (loadErr) { root.innerHTML = controls() + `<section class="card">${errorState({ title: 'Tidak dapat memuat laporan', message: friendlyError(loadErr) })}</section>`; refreshIcons(); return; }
    if (loading || !data) { root.innerHTML = controls() + `<section class="card">${skeletonRows(4)}</section>`; refreshIcons(); return; }
    rep = build();
    const t = rep.totals, empty = !t.done && !t.openDue, byMin = rep.categories.some(c => c.minutes), maxC = Math.max(1, ...rep.categories.map(c => (byMin ? c.minutes : c.count)));
    root.innerHTML = controls() + (data.truncated ? '<p class="notice" role="status" style="margin-bottom:16px">Periode ini memiliki lebih dari 2.000 tugas selesai; laporan hanya memuat 2.000 pertama.</p>' : '') +
      (empty ? `<section class="card">${emptyState({ art: 'reports', title: 'Belum ada aktivitas di periode ini.', message: 'Selesaikan tugas atau pilih periode lain untuk melihat laporannya.' })}</section>` : `
      <div class="kpis">
        ${kpi('Tugas selesai', String(t.done), changeText(rep.change.done, ' dibanding sebelumnya'), chg(rep.change.done), t.done)}
        ${kpi('Tingkat penyelesaian', t.rate == null ? '—' : `${t.rate}%`, `${t.openDue} belum selesai bertenggat di periode`, '', t.rate, '%')}
        ${kpi('Waktu tercatat', t.minutes ? duration(t.minutes) : '—', t.minutes || rep.prev.minutes ? changeText(rep.change.minutes, ' dibanding sebelumnya') : 'Isi “Waktu aktual” saat menyelesaikan tugas', chg(rep.change.minutes))}
        ${rep.habits ? kpi('Konsistensi kebiasaan', rep.habits.pct == null ? '—' : `${rep.habits.pct}%`, rep.habits.total ? `${rep.habits.done} dari ${rep.habits.total} jadwal${rep.habits.partial ? ' (data terbatas)' : ''}` : 'Belum ada jadwal pada periode ini', rep.habits.pct != null ? 'k-primary' : '', rep.habits.pct, '%')
          : kpi('Target bergerak', String(rep.goals?.moved ?? 0), 'mendapat tugas selesai', '', rep.goals?.moved ?? 0)}
      </div>
      <div class="dash-main">
        ${rep.unit !== 'none' ? `<section class="card" aria-labelledby="rp-ch"><div class="row" style="justify-content:space-between;margin-bottom:16px"><div><h2 class="card-title" id="rp-ch">Aktivitas</h2><p class="muted small">${st.metric === 'minutes' ? 'Jam tercatat' : 'Tugas selesai'} per ${rep.unit === 'day' ? 'hari' : rep.unit === 'week' ? 'pekan' : 'bulan'}.</p></div>
          <div class="seg">${[['count', 'Tugas'], ['minutes', 'Jam']].map(([v, l]) => `<button type="button" class="seg-btn" data-metric="${v}" aria-pressed="${st.metric === v}">${l}</button>`).join('')}</div></div>
          <div id="rp-chart">${chartHtml(rep, st.metric, st.type, today, 'Grafik aktivitas laporan')}</div></section>` : `<section class="card"><h2 class="card-title">Tugas yang diselesaikan</h2><p class="muted small" style="margin-bottom:8px">${t.done} tugas pada hari ini.</p>${rep.highlights.map(h => `<div class="cat-row"><span style="flex:1;min-width:0">${esc(h.title)}</span><span class="muted small">${h.minutes ? esc(duration(h.minutes)) : ''}</span></div>`).join('') || '<p class="muted">Belum ada.</p>'}</section>`}
        ${rep.insight ? `<section class="card card-hero focus"><p class="eyebrow-w">WAWASAN PERIODE INI</p><h2>Hari paling produktif: ${esc(rep.insight.weekday)}.</h2><p>${rep.insight.count} tugas selesai pada hari itu. Lindungi waktu itu di kalender Anda.</p></section>`
          : `<section class="card"><h2 class="card-title">Wawasan</h2><p class="muted small" style="margin-top:6px">Wawasan muncul bila ada cukup tugas selesai (minimal ${getRule('reportInsightMin')}) dan satu hari jelas paling produktif.</p></section>`}
      </div>
      <div class="dash-main">
        <section class="card" aria-labelledby="rp-sm"><h2 class="card-title" id="rp-sm" style="margin-bottom:8px">Ringkasan periode</h2><div class="table-scroll"><table class="rtable"><thead><tr><th scope="col">Metrik</th><th scope="col">Periode ini</th><th scope="col">Sebelumnya</th><th scope="col">Perubahan</th></tr></thead><tbody>
          <tr><th scope="row">Tugas selesai</th><td>${t.done}</td><td>${rep.prev.done}</td><td class="${chg(rep.change.done)}">${esc(changeText(rep.change.done))}</td></tr>
          <tr><th scope="row">Waktu tercatat</th><td>${t.minutes ? esc(duration(t.minutes)) : '—'}</td><td>${rep.prev.minutes ? esc(duration(rep.prev.minutes)) : '—'}</td><td class="${chg(rep.change.minutes)}">${esc(changeText(rep.change.minutes))}</td></tr>
          <tr><th scope="row">Belum selesai (bertenggat di periode)</th><td>${t.openDue}</td><td>—</td><td>—</td></tr>
          ${rep.goals ? `<tr><th scope="row">Target bergerak / berakhir / tercapai</th><td>${rep.goals.moved} / ${rep.goals.ended} / ${rep.goals.endedCompleted}</td><td>—</td><td>—</td></tr>` : ''}
          <tr><th scope="row">Proyek bergerak</th><td>${rep.projects.moved}</td><td>—</td><td>—</td></tr></tbody></table></div></section>
        <section class="card" aria-labelledby="rp-ct"><h2 class="card-title" id="rp-ct" style="margin-bottom:12px">Ke mana waktu Anda pergi</h2>${rep.categories.length ? rep.categories.map(c => `<div class="cbar"><div class="row" style="justify-content:space-between"><span>${esc(c.name)}</span><b class="small">${c.count} tugas${c.minutes ? ' · ' + esc(duration(c.minutes)) : ''}</b></div>
          <div class="progress"><i style="width:${Math.max(3, ((byMin ? c.minutes : c.count) / maxC) * 100)}%;background:${esc(c.color || 'rgb(var(--c-muted))')}"></i></div></div>`).join('') : '<p class="muted small">Belum ada tugas selesai.</p>'}</section>
      </div>
      <section class="card" aria-labelledby="rp-ac"><h2 class="card-title" id="rp-ac" style="margin-bottom:8px">Ringkasan pencapaian</h2><ul class="ach">${achievements(rep).map(a => `<li>${esc(a)}</li>`).join('')}</ul></section>`);
    refreshIcons(); reveal();
  }

  const openPreview = () => {
    if (!rep) return;
    const name = appStore.get().user?.name || 'Pengguna';
    const html = reportSheet({ rep, type: st.type, range, userName: name, today, catName: id => categoryById(id)?.name || 'Tanpa kategori' });
    const m = openModal({ title: 'Pratinjau cetak (A4)', subtitle: 'Tampilan ini sama dengan hasil cetak. Warna dan grafik ikut tercetak.', size: 'xl', body: `<div class="sheet-wrap"><article class="print-sheet" id="print-sheet" aria-label="${esc(reportTitle(st.type))}">${html}</article></div>`,
      footer: '<button type="button" class="btn btn-secondary" data-close-prev>Tutup</button><button type="button" class="btn btn-primary" id="do-print"><i data-lucide="printer"></i> Cetak</button>' });
    m.el.querySelector('[data-close-prev]').addEventListener('click', () => m.close());
    m.el.querySelector('#do-print').addEventListener('click', () => {
      const clear = () => document.body.classList.remove('printing');
      document.body.classList.add('printing');
      window.addEventListener('afterprint', clear, { once: true });
      setTimeout(clear, 60000);
      try { window.print(); } catch (e) { clear(); toast({ title: 'Browser tidak dapat membuka dialog cetak.', type: 'error' }); }
    });
  };

  el.querySelector('#print-btn').addEventListener('click', () => { if (loading || !rep) toast({ title: 'Laporan masih dimuat.', type: 'info', duration: 2000 }); else openPreview(); });
  root.addEventListener('click', e => {
    if (e.target.closest('[data-retry]')) { load(); return; }
    const ty = e.target.closest('[data-type]');
    if (ty) { st.type = ty.dataset.type; st.anchor = today; st.error = ''; load(); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav) { st.anchor = nav.dataset.nav === 'today' ? today : shiftAnchor(st.type, st.anchor, Number(nav.dataset.nav)); load(); return; }
    const mt = e.target.closest('[data-metric]');
    if (mt) { st.metric = mt.dataset.metric; root.querySelectorAll('[data-metric]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.metric === st.metric)));
      const c = root.querySelector('#rp-chart'); if (c) { c.innerHTML = chartHtml(rep, st.metric, st.type, today, 'Grafik aktivitas laporan'); replay(c); } }
  });
  root.addEventListener('submit', e => {
    if (e.target.id !== 'custom-form') return;
    e.preventDefault();
    const s = e.target.elements.startKey.value, en = e.target.elements.endKey.value;
    const span = isDateKey(s) && isDateKey(en) ? (new Date(en) - new Date(s)) / 86400000 + 1 : NaN;
    st.error = !isDateKey(s) || !isDateKey(en) ? 'Isi kedua tanggal.' : en < s ? 'Tanggal akhir harus sama dengan atau setelah tanggal awal.' : span > 366 ? 'Rentang maksimal 366 hari.' : '';
    if (st.error) { draw(); return; }
    st.custom = { startKey: s, endKey: en }; load();
  });

  load();
  const offs = [subscribeTasks(() => { if (!loading) draw(); }), subscribeGoals(() => { if (!loading) draw(); }), subscribeProjects(() => { if (!loading) draw(); }), subscribeHabits(() => { if (!loading) draw(); }), subscribeCategories(() => { if (!loading) draw(); })];
  return () => { token++; offs.forEach(o => o()); document.body.classList.remove('printing'); };
}
