// Potongan tampilan bersama untuk goal.
import { badge } from '../components/ui.js';
import { esc } from '../utils/helpers.js';
import { PERIOD_RANK } from '../utils/validation.js';

export const PERIOD_LABEL = { yearly: 'Tahunan', monthly: 'Bulanan', weekly: 'Mingguan', daily: 'Harian' };
export const MODE_LABEL = { tasks: 'Berdasarkan tugas', manual: 'Target angka (manual)' };
export const GOAL_STATUS_LABEL = { active: 'Aktif', completed: 'Tercapai', archived: 'Diarsipkan' };
export const lowerPeriod = p => ({ yearly: 'monthly', monthly: 'weekly', weekly: 'daily' }[p] || null);
export const sortByRank = (a, b) => PERIOD_RANK[b.periodType] - PERIOD_RANK[a.periodType] || a.startKey.localeCompare(b.startKey);

const fmt = n => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n);
export const pctText = p => (p?.pct == null ? '—' : `${Math.round(p.pct)}%`);

export function progressText(g, p) {
  if (g.mode === 'manual') return `${fmt(g.current ?? 0)} dari ${fmt(g.target ?? 0)}${g.unit ? ' ' + g.unit : ''}`;
  if (!p || p.pct == null) return 'Belum memiliki aktivitas';
  const parts = [];
  if (p.totalTasks) parts.push(`${p.doneTasks} dari ${p.totalTasks} tugas`);
  if (p.children) parts.push(`${p.children} target turunan`);
  return parts.join(' · ');
}

export const goalStatusBadge = g => (g.status === 'completed' ? badge('Tercapai', 'success') : g.status === 'archived' ? badge('Diarsipkan', 'neutral') : '');
export const goalOptionLabel = g => `[${PERIOD_LABEL[g.periodType]}] ${esc(g.title)}`;
