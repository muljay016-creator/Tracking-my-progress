// Halaman Target: North Star, tab periode, peta target (hierarki), momentum, dan target angka.
import { pageHeader, emptyState, errorState, skeletonRows, progressBar } from '../components/ui.js';
import { ring } from '../components/ring.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { rangeLabel, periodChip } from '../utils/date.js';
import { computeGoalProgress } from '../utils/progress.js';
import { progressOpts, getRule } from '../utils/rules.js';
import { subscribeGoals, getGoals, getGoalMeta } from '../services/goal-service.js';
import { subscribeTasks, getLinkedTasks, getTaskMeta, restartTaskSync } from '../services/task-service.js';
import { friendlyError } from '../services/auth-service.js';
import { openGoalForm } from './goal-form.js';
import { playEnter } from '../utils/fx.js';
import { openGoalDetail } from './goal-detail.js';
import { PERIOD_LABEL, progressText, pctText, goalStatusBadge, sortByRank } from './goal-ui.js';

const TABS = [['all', 'Semua'], ['yearly', 'Tahunan'], ['monthly', 'Bulanan'], ['weekly', 'Mingguan'], ['daily', 'Harian']];
const STATUS_OPTS = [['active', 'Aktif'], ['completed', 'Tercapai'], ['archived', 'Diarsipkan'], ['all', 'Semua status']];

