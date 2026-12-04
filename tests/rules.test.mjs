// Uji skema & validasi aturan aplikasi. Jalankan (opsional): node tests/rules.test.mjs
import { RULES, GROUPS } from '../js/config/rules-schema.js';
import { DEFS, defaults, coerce, loadRules, getRule, crossCheck, progressOpts } from '../js/utils/rules.js';
import { computeGoalProgress, computeProjectProgress } from '../js/utils/progress.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m + (ok ? '' : `  (dapat ${JSON.stringify(a)}, harapan ${JSON.stringify(b)})`)); };

// --- integritas skema ---
eq(new Set(RULES.map(r => r.key)).size, RULES.length, 'kunci aturan unik');
eq(RULES.every(r => GROUPS.some(g => g[0] === r.group)), true, 'setiap aturan punya grup yang valid');
eq(RULES.every(r => /^[a-zA-Z][a-zA-Z0-9]*$/.test(r.key)), true, 'kunci aman untuk path Firestore (tanpa titik/spasi)');
eq(RULES.every(r => r.help && r.label), true, 'setiap aturan punya label & bantuan');
eq(RULES.every(r => coerce(r, String(r.default)).ok), true, 'nilai bawaan setiap aturan lolos validasinya sendiri');
eq(RULES.filter(r => r.type === 'number').every(r => r.min <= r.default && r.default <= r.max), true, 'bawaan numerik berada dalam rentang');
eq(RULES.filter(r => r.type === 'select').every(r => r.options.some(([v]) => String(v) === String(r.default))), true, 'bawaan select ada di opsinya');
eq(crossCheck(defaults()), null, 'nilai bawaan lolos aturan antar-kunci');

// --- validasi nilai ---
const num = DEFS.get('nearThreshold');
eq([coerce(num, 80).ok, coerce(num, '80').ok, coerce(num, '80,0').ok], [true, true, true], 'angka: 80 / "80" / "80,0" diterima');
eq([coerce(num, 49).ok, coerce(num, 100).ok, coerce(num, 75.5).ok, coerce(num, '').ok, coerce(num, 'abc').ok, coerce(num, null).ok], [false, false, false, false, false, false], 'angka di luar rentang / pecahan / kosong / bukan angka ditolak');
eq(coerce(DEFS.get('celebrate'), 'false'), { ok: true, value: false }, 'bool: "false" → false');
eq(coerce(DEFS.get('celebrate'), 'mungkin').ok, false, 'bool ngawur ditolak');
eq(coerce(DEFS.get('motion'), 'off').ok, true, 'select valid diterima'); eq(coerce(DEFS.get('motion'), 'ngebut').ok, false, 'select tak dikenal ditolak');
eq(coerce(DEFS.get('weekStartsOn'), '0'), { ok: true, value: 0 }, 'select numerik: "0" → angka 0');

// --- pemuatan: data rusak tidak merusak aplikasi ---
loadRules({ nearThreshold: 90, motion: 'off', toastSeconds: 999, celebrate: 'x', kunciAsing: 1, weekStartsOn: 0 });
eq([getRule('nearThreshold'), getRule('motion')], [90, 'off'], 'nilai valid dipakai');
eq([getRule('toastSeconds'), getRule('celebrate')], [5, true], 'nilai tidak valid → kembali ke bawaan');
eq(getRule('kunciAsing'), undefined, 'kunci asing diabaikan'); eq(getRule('weekStartsOn'), undefined, 'aturan bertanda prefs tidak dimuat dari appRules');
loadRules({ calHourStart: 12, calHourEnd: 14 });   // masing-masing valid, tetapi selisih hanya 2 jam
eq([getRule('calHourStart'), getRule('calHourEnd')], [6, 22], 'jam awal/akhir tidak konsisten → keduanya kembali ke bawaan');
loadRules(null); eq(getRule('nearThreshold'), 75, 'loadRules(null) = semua bawaan');

// --- bobot tugas "Berjalan" memengaruhi progres ---
const G = [{ id: 'g', parentGoalId: null, mode: 'tasks', status: 'active' }];
const tasks = [{ goalId: 'g', status: 'completed' }, { goalId: 'g', status: 'in_progress' }, { goalId: 'g', status: 'todo' }, { goalId: 'g', status: 'in_progress' }];
eq(computeGoalProgress(G, tasks).get('g').pct, 25, 'bobot 0% (bawaan): 1 dari 4 = 25%');
eq(computeGoalProgress(G, tasks, { inProgressWeight: 50 }).get('g').pct, 50, 'bobot 50%: (1 + 0,5 + 0,5) / 4 = 50%');
eq(computeGoalProgress(G, tasks, { inProgressWeight: 50 }).get('g').doneTasks, 1, 'jumlah "selesai" tetap hanya yang selesai (1)');
const P = [{ id: 'p' }], pt = tasks.map(t => ({ ...t, projectId: 'p', goalId: null }));
eq(computeProjectProgress(P, pt, { inProgressWeight: 50 }).get('p').pct, 50, 'proyek: bobot 50% → 50%'); eq(computeProjectProgress(P, pt).get('p').pct, 25, 'proyek: bawaan 25%');
loadRules({ inProgressWeight: 40 }); eq(progressOpts(), { inProgressWeight: 40 }, 'progressOpts() membaca aturan aktif');
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
