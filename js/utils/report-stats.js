// Perhitungan laporan — fungsi murni (tanpa Firebase/DOM/zona waktu global). keyOf(date) → 'YYYY-MM-DD' di zona waktu pengguna.
import { habitRangeStats } from './habit-stats.js';

const pad = n => String(n).padStart(2, '0');
const add = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const dow = key => new Date(key + 'T00:00:00Z').getUTCDay();
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const between = (a, b) => { const o = []; for (let k = a; k <= b; k = add(k, 1)) o.push(k); return o; };
const sum = a => a.reduce((x, y) => x + y, 0);
const pctChange = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);
export const WEEKDAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function periodRange(type, anchor, wso = 1, custom = null) {
  const [y, m] = anchor.split('-').map(Number);
  if (type === 'day') return { startKey: anchor, endKey: anchor };
  if (type === 'week') { const s = add(anchor, -((dow(anchor) - wso + 7) % 7)); return { startKey: s, endKey: add(s, 6) }; }
  if (type === 'month') return { startKey: `${y}-${pad(m)}-01`, endKey: `${y}-${pad(m)}-${pad(dim(y, m))}` };
  if (type === 'year') return { startKey: `${y}-01-01`, endKey: `${y}-12-31` };
  return { startKey: custom.startKey, endKey: custom.endKey };
}

export function shiftAnchor(type, anchor, n) {
  if (type === 'day') return add(anchor, n);
  if (type === 'week') return add(anchor, 7 * n);
  const [y, m, d] = anchor.split('-').map(Number);
  if (type === 'month') { const t = new Date(Date.UTC(y, m - 1 + n, 1)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(Math.min(d, dim(t.getUTCFullYear(), t.getUTCMonth() + 1)))}`; }
  return `${y + n}-${pad(m)}-${pad(Math.min(d, dim(y + n, m)))}`;
}

// Periode pembanding: periode kalender sebelumnya (atau rentang kustom dengan panjang sama tepat sebelumnya)
export function previousRange(range, type, wso = 1) {
  if (type === 'custom') { const len = between(range.startKey, range.endKey).length; return { startKey: add(range.startKey, -len), endKey: add(range.startKey, -1) }; }
  return periodRange(type, shiftAnchor(type, range.startKey, -1), wso);
}

// Wadah grafik: per hari (≤ 62 hari), per bulan (tahun), atau per pekan (kustom panjang). Harian → tanpa grafik.
export function bucketsFor(range, type, wso = 1) {
  const keys = between(range.startKey, range.endKey);
  if (type === 'day' || keys.length === 1) return { unit: 'none', items: [] };
  if (type === 'year') {
    const y = Number(range.startKey.slice(0, 4));
    return { unit: 'month', items: Array.from({ length: 12 }, (_, i) => ({ startKey: `${y}-${pad(i + 1)}-01`, endKey: `${y}-${pad(i + 1)}-${pad(dim(y, i + 1))}` })) };
  }
  if (keys.length <= 62) return { unit: 'day', items: keys.map(k => ({ startKey: k, endKey: k })) };
  const items = [];
  for (let s = add(range.startKey, -((dow(range.startKey) - wso + 7) % 7)); s <= range.endKey; s = add(s, 7)) {
    items.push({ startKey: s < range.startKey ? range.startKey : s, endKey: add(s, 6) > range.endKey ? range.endKey : add(s, 6) });
  }
  return { unit: 'week', items };
}

export function computeReport(i) {
  const { type, range, prev, keyOf, wso = 1 } = i;
  const inR = (t, r) => { const k = keyOf(t.completedAt); return k >= r.startKey && k <= r.endKey; };
  const done = i.doneTasks.filter(t => t.status === 'completed' && t.completedAt);
  const cur = done.filter(t => inR(t, range)), pre = done.filter(t => inR(t, prev));
  const openDue = i.openTasks.filter(t => (t.status === 'todo' || t.status === 'in_progress') && t.dueDateKey && t.dueDateKey >= range.startKey && t.dueDateKey <= range.endKey);
  const mins = ts => sum(ts.map(t => Number(t.actualMinutes) || 0));
  const total = cur.length + openDue.length;

  const bk = bucketsFor(range, type, wso);
  const series = bk.items.map(b => { const ts = cur.filter(t => { const k = keyOf(t.completedAt); return k >= b.startKey && k <= b.endKey; }); return { ...b, count: ts.length, minutes: mins(ts) }; });

  const groups = new Map();
  for (const t of cur) {
    const id = i.categories.has(t.categoryId) ? t.categoryId : 'none', g = groups.get(id) || { id, name: id === 'none' ? 'Tanpa kategori' : i.categories.get(id).name, color: id === 'none' ? null : i.categories.get(id).color, count: 0, minutes: 0 };
    g.count++; g.minutes += Number(t.actualMinutes) || 0; groups.set(id, g);
  }
  let cats = [...groups.values()].sort((a, b) => b.minutes - a.minutes || b.count - a.count || a.name.localeCompare(b.name, 'id'));
  if (cats.length > i.topN) { const rest = cats.slice(i.topN); cats = [...cats.slice(0, i.topN), { id: 'other', name: 'Lainnya', color: null, count: sum(rest.map(c => c.count)), minutes: sum(rest.map(c => c.minutes)) }]; }

  const goalIds = new Set(cur.map(t => t.goalId).filter(id => id && i.goals.some(g => g.id === id)));
  const projIds = new Set(cur.map(t => t.projectId).filter(id => id && i.projects.some(p => p.id === id)));
  const ended = i.goals.filter(g => g.status !== 'archived' && g.endKey >= range.startKey && g.endKey <= range.endKey);

  let habits = null;
  if (i.includeHabits) {
    const act = i.habits.filter(h => h.isActive);
    const r = act.reduce((a, h) => { const s = habitRangeStats(h, i.doneMap.get(h.id) || new Set(), range.startKey, range.endKey, i.today, wso, i.windowStartKey); return { done: a.done + s.done, total: a.total + s.total }; }, { done: 0, total: 0 });
    habits = { ...r, pct: r.total ? Math.round((r.done / r.total) * 100) : null, partial: range.startKey < i.windowStartKey };
  }

  let insight = null;
  if (cur.length >= i.insightMin) {
    const by = Array(7).fill(0);
    cur.forEach(t => { by[dow(keyOf(t.completedAt))]++; });
    const ranked = by.map((c, d) => ({ d, c })).sort((a, b) => b.c - a.c);
    if (ranked[0].c > ranked[1].c) insight = { weekday: WEEKDAY_NAMES[ranked[0].d], count: ranked[0].c };
  }

  return {
    totals: { done: cur.length, openDue: openDue.length, total, rate: total ? Math.round((cur.length / total) * 100) : null, minutes: mins(cur) },
    prev: { done: pre.length, minutes: mins(pre) },
    change: { done: pctChange(cur.length, pre.length), minutes: pctChange(mins(cur), mins(pre)) },
    series, unit: bk.unit, categories: cats,
    goals: i.includeGoals ? { moved: goalIds.size, ended: ended.length, endedCompleted: ended.filter(g => g.status === 'completed').length } : null,
    projects: { moved: projIds.size }, habits, insight,
    highlights: [...cur].sort((a, b) => b.completedAt - a.completedAt).slice(0, 10).map(t => ({ title: t.title, key: keyOf(t.completedAt), minutes: Number(t.actualMinutes) || 0, categoryId: t.categoryId }))
  };
}
