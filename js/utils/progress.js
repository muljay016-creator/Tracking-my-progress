// Perhitungan progres goal — fungsi murni (tanpa Firebase/DOM) agar mudah diuji.
//
// Aturan (disetujui di Phase 0):
//  • Mode "tasks": unit = tugas langsung yang terhubung (selesai=1, lainnya=0; yang DIBATALKAN tidak dihitung)
//                  + setiap target turunan (nilai = progres turunan; turunan tanpa aktivitas & yang diarsipkan diabaikan).
//                  Progres = rata-rata semua unit. Tanpa unit → null ("Belum memiliki aktivitas"), BUKAN 0% / 100%.
//  • Mode "manual": progres = capaian / target (dibatasi 0–100%); tugas & turunan tidak ikut dihitung.
//  • Progres 100% TIDAK otomatis menandai target tercapai (status diubah manual oleh pengguna).
const clamp = n => Math.max(0, Math.min(100, n));

export function computeGoalProgress(goals, tasks, { inProgressWeight = 0 } = {}) {
  const w = Math.max(0, Math.min(100, inProgressWeight)) / 100;
  const byId = new Map(goals.map(g => [g.id, g]));
  const kids = new Map();
  for (const g of goals) {
    if (g.parentGoalId && byId.has(g.parentGoalId)) {
      if (!kids.has(g.parentGoalId)) kids.set(g.parentGoalId, []);
      kids.get(g.parentGoalId).push(g);
    }
  }
  const tasksBy = new Map();
  for (const t of tasks) {
    if (!t.goalId || t.status === 'cancelled') continue;
    if (!tasksBy.has(t.goalId)) tasksBy.set(t.goalId, []);
    tasksBy.get(t.goalId).push(t);
  }

  const memo = new Map(), visiting = new Set();
  function calc(g) {
    if (memo.has(g.id)) return memo.get(g.id);
    if (visiting.has(g.id)) return { pct: null, kind: 'tasks', doneTasks: 0, totalTasks: 0, children: 0 };   // pengaman siklus
    visiting.add(g.id);
    let res;
    if (g.mode === 'manual') {
      const ok = Number(g.target) > 0 && Number.isFinite(Number(g.current));
      res = { pct: ok ? clamp((Number(g.current) / Number(g.target)) * 100) : null, kind: 'manual', current: g.current, target: g.target };
    } else {
      const own = tasksBy.get(g.id) || [];
      const done = own.filter(t => t.status === 'completed').length;
      const childRes = (kids.get(g.id) || []).filter(c => c.status !== 'archived').map(calc).filter(r => r.pct != null);
      const units = own.length + childRes.length;
      const taskValue = own.reduce((a, t) => a + (t.status === 'completed' ? 1 : t.status === 'in_progress' ? w : 0), 0);   // bobot 'Berjalan' dari aturan (bawaan 0)
      const sum = taskValue + childRes.reduce((a, r) => a + r.pct / 100, 0);
      res = { pct: units ? (sum / units) * 100 : null, kind: 'tasks', doneTasks: done, totalTasks: own.length, children: childRes.length };
    }
    visiting.delete(g.id);
    memo.set(g.id, res);
    return res;
  }
  const out = new Map();
  for (const g of goals) out.set(g.id, calc(g));
  return out;
}

// Progres proyek: selesai ÷ (semua tugas proyek kecuali yang dibatalkan). Tanpa tugas → pct null (bukan 0%/100%).
export function computeProjectProgress(projects, tasks, { inProgressWeight = 0 } = {}) {
  const w = Math.max(0, Math.min(100, inProgressWeight)) / 100;
  const by = new Map();
  for (const t of tasks) {
    if (!t.projectId || t.status === 'cancelled') continue;
    const r = by.get(t.projectId) || { total: 0, done: 0, value: 0 };
    r.total++; if (t.status === 'completed') { r.done++; r.value++; } else if (t.status === 'in_progress') r.value += w;
    by.set(t.projectId, r);
  }
  const out = new Map();
  for (const p of projects) { const r = by.get(p.id) || { total: 0, done: 0, value: 0 }; out.set(p.id, { total: r.total, done: r.done, pct: r.total ? (r.value / r.total) * 100 : null }); }
  return out;
}
