// Uji unit statistik kebiasaan & progres proyek. Jalankan (opsional): node tests/habit-stats.test.mjs
import { habitStats, dayCells, weekOverview, isScheduled, weekStartOf } from '../js/utils/habit-stats.js';
import { computeProjectProgress } from '../js/utils/progress.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m + (ok ? '' : `  (dapat ${JSON.stringify(a)}, harapan ${JSON.stringify(b)})`)); };
const add = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const T = '2026-12-02';                                       // Rabu
const S = (...keys) => new Set(keys);
const daily = (o = {}) => ({ id: 'h', frequency: 'daily', startKey: '2026-11-01', isActive: true, ...o });

// --- harian ---
eq(habitStats(daily(), S('2026-12-02', '2026-12-01', '2026-11-30'), T).streak, 3, 'harian: 3 hari berturut-turut termasuk hari ini');
eq(habitStats(daily(), S('2026-12-01', '2026-11-30'), T).streak, 2, 'hari ini BELUM selesai tidak memutus streak (hari belum berakhir)');
eq(habitStats(daily(), S('2026-12-02', '2026-11-30'), T).streak, 1, 'kemarin terlewat → streak putus, hanya hari ini = 1');
eq(habitStats(daily(), S('2026-11-30'), T).streak, 0, 'kemarin & hari ini kosong → 0');
eq(habitStats(daily(), new Set(), T).streak, 0, 'tanpa log → 0');
eq(habitStats(daily(), S('2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-12-02'), T).best, 4, 'rekor terbaik 4 hari (run lama)');
// --- jadwal tertentu: hari libur tidak memutus streak ---
const mwf = daily({ frequency: 'weekdays', days: [1, 3, 5] });  // Sen, Rab, Jum
eq([isScheduled(mwf, '2026-12-02'), isScheduled(mwf, '2026-12-01')], [true, false], 'Rabu terjadwal, Selasa tidak');
eq(habitStats(mwf, S('2026-12-02', '2026-11-30', '2026-11-27'), T).streak, 3, 'Sen-Rab-Jum: Selasa/Kamis (libur) tidak memutus → streak 3');
eq(habitStats(mwf, S('2026-12-02', '2026-11-27'), T).streak, 1, 'Senin 30 Nov terlewat → streak putus');
eq(habitStats(mwf, S('2026-11-30'), '2026-12-01').streak, 1, 'Selasa (libur) tidak dianggap terlewat');
eq(habitStats(mwf, new Set(), '2026-12-01').todayScheduled, false, 'Selasa bukan hari terjadwal');
// --- N kali seminggu ---
const w3 = daily({ frequency: 'weekly', targetCount: 3, startKey: '2026-11-02' });   // Senin 2 Nov
const wk = (...k) => S(...k);
let r = habitStats(w3, wk('2026-11-30', '2026-12-01', '2026-12-02'), T);
eq([r.streak, r.weekProgress], [1, { done: 3, target: 3 }], 'minggu ini 3/3 terpenuhi → streak 1 minggu');
r = habitStats(w3, wk('2026-12-01'), T);
eq([r.streak, r.weekProgress.done], [0, 1], 'minggu ini baru 1/3, minggu lalu kosong → 0');
r = habitStats(w3, wk('2026-11-23', '2026-11-24', '2026-11-25', '2026-12-01'), T);
eq(r.streak, 1, 'minggu berjalan belum memenuhi TIDAK memutus; minggu lalu 3/3 → streak 1');
r = habitStats(w3, wk('2026-11-16', '2026-11-17', '2026-11-18', '2026-11-23', '2026-11-24', '2026-11-25'), T);
eq([r.streak, r.best, r.unit], [2, 2, 'minggu'], 'dua minggu berturut-turut memenuhi → streak 2 minggu');
// --- tidak menghitung masa depan / sebelum habit dibuat ---
eq(habitStats(daily(), S('2026-12-03', '2026-12-04'), T).streak, 0, 'log tanggal masa depan diabaikan');
eq(habitStats(daily({ startKey: T }), new Set(), T).month, { done: 0, total: 1 }, 'habit baru hari ini: hanya 1 hari terjadwal (bukan sejak awal bulan)');
eq(habitStats(daily({ startKey: '2026-12-10' }), new Set(), T).streak, 0, 'habit mulai di masa depan → 0, tanpa error');
// --- laju bulan ini ---
eq(habitStats(daily({ startKey: '2026-11-01' }), S('2026-12-01', '2026-12-02'), T).month, { done: 2, total: 2 }, 'bulan ini: 2 dari 2 hari terjadwal sampai hari ini');
eq(habitStats(daily({ startKey: '2026-11-01' }), S('2026-12-02'), T).month, { done: 1, total: 2 }, 'bulan ini: 1 dari 2');
// --- jendela data dipotong ---
r = habitStats(daily({ startKey: '2026-01-01' }), S('2026-11-30', '2026-12-01', '2026-12-02'), T, { windowStartKey: '2026-11-30' });
eq([r.streak, r.streakTruncated], [3, true], 'streak mencapai awal jendela data → ditandai terpotong ("3+")');
r = habitStats(daily({ startKey: '2026-12-01' }), S('2026-12-01', '2026-12-02'), T, { windowStartKey: '2026-06-01' });
eq(r.streakTruncated, false, 'streak berawal dari tanggal mulai habit → tidak terpotong');
// --- sel kalender konsistensi ---
const cells = dayCells(mwf, S('2026-12-02'), '2026-12-15', T);
eq(cells.length, 31, 'Desember = 31 sel');
const T2 = '2026-12-10';                                       // Kamis
const st = k => dayCells(mwf, S('2026-12-02'), T2, T2).find(c => c.key === k).state;
eq([st('2026-12-02'), st('2026-12-01'), st('2026-12-11'), st('2026-12-07')], ['done', 'rest', 'future', 'missed'], 'sel: selesai / libur / masa depan / terlewat');
eq(dayCells(daily({ startKey: '2026-12-01' }), new Set(), T, T).find(c => c.key === '2026-11-30')?.state ?? 'tidak-ada', 'tidak-ada', 'sel bulan lain tidak dihasilkan');
eq(dayCells(daily({ startKey: '2026-12-02' }), new Set(), '2026-12-01', T)[0].state, 'before', 'sebelum habit dibuat → "before" (bukan terlewat)');
eq(dayCells(daily(), new Set(), T, T).find(c => c.key === T).state, 'pending', 'hari ini belum dicentang → pending (bukan terlewat)');
// --- ringkasan mingguan: hari depan tidak dihitung ---
const habits = [daily({ id: 'a' }), daily({ id: 'b' }), { ...w3, id: 'c' }];
const done = new Map([['a', S('2026-11-30', '2026-12-01', '2026-12-02')], ['b', S('2026-11-30')], ['c', S('2026-11-30')]]);
const keys = [0, 1, 2, 3].map(i => add('2026-11-30', i));
const wo = weekOverview(habits, done, keys, T);
eq(wo.map(d => d.future ? 'f' : `${d.done}/${d.total}`), ['2/2', '1/2', '1/2', 'f'], 'ringkasan mingguan: habit "N×/minggu" dikecualikan; hari depan = future');
eq(weekStartOf('2026-12-06', 1), '2026-11-30', 'awal pekan (Senin)');
// --- progres proyek ---
const P = [{ id: 'p1' }, { id: 'p2' }];
const pt = computeProjectProgress(P, [{ projectId: 'p1', status: 'completed' }, { projectId: 'p1', status: 'todo' }, { projectId: 'p1', status: 'cancelled' }, { projectId: null, status: 'todo' }]);
eq([pt.get('p1').done, pt.get('p1').total, pt.get('p1').pct], [1, 2, 50], 'proyek: 1/2 (dibatalkan tidak dihitung) = 50%');
eq(pt.get('p2').pct, null, 'proyek tanpa tugas → null (bukan 0%/100%)');
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
