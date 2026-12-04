// Uji unit logika laporan. Jalankan (opsional): node tests/report-stats.test.mjs
import { periodRange, shiftAnchor, previousRange, bucketsFor, computeReport } from '../js/utils/report-stats.js';
import { habitRangeStats } from '../js/utils/habit-stats.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m + (ok ? '' : `  (dapat ${JSON.stringify(a)}, harapan ${JSON.stringify(b)})`)); };
const keyOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const S = (...k) => new Set(k);

// --- rentang periode ---
eq(periodRange('week', '2026-12-02', 1), { startKey: '2026-11-30', endKey: '2026-12-06' }, 'minggu (Senin–Minggu)');
eq(periodRange('week', '2026-12-02', 0), { startKey: '2026-11-29', endKey: '2026-12-05' }, 'minggu mulai Minggu');
eq(periodRange('month', '2026-02-10'), { startKey: '2026-02-01', endKey: '2026-02-28' }, 'Februari 2026');
eq(periodRange('month', '2028-02-10').endKey, '2028-02-29', 'Februari kabisat');
eq(periodRange('year', '2026-08-15'), { startKey: '2026-01-01', endKey: '2026-12-31' }, 'tahun');
eq(periodRange('day', '2026-12-02'), { startKey: '2026-12-02', endKey: '2026-12-02' }, 'hari');
eq(periodRange('custom', 'x', 1, { startKey: '2026-12-01', endKey: '2026-12-10' }), { startKey: '2026-12-01', endKey: '2026-12-10' }, 'kustom');
eq(shiftAnchor('month', '2026-01-31', 1), '2026-02-28', 'geser bulan: 31 Jan + 1 bulan → 28 Feb (tidak meluber)');
eq(shiftAnchor('month', '2026-12-15', 1), '2027-01-15', 'geser bulan lintas tahun'); eq(shiftAnchor('year', '2028-02-29', 1), '2029-02-28', 'geser tahun dari 29 Feb');
eq(previousRange(periodRange('week', '2026-12-02'), 'week'), { startKey: '2026-11-23', endKey: '2026-11-29' }, 'pembanding minggu = minggu lalu');
eq(previousRange(periodRange('month', '2026-03-10'), 'month'), { startKey: '2026-02-01', endKey: '2026-02-28' }, 'pembanding bulan = bulan lalu (28 hari)');
eq(previousRange({ startKey: '2026-12-01', endKey: '2026-12-10' }, 'custom'), { startKey: '2026-11-21', endKey: '2026-11-30' }, 'pembanding kustom = 10 hari sebelumnya');

// --- wadah grafik ---
eq(bucketsFor(periodRange('week', '2026-12-02'), 'week').items.length, 7, 'minggu: 7 wadah harian');
eq(bucketsFor(periodRange('year', '2026-12-02'), 'year').unit + bucketsFor(periodRange('year', '2026-12-02'), 'year').items.length, 'month12', 'tahun: 12 wadah bulanan');
eq(bucketsFor(periodRange('day', '2026-12-02'), 'day').unit, 'none', 'harian: tanpa grafik');
const long = bucketsFor({ startKey: '2026-10-01', endKey: '2026-12-31' }, 'custom');
eq([long.unit, long.items[0].startKey, long.items.at(-1).endKey], ['week', '2026-10-01', '2026-12-31'], 'kustom >62 hari: wadah pekanan terpotong di batas rentang');

// --- laporan ---
const T = (o) => ({ status: 'completed', actualMinutes: null, categoryId: null, goalId: null, projectId: null, ...o, completedAt: new Date(o.at) });
const cats = new Map([['c1', { name: 'Belajar', color: '#111' }], ['c2', { name: 'Membaca', color: '#222' }]]);
const range = periodRange('week', '2026-12-02'), prev = previousRange(range, 'week');
const base = { type: 'week', range, prev, keyOf, wso: 1, categories: cats, goals: [{ id: 'g1', endKey: '2026-12-04', status: 'completed' }, { id: 'g2', endKey: '2026-12-06', status: 'active' }, { id: 'g3', endKey: '2026-12-20', status: 'active' }],
  projects: [{ id: 'p1' }], habits: [], doneMap: new Map(), windowStartKey: '2026-06-01', today: '2026-12-02', topN: 5, insightMin: 3, includeHabits: false, includeGoals: true };
