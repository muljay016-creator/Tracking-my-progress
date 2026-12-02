// Statistik dashboard — fungsi murni (tanpa Firebase/DOM/zona waktu global) agar mudah diuji.
// keyOf(date) → 'YYYY-MM-DD' pada zona waktu pengguna, disuntikkan oleh pemanggil.
const addKey = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

export function weekKeys(todayKey, weekStartsOn = 1) {
  const dow = new Date(todayKey + 'T00:00:00Z').getUTCDay();
  const start = addKey(todayKey, -((dow - weekStartsOn + 7) % 7));
  return Array.from({ length: 7 }, (_, i) => addKey(start, i));
}

export function monthKeys(todayKey) {
  const [y, m] = todayKey.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
}

// metric: 'count' (jumlah tugas selesai) | 'minutes' (jumlah actualMinutes). Hanya tugas berstatus selesai yang dihitung.
export function bucketByDay(tasks, keys, metric, keyOf) {
  const idx = new Map(keys.map((k, i) => [k, i]));
  const out = keys.map(() => 0);
  for (const t of tasks) {
    if (t.status !== 'completed' || !t.completedAt) continue;
    const i = idx.get(keyOf(t.completedAt));
    if (i == null) continue;
    out[i] += metric === 'minutes' ? (Number(t.actualMinutes) || 0) : 1;
  }
  return out;
}

export const sum = a => a.reduce((x, y) => x + y, 0);

// Perubahan persen terhadap periode sebelumnya; null jika pembanding 0 (tidak bisa dihitung, jangan dikarang)
export const pctChange = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

// Rencana hari ini = tugas yang selesai hari ini + tugas terbuka yang bertenggat hari ini
export function todayPlan(openTasks, completedTasks, todayKey, keyOf) {
  const done = completedTasks.filter(t => t.status === 'completed' && t.completedAt && keyOf(t.completedAt) === todayKey).length;
  const remaining = openTasks.filter(t => t.dueDateKey === todayKey && (t.status === 'todo' || t.status === 'in_progress')).length;
  const total = done + remaining;
  return { done, remaining, total, pct: total ? Math.round((done / total) * 100) : null };
}

export function niceMax(v, min = 1) {
  if (!(v > 0)) return min;
  const p = 10 ** Math.floor(Math.log10(v)), n = v / p;
  return Math.max(min, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p);
}
