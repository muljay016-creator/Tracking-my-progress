// Statistik kebiasaan — fungsi murni (tanpa Firebase/DOM/zona waktu global) agar mudah diuji.
// Streak dihitung berdasarkan JADWAL habit (bukan sekadar hari kalender berturut-turut) dan tidak pernah
// menghitung tanggal yang belum tiba. `done` = Set 'YYYY-MM-DD' hari yang sudah dicentang.
const add = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const dow = key => new Date(key + 'T00:00:00Z').getUTCDay();          // 0 = Minggu
const sum = a => a.reduce((x, y) => x + y, 0);
const between = (a, b) => { const out = []; for (let k = a; k <= b; k = add(k, 1)) out.push(k); return out; };

export const weekStartOf = (key, wso = 1) => add(key, -((dow(key) - wso + 7) % 7));
export const monthStartOf = key => key.slice(0, 8) + '01';

// Habit "weekly" (N kali seminggu) tidak punya hari tetap → tidak pernah "terjadwal" pada hari tertentu.
export function isScheduled(h, key) {
  if (h.frequency === 'daily') return true;
  if (h.frequency === 'weekdays') return (h.days || []).includes(dow(key));
  return false;
}

export function habitStats(h, done, today, { weekStartsOn = 1, windowStartKey = '0000-01-01' } = {}) {
  const start = h.startKey > windowStartKey ? h.startKey : windowStartKey;
  const truncated = windowStartKey > h.startKey;           // riwayat dipotong jendela data → streak bisa lebih panjang dari yang terlihat
  const out = { unit: h.frequency === 'weekly' ? 'minggu' : 'hari', streak: 0, best: 0, streakTruncated: false,
    todayScheduled: false, todayDone: done.has(today), weekProgress: null, month: { done: 0, total: 0 } };
  if (start > today) return out;
  const mStart = monthStartOf(today) > start ? monthStartOf(today) : start;

  if (h.frequency !== 'weekly') {
    const occ = between(start, today).filter(k => isScheduled(h, k));
    out.todayScheduled = isScheduled(h, today);
    let run = 0;
    for (const k of occ) { if (done.has(k)) { run++; out.best = Math.max(out.best, run); } else run = 0; }
    let i = occ.length - 1;
    if (i >= 0 && occ[i] === today && !done.has(today)) i--;   // hari ini belum selesai ≠ streak putus (hari belum berakhir)
    let c = 0;
    while (i >= 0 && done.has(occ[i])) { c++; i--; }
    out.streak = c; out.streakTruncated = truncated && i < 0 && c > 0;
    const m = occ.filter(k => k >= mStart);
    out.month = { done: m.filter(k => done.has(k)).length, total: m.length };
    return out;
  }

  const N = h.targetCount || 1;
  const weeks = [];
  for (let w = weekStartOf(start, weekStartsOn); w <= weekStartOf(today, weekStartsOn); w = add(w, 7)) weeks.push(w);
  const counts = weeks.map(w => between(w, add(w, 6)).filter(k => done.has(k) && k >= start && k <= today).length);
  let run = 0;
  counts.forEach(c => { if (c >= N) { run++; out.best = Math.max(out.best, run); } else run = 0; });
  let i = weeks.length - 1;
  if (counts[i] < N) i--;                                      // minggu berjalan belum memenuhi target ≠ streak putus
  let c = 0;
  while (i >= 0 && counts[i] >= N) { c++; i--; }
  out.streak = c; out.streakTruncated = truncated && i < 0 && c > 0;
  out.weekProgress = { done: counts[counts.length - 1], target: N };
  out.todayScheduled = true;
  const mw = weeks.filter(w => add(w, 6) >= mStart);
  out.month = { done: sum(mw.map(w => Math.min(counts[weeks.indexOf(w)], N))), total: mw.length * N };
  return out;
}

// Status tiap hari dalam satu bulan untuk kalender konsistensi
export function dayCells(h, done, monthKey, today) {
  const [y, m] = monthKey.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => {
    const key = `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
    let state;
    if (key > today) state = 'future';
    else if (key < h.startKey) state = 'before';
    else if (done.has(key)) state = 'done';
    else if (isScheduled(h, key)) state = key === today ? 'pending' : 'missed';
    else state = 'rest';
    return { key, day: i + 1, state };
  });
}

// Ringkasan per hari untuk habit harian/hari tertentu (habit "N× seminggu" tidak punya hari tetap, jadi dikecualikan)
export function weekOverview(habits, doneMap, keys, today) {
  return keys.map(key => {
    if (key > today) return { key, future: true, done: 0, total: 0 };
    const sch = habits.filter(h => h.isActive && h.frequency !== 'weekly' && key >= h.startKey && isScheduled(h, key));
    return { key, future: false, total: sch.length, done: sch.filter(h => doneMap.get(h.id)?.has(key)).length };
  });
}

// Jadwal terpenuhi pada rentang [startKey, endKey] (dipakai Laporan). Tidak menghitung tanggal sebelum habit dibuat,
// sebelum jendela data (windowStartKey), maupun yang belum tiba. Habit "N×/minggu": target pekan yang hanya sebagian
// berada dalam rentang diproporsikan (dibulatkan ke atas, minimal 1) agar rentang pendek tidak dihukum.
export function habitRangeStats(h, done, startKey, endKey, today, weekStartsOn = 1, windowStartKey = '0000-01-01') {
  const s = [startKey, h.startKey, windowStartKey].reduce((a, b) => (a > b ? a : b));
  const e = endKey < today ? endKey : today;
  if (s > e) return { done: 0, total: 0 };
  if (h.frequency !== 'weekly') {
    const occ = between(s, e).filter(k => isScheduled(h, k));
    return { done: occ.filter(k => done.has(k)).length, total: occ.length };
  }
  const N = h.targetCount || 1;
  let d = 0, total = 0;
  for (let w = weekStartOf(s, weekStartsOn); w <= e; w = add(w, 7)) {
    const a = w > s ? w : s, z = add(w, 6) < e ? add(w, 6) : e;
    const days = between(a, z).length, expected = days >= 7 ? N : Math.min(N, Math.max(1, Math.ceil((N * days) / 7)));
    d += Math.min(between(a, z).filter(k => done.has(k)).length, expected);
    total += expected;
  }
  return { done: d, total };
}