const done = [
  T({ at: '2026-12-01T03:00:00Z', actualMinutes: 60, categoryId: 'c1', goalId: 'g1' }), T({ at: '2026-12-01T05:00:00Z', actualMinutes: 30, categoryId: 'c1', projectId: 'p1' }),
  T({ at: '2026-12-02T03:00:00Z', actualMinutes: 90, categoryId: 'c2', goalId: 'g1' }), T({ at: '2026-11-30T03:00:00Z' }),
  T({ at: '2026-11-25T03:00:00Z', actualMinutes: 60, categoryId: 'c1' }), T({ at: '2026-11-26T03:00:00Z', actualMinutes: 60 }),     // minggu lalu
  { status: 'cancelled', completedAt: new Date('2026-12-01T03:00:00Z') }
];
const open = [{ status: 'todo', dueDateKey: '2026-12-03' }, { status: 'in_progress', dueDateKey: '2026-12-10' }, { status: 'todo', dueDateKey: null }];
let r = computeReport({ ...base, doneTasks: done, openTasks: open });
eq([r.totals.done, r.totals.openDue, r.totals.total, r.totals.rate, r.totals.minutes], [4, 1, 5, 80, 180], 'total: 4 selesai + 1 belum selesai bertenggat di periode = 5 (80%), 180 menit; yang dibatalkan/di luar periode tidak ikut');
eq([r.prev.done, r.prev.minutes, r.change.done, r.change.minutes], [2, 120, 100, 50], 'pembanding minggu lalu: 2 tugas/120 mnt → +100% / +50%');
eq(r.series.map(s => s.count), [1, 2, 1, 0, 0, 0, 0], 'seri harian (batas hari mengikuti zona waktu)');
eq(r.categories.map(c => `${c.name}:${c.count}:${c.minutes}`), ['Belajar:2:90', 'Membaca:1:90', 'Tanpa kategori:1:0'], 'kategori: menit sama (90) → diurutkan menurut jumlah tugas');
eq([r.goals.moved, r.goals.ended, r.goals.endedCompleted, r.projects.moved], [1, 2, 1, 1], 'target bergerak (1), berakhir di periode (2), tercapai (1); proyek bergerak (1)');
eq(r.insight, { weekday: 'Selasa', count: 2 }, 'wawasan: hari paling produktif (menang tunggal)');
eq(computeReport({ ...base, doneTasks: done, openTasks: open, insightMin: 5 }).insight, null, 'wawasan tidak muncul bila tugas < batas minimal');
const tie = [T({ at: '2026-12-01T03:00:00Z' }), T({ at: '2026-12-02T03:00:00Z' }), T({ at: '2026-12-03T03:00:00Z' })];
eq(computeReport({ ...base, doneTasks: tie, openTasks: [] }).insight, null, 'seri (semua hari sama) → tidak ada wawasan dikarang');
eq(computeReport({ ...base, doneTasks: done, openTasks: open, includeGoals: false }).goals, null, 'aturan: target dapat disembunyikan');
eq(computeReport({ ...base, doneTasks: [], openTasks: [] }).totals, { done: 0, openDue: 0, total: 0, rate: null, minutes: 0 }, 'periode kosong → rate null (bukan 0%/100%)');
eq(computeReport({ ...base, doneTasks: [], openTasks: [] }).change, { done: null, minutes: null }, 'tanpa pembanding → perubahan null');
const many = Array.from({ length: 4 }, (_, n) => T({ at: '2026-12-01T03:00:00Z', categoryId: 'c1', actualMinutes: 10 })).concat([T({ at: '2026-12-01T03:00:00Z', categoryId: 'c2', actualMinutes: 5 }), T({ at: '2026-12-01T03:00:00Z' })]);
const top = computeReport({ ...base, doneTasks: many, openTasks: [], topN: 1 }).categories;
eq(top.map(c => `${c.name}:${c.count}`), ['Belajar:4', 'Lainnya:2'], 'kategori melebihi batas digabung "Lainnya"');
eq(computeReport({ ...base, doneTasks: [T({ at: '2026-12-01T03:00:00Z', categoryId: 'dihapus' })], openTasks: [] }).categories[0].name, 'Tanpa kategori', 'kategori yang sudah dihapus → "Tanpa kategori"');

// --- kebiasaan pada rentang ---
const daily = { id: 'h', frequency: 'daily', startKey: '2026-11-01', isActive: true };
eq(habitRangeStats(daily, S('2026-12-01', '2026-12-02'), '2026-11-30', '2026-12-06', '2026-12-02'), { done: 2, total: 3 }, 'harian: sampai hari ini saja (30 Nov–2 Des = 3 jadwal), 2 selesai');
eq(habitRangeStats({ ...daily, startKey: '2026-12-02' }, new Set(), '2026-11-30', '2026-12-06', '2026-12-02'), { done: 0, total: 1 }, 'tidak menghitung sebelum habit dibuat');
eq(habitRangeStats(daily, new Set(), '2026-12-05', '2026-12-09', '2026-12-02'), { done: 0, total: 0 }, 'rentang di masa depan → 0/0');
eq(habitRangeStats(daily, S('2026-05-20'), '2026-05-01', '2026-05-31', '2026-12-02', 1, '2026-06-01'), { done: 0, total: 0 }, 'sebelum jendela data → tidak dihitung (bukan "terlewat")');
const w3 = { id: 'w', frequency: 'weekly', targetCount: 3, startKey: '2026-11-01', isActive: true };
eq(habitRangeStats(w3, S('2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'), '2026-11-30', '2026-12-06', '2026-12-06'), { done: 3, total: 3 }, 'N×/minggu: 4 centang dibatasi target 3');
eq(habitRangeStats(w3, S('2026-12-01'), '2026-12-01', '2026-12-02', '2026-12-02'), { done: 1, total: 1 }, 'rentang pendek (2 hari): target diproporsikan = 1');
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
