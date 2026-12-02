// Uji unit perhitungan progres. Jalankan (opsional, butuh Node): node tests/progress.test.mjs
import { computeGoalProgress } from '../js/utils/progress.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { const ok = Object.is(a, b) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m + (ok ? '' : `  (dapat ${a}, harapan ${b})`)); };
const G = (id, o = {}) => ({ id, parentGoalId: null, mode: 'tasks', status: 'active', ...o });
const T = (id, goalId, status) => ({ id, goalId, status });

// 1. goal tanpa tugas & tanpa turunan → null (bukan 0% / 100%)
eq(computeGoalProgress([G('a')], []).get('a').pct, null, 'goal kosong → null');
// 2. tugas: 1 dari 2 selesai → 50%
let r = computeGoalProgress([G('a')], [T(1, 'a', 'completed'), T(2, 'a', 'todo')]).get('a');
eq(r.pct, 50, '1/2 tugas selesai → 50%'); eq(r.doneTasks, 1, 'doneTasks'); eq(r.totalTasks, 2, 'totalTasks');
// 3. tugas dibatalkan tidak masuk penyebut
eq(computeGoalProgress([G('a')], [T(1, 'a', 'completed'), T(2, 'a', 'cancelled')]).get('a').pct, 100, 'batal tidak dihitung → 100%');
// 4. semua dibatalkan → null
eq(computeGoalProgress([G('a')], [T(1, 'a', 'cancelled')]).get('a').pct, null, 'hanya tugas batal → null');
// 5. in_progress dihitung 0
eq(computeGoalProgress([G('a')], [T(1, 'a', 'in_progress'), T(2, 'a', 'completed')]).get('a').pct, 50, 'in_progress = 0');
// 6. hierarki: bulanan punya 2 tugas (1 selesai) + turunan mingguan 50% → rata-rata (1,0,0.5) = 50%
const goals = [G('y'), G('m', { parentGoalId: 'y' }), G('w', { parentGoalId: 'm' }), G('d', { parentGoalId: 'w' })];
const tasks = [T(1, 'm', 'completed'), T(2, 'm', 'todo'), T(3, 'w', 'completed'), T(4, 'w', 'todo')];
let p = computeGoalProgress(goals, tasks);
eq(p.get('w').pct, 50, 'mingguan = 50%'); eq(p.get('m').pct, 50, 'bulanan = (1+0+0.5)/3 = 50%'); eq(p.get('y').pct, 50, 'tahunan dari turunan = 50%');
eq(p.get('d').pct, null, 'harian tanpa aktivitas → null'); eq(p.get('w').children, 0, 'turunan tanpa aktivitas tidak dihitung');
// 7. turunan tanpa aktivitas tidak menarik progres induk ke bawah
eq(computeGoalProgress([G('m'), G('w', { parentGoalId: 'm' })], [T(1, 'm', 'completed')]).get('m').pct, 100, 'turunan kosong diabaikan');
// 8. turunan diarsipkan diabaikan
eq(computeGoalProgress([G('m'), G('w', { parentGoalId: 'm', status: 'archived' })], [T(1, 'm', 'completed'), T(2, 'w', 'todo')]).get('m').pct, 100, 'turunan diarsipkan diabaikan');
// 9. manual
const man = G('b', { mode: 'manual', target: 12, current: 9, unit: 'buku' });
eq(computeGoalProgress([man], []).get('b').pct, 75, 'manual 9/12 = 75%');
eq(computeGoalProgress([{ ...man, current: 20 }], []).get('b').pct, 100, 'manual dibatasi 100%');
eq(computeGoalProgress([{ ...man, current: 0 }], []).get('b').pct, 0, 'manual 0/12 = 0% (bukan null)');
eq(computeGoalProgress([{ ...man, target: 0 }], []).get('b').pct, null, 'manual target 0 → null');
// 10. manual sebagai turunan ikut dihitung; tugas yang tertaut ke goal manual diabaikan
p = computeGoalProgress([G('y'), { ...man, parentGoalId: 'y' }], [T(1, 'b', 'completed')]);
eq(p.get('y').pct, 75, 'turunan manual 75% masuk induk'); eq(p.get('b').pct, 75, 'tugas pada goal manual diabaikan');
// 11. induk tidak ada di daftar → diperlakukan sebagai akar
eq(computeGoalProgress([G('x', { parentGoalId: 'hilang' })], [T(1, 'x', 'completed')]).get('x').pct, 100, 'induk hilang → tetap dihitung');
// 12. siklus data rusak tidak membuat loop tak hingga
eq(typeof computeGoalProgress([G('a', { parentGoalId: 'b' }), G('b', { parentGoalId: 'a' })], []).get('a'), 'object', 'siklus tidak menggantung');
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
