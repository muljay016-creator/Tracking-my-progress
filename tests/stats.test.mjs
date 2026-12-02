// Uji unit statistik dashboard. Jalankan (opsional): node tests/stats.test.mjs
import { weekKeys, monthKeys, bucketByDay, sum, pctChange, todayPlan, niceMax } from '../js/utils/stats.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m + (ok ? '' : `  (dapat ${JSON.stringify(a)}, harapan ${JSON.stringify(b)})`)); };
const keyOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const done = (iso, min = null) => ({ status: 'completed', completedAt: new Date(iso), actualMinutes: min });

eq(weekKeys('2026-12-01', 1), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'], 'minggu mulai Senin (Selasa 1 Des)');
eq(weekKeys('2026-12-06', 1)[0], '2026-11-30', 'Minggu 6 Des masih di minggu yang sama (Senin 30 Nov)');
eq(weekKeys('2026-12-01', 0)[0], '2026-11-29', 'minggu mulai Minggu');
eq(monthKeys('2026-02-10').length, 28, 'Februari 2026 = 28 hari'); eq(monthKeys('2028-02-10').length, 29, 'Februari 2028 (kabisat) = 29 hari'); eq(monthKeys('2026-12-01')[30], '2026-12-31', 'Desember berakhir 31');

const keys = weekKeys('2026-12-01', 1);
// batas hari memakai zona waktu pengguna: 17:30Z = 00:30 WIB hari berikutnya
const tasks = [done('2026-12-01T17:30:00Z', 10), done('2026-12-01T16:50:00Z', 20), done('2026-11-30T03:00:00Z', 60)];
eq(bucketByDay(tasks, keys, 'count', keyOf), [1, 1, 1, 0, 0, 0, 0], 'batas tengah malam WIB: 16:50Z → 1 Des, 17:30Z → 2 Des');
eq(bucketByDay(tasks, keys, 'minutes', keyOf), [60, 20, 10, 0, 0, 0, 0], 'menit dijumlah per hari');
eq(bucketByDay([{ status: 'todo', completedAt: new Date('2026-12-01T03:00:00Z') }, { status: 'cancelled', completedAt: new Date('2026-12-01T03:00:00Z') }], keys, 'count', keyOf), [0, 0, 0, 0, 0, 0, 0], 'hanya status selesai yang dihitung');
eq(bucketByDay([done('2026-12-01T03:00:00Z', null), done('2026-12-01T04:00:00Z', 'x')], keys, 'minutes', keyOf)[1], 0, 'actualMinutes kosong/ngawur dihitung 0, tidak NaN');
eq(bucketByDay([done('2026-10-01T03:00:00Z')], keys, 'count', keyOf), [0, 0, 0, 0, 0, 0, 0], 'di luar rentang diabaikan');
eq(sum([1, 2, 3.5]), 6.5, 'sum');

eq(pctChange(120, 100), 20, 'naik 20%'); eq(pctChange(50, 100), -50, 'turun 50%'); eq(pctChange(5, 0), null, 'pembanding 0 → null (tidak dikarang)'); eq(pctChange(0, 0), null, '0 vs 0 → null');

const open = [{ status: 'todo', dueDateKey: '2026-12-01' }, { status: 'in_progress', dueDateKey: '2026-12-01' }, { status: 'todo', dueDateKey: '2026-12-02' }, { status: 'todo', dueDateKey: null }];
const comp = [done('2026-12-01T03:00:00Z'), done('2026-11-30T03:00:00Z')];
eq(todayPlan(open, comp, '2026-12-01', keyOf), { done: 1, remaining: 2, total: 3, pct: 33 }, 'rencana hari ini: 1 selesai + 2 terbuka = 33%');
eq(todayPlan([], [], '2026-12-01', keyOf), { done: 0, remaining: 0, total: 0, pct: null }, 'tanpa rencana → pct null (bukan 0%/100%)');
eq(todayPlan([], [done('2026-12-01T03:00:00Z')], '2026-12-01', keyOf).pct, 100, 'semua selesai = 100%');

eq(niceMax(0), 1, 'niceMax(0)'); eq(niceMax(2.4), 5, 'niceMax(2.4)=5'); eq(niceMax(7), 10, 'niceMax(7)=10'); eq(niceMax(3, 4), 5, 'niceMax(3,min4)=5'); eq(niceMax(1, 4), 4, 'niceMax(1,min4)=4'); eq(niceMax(18), 20, 'niceMax(18)=20');
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