export function render(el) {
  const f = { tab: 'all', status: 'active' };
  let shown = false;
  const reveal = () => { if (!shown) { shown = true; playEnter(); } };
  el.innerHTML = pageHeader({
    title: 'Target', subtitle: 'Hubungkan usaha hari ini dengan gambaran besar.',
    action: '<button type="button" class="btn btn-primary" id="new-goal" aria-label="Buat target"><i data-lucide="plus"></i><span class="hide-sm">Buat target</span></button>'
  }) + `<div id="hero"></div>
    <div class="row" style="justify-content:space-between;margin-bottom:16px">
      <div class="tabs" id="gtabs" role="tablist" aria-label="Periode target"></div>
      <select id="g-status" class="input" style="width:auto" aria-label="Filter status">${STATUS_OPTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
    </div>
    <div class="goals-grid"><section class="card" id="roadmap" aria-labelledby="rm-t"><h2 class="card-title" id="rm-t">Peta target</h2>
      <p class="muted small" style="margin-bottom:12px">Ambisi Anda, dipecah menjadi langkah yang bisa dicapai.</p><div id="rm-body"></div></section>
      <aside class="stack" style="gap:16px" id="side"></aside></div>`;
  const $ = s => el.querySelector(s);

  const ready = () => getGoalMeta().loaded && getTaskMeta().linkedLoaded;
  const model = () => {
    const goals = getGoals(), prog = computeGoalProgress(goals, getLinkedTasks(), progressOpts());
    const vis = goals.filter(g => f.status === 'all' || g.status === f.status);
    return { goals, prog, vis };
  };

  function drawHero({ goals, prog }) {
    const g = goals.find(x => x.pinned && x.status === 'active');
    if (!g) { $('#hero').innerHTML = ''; return; }
    const desc = new Set(), walk = id => goals.filter(x => x.parentGoalId === id).forEach(c => { if (!desc.has(c.id)) { desc.add(c.id); walk(c.id); } });
    walk(g.id);
    const p = prog.get(g.id);
    $('#hero').innerHTML = `<button type="button" class="card hero-goal" data-id="${esc(g.id)}"><div><p class="eyebrow">NORTH STAR ${esc(g.startKey.slice(0, 4))}</p>
      <h2>${esc(g.title)}</h2><p class="muted small">${desc.size} target turunan · ${goals.filter(x => x.status === 'active').length} target aktif</p></div>
      <div class="hero-pct">${ring({ pct: p?.pct ?? null, size: 96, stroke: 10, label: 'Progres North Star' })}${p?.pct == null ? '<span class="muted small">Belum memiliki aktivitas</span>' : ''}</div></button>`;
  }

  function drawTabs() {
    $('#gtabs').innerHTML = TABS.map(([k, l]) => `<button type="button" class="tab" role="tab" data-tab="${k}" aria-selected="${f.tab === k}">${l}</button>`).join('');
  }

  const item = (g, p, depth) => `<li class="grow" style="--d:${depth}"><button type="button" class="gitem" data-id="${esc(g.id)}">
      <span class="gchip">${esc(periodChip(g))}</span>
      <span class="gbody"><b class="gtitle">${esc(g.title)} ${goalStatusBadge(g)}</b>
        <span class="muted small">Target ${esc(PERIOD_LABEL[g.periodType].toLowerCase())} · ${esc(progressText(g, p))} · ${esc(rangeLabel(g))}</span>
        ${p?.pct != null ? progressBar(p.pct) : ''}</span><span class="gpct">${esc(pctText(p))}</span></button></li>`;

  function drawRoadmap({ prog, vis }) {
    const body = $('#rm-body');
    if (!vis.length) {
      body.innerHTML = getGoals().length
        ? emptyState({ title: 'Tidak ada target di sini.', message: 'Ubah tab atau filter status.' })
        : emptyState({ art: 'goals', title: 'Belum ada target.', message: 'Mulai dari satu arah besar, lalu pecah menjadi langkah kecil.', action: '<button type="button" class="btn btn-primary" data-act="new">+ Buat target pertama</button>' });
      return;
    }
    let html = '';
    if (f.tab === 'all') {
      const ids = new Set(vis.map(g => g.id)), kids = new Map();
      vis.forEach(g => { if (g.parentGoalId && ids.has(g.parentGoalId)) (kids.get(g.parentGoalId) || kids.set(g.parentGoalId, []).get(g.parentGoalId)).push(g); });
      const walk = (g, d) => item(g, prog.get(g.id), Math.min(d, 4)) + (kids.get(g.id) || []).sort(sortByRank).map(c => walk(c, d + 1)).join('');
      html = vis.filter(g => !g.parentGoalId || !ids.has(g.parentGoalId)).sort(sortByRank).map(g => walk(g, 0)).join('');
    } else {
      html = vis.filter(g => g.periodType === f.tab).sort((a, b) => a.endKey.localeCompare(b.endKey)).map(g => item(g, prog.get(g.id), 0)).join('')
        || emptyState({ title: `Belum ada target ${PERIOD_LABEL[f.tab].toLowerCase()}.`, message: 'Buat target baru atau ubah filter status.' });
    }
    body.innerHTML = `<ul class="glist">${html}</ul>`;
  }

  function drawSide({ goals, prog }) {
    const active = goals.filter(g => g.status === 'active');
    const near = active.filter(g => { const p = prog.get(g.id)?.pct; return p != null && p >= getRule('nearThreshold') && p < 100; });
    const manual = active.filter(g => g.mode === 'manual');
    $('#side').innerHTML =
      (near.length ? `<section class="card"><h2 class="card-title">Jaga momentum</h2><p style="font-size:20px;font-weight:600;margin:10px 0 4px">${near.length} target hampir tercapai.</p>
        <p class="muted small">Dorongan kecil minggu ini bisa mengubah progres menjadi pencapaian.</p>
        <button type="button" class="btn btn-secondary" data-act="weekly" style="margin-top:12px;width:100%">Tinjau target mingguan</button></section>` : '') +
      manual.map(g => { const p = prog.get(g.id); return `<button type="button" class="card gcard" data-id="${esc(g.id)}"><b>${esc(g.title)}</b>
        <span class="muted small">${esc(progressText(g, p))} · ${esc(pctText(p))}</span>${p?.pct != null ? progressBar(p.pct, 'success') : ''}</button>`; }).join('');
  }

  function drawAll() {
    const gm = getGoalMeta(), tm = getTaskMeta();
    if (gm.error || tm.linkedError) {
      $('#hero').innerHTML = ''; $('#side').innerHTML = '';
      $('#rm-body').innerHTML = errorState({ title: 'Tidak dapat memuat target', message: friendlyError(gm.error || tm.linkedError) });
      return;
    }
    drawTabs();
    if (!ready()) { $('#rm-body').innerHTML = skeletonRows(4); return; }
    const m = model();
    drawHero(m); drawRoadmap(m); drawSide(m);
    refreshIcons();
    reveal();
  }

  $('#new-goal').addEventListener('click', () => openGoalForm());
  $('#g-status').addEventListener('change', e => { f.status = e.target.value; drawAll(); });
  $('#gtabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { f.tab = b.dataset.tab; drawAll(); } });
  const onClick = e => {
    if (e.target.closest('[data-retry]')) { restartTaskSync(); return; }
    const g = e.target.closest('[data-id]');
    if (g) { openGoalDetail(g.dataset.id); return; }
    const a = e.target.closest('[data-act]');
    if (a?.dataset.act === 'new') openGoalForm();
    if (a?.dataset.act === 'weekly') { f.tab = 'weekly'; drawAll(); }
  };
  el.addEventListener('click', onClick);

  drawAll();
  const offG = subscribeGoals(drawAll), offT = subscribeTasks(drawAll);
  return () => { offG(); offT(); el.removeEventListener('click', onClick); };
}
