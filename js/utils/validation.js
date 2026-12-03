import { t } from '../i18n/id.js';

export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// Aturan password (D16): minimal 8 karakter + angka atau simbol
export function passwordError(v) {
  if (v.length < 8) return t('err.pwMin');
  if (!/[0-9]|[^A-Za-z0-9]/.test(v)) return t('err.pwStrength');
  return '';
}

export function validateLogin({ email, password }) {
  const e = {};
  if (!email.trim()) e.email = t('err.required'); else if (!isEmail(email.trim())) e.email = t('err.email');
  if (!password) e.password = t('err.required');
  return e;
}

export function validateRegister({ name, email, password, confirm, terms }) {
  const e = {};
  if (!name.trim()) e.name = t('err.required'); else if (name.trim().length > 80) e.name = t('err.nameLong');
  if (!email.trim()) e.email = t('err.required'); else if (!isEmail(email.trim())) e.email = t('err.email');
  const pe = password ? passwordError(password) : t('err.required');
  if (pe) e.password = pe;
  if (!confirm) e.confirm = t('err.required'); else if (confirm !== password) e.confirm = t('err.pwMatch');
  if (!terms) e.terms = t('err.terms');
  return e;
}

export function validateName(name) {
  if (!name.trim()) return t('err.required');
  if (name.trim().length > 80) return t('err.nameLong');
  return '';
}

/* ---------- Phase 3: tugas & kategori ---------- */
import { isDateKey } from './date.js';

export const PRIORITIES = ['low', 'medium', 'high'];
export const STATUSES = ['todo', 'in_progress', 'completed', 'cancelled'];
const minutesOk = v => v === '' || v == null || (/^\d+$/.test(String(v)) && Number(v) <= 100000);

export function validateTaskInput(v) {
  const e = {};
  const title = (v.title || '').trim();
  if (!title) e.title = t('err.required'); else if (title.length > 200) e.title = t('err.titleLong');
  if ((v.description || '').length > 5000) e.description = t('err.textLong');
  if ((v.notes || '').length > 5000) e.notes = t('err.textLong');
  if (v.dueDate && !isDateKey(v.dueDate)) e.dueDate = t('err.dateInvalid');
  if (v.dueTime && !v.dueDate) e.dueDate = t('err.timeNeedsDate');
  if (v.dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.dueTime)) e.dueTime = t('err.timeInvalid');
  if (v.endTime) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.endTime)) e.endTime = t('err.timeInvalid');
    else if (!v.dueTime) e.endTime = t('err.endNeedsStart');
    else if (v.endTime <= v.dueTime) e.endTime = t('err.endBeforeStart');
  }
  if (!minutesOk(v.estimatedMinutes)) e.estimatedMinutes = t('err.minutes');
  if (!minutesOk(v.actualMinutes)) e.actualMinutes = t('err.minutes');
  if (v.priority && !PRIORITIES.includes(v.priority)) e.priority = t('err.required');
  if (v.status && !STATUSES.includes(v.status)) e.status = t('err.required');
  return e;
}

// existing: kategori yang sudah ada; selfId: id kategori yang sedang diedit (dikecualikan dari cek duplikat)
export function validateCategory({ name, color }, existing = [], selfId = null) {
  const e = {};
  const n = (name || '').trim();
  if (!n) e.name = t('err.required');
  else if (n.length > 40) e.name = t('err.catLong');
  else if (existing.some(c => c.id !== selfId && c.name.trim().toLowerCase() === n.toLowerCase())) e.name = t('err.nameTaken');
  if (!/^#[0-9A-Fa-f]{6}$/.test(color || '')) e.color = t('err.required');
  return e;
}

/* ---------- Phase 4: goal ---------- */
export const PERIOD_RANK = { daily: 1, weekly: 2, monthly: 3, yearly: 4 };
export const GOAL_STATUSES = ['active', 'completed', 'archived'];
export const GOAL_MODES = ['tasks', 'manual'];
const numOf = v => (String(v ?? '').trim() === '' ? NaN : Number(String(v).replace(',', '.')));

// goals: daftar goal yang ada; selfId: goal yang sedang diubah; taskCount: jumlah tugas yang terhubung ke goal ini
export function validateGoalInput(v, goals = [], selfId = null, { taskCount = 0 } = {}) {
  const e = {};
  const title = (v.title || '').trim();
  if (!title) e.title = t('err.required'); else if (title.length > 200) e.title = t('err.titleLong');
  if ((v.description || '').length > 5000) e.description = t('err.textLong');
  if (!PERIOD_RANK[v.periodType]) e.periodType = t('err.required');
  if (!isDateKey(v.startKey || '')) e.startKey = t('err.dateInvalid');
  if (!isDateKey(v.endKey || '')) e.endKey = t('err.dateInvalid');
  if (!e.startKey && !e.endKey && v.endKey < v.startKey) e.endKey = t('err.rangeInvalid');

  if (v.parentGoalId) {
    const p = goals.find(g => g.id === v.parentGoalId);
    if (!p || p.id === selfId) e.parentGoalId = t('err.parentMissing');
    else if (PERIOD_RANK[v.periodType] && PERIOD_RANK[p.periodType] <= PERIOD_RANK[v.periodType]) e.parentGoalId = t('err.parentRank');
  }
  // Induk harus selalu berperiode lebih besar → siklus mustahil. Saat periode diubah, turunan tidak boleh ikut menjadi setara/lebih besar.
  if (selfId && PERIOD_RANK[v.periodType] && goals.some(g => g.parentGoalId === selfId && PERIOD_RANK[g.periodType] >= PERIOD_RANK[v.periodType])) e.periodType = t('err.childRank');

  if (!GOAL_MODES.includes(v.mode)) e.mode = t('err.required');
  else if (v.mode === 'manual') {
    const tg = numOf(v.target), cur = numOf(v.current);
    if (!(tg > 0 && tg <= 1e9)) e.target = t('err.target');
    if (!(cur >= 0 && cur <= 1e9)) e.current = t('err.current');
    if ((v.unit || '').trim().length > 20) e.unit = t('err.unitLong');
    if (taskCount > 0) e.mode = t('err.manualHasTasks');
  }
  if (v.status && !GOAL_STATUSES.includes(v.status)) e.status = t('err.required');
  if (v.pinned && v.periodType !== 'yearly') e.pinned = t('err.pinYearly');
  return e;
}

/* ---------- Phase 6: kebiasaan & proyek ---------- */
export const FREQUENCIES = ['daily', 'weekdays', 'weekly'];
export const PROJECT_STATUSES = ['planning', 'in_progress', 'completed', 'on_hold'];

export function validateHabitInput(v) {
  const e = {};
  const title = (v.title || '').trim();
  if (!title) e.title = t('err.required'); else if (title.length > 120) e.title = t('err.nameLong');
  if ((v.description || '').length > 1000) e.description = t('err.textLong');
  if (!FREQUENCIES.includes(v.frequency)) e.frequency = t('err.required');
  if (v.frequency === 'weekdays' && !(Array.isArray(v.days) && v.days.length >= 1 && v.days.every(d => Number.isInteger(d) && d >= 0 && d <= 6))) e.days = t('err.days');
  if (v.frequency === 'weekly') { const n = Number(v.targetCount); if (!(Number.isInteger(n) && n >= 1 && n <= 7)) e.targetCount = t('err.freqTimes'); }
  return e;
}

export function validateProjectInput(v) {
  const e = {};
  const title = (v.title || '').trim();
  if (!title) e.title = t('err.required'); else if (title.length > 200) e.title = t('err.titleLong');
  if ((v.description || '').length > 5000) e.description = t('err.textLong');
  if (!PROJECT_STATUSES.includes(v.status)) e.status = t('err.statusInvalid');
  if (v.startKey && !isDateKey(v.startKey)) e.startKey = t('err.dateInvalid');
  if (v.deadlineKey && !isDateKey(v.deadlineKey)) e.deadlineKey = t('err.dateInvalid');
  if (!e.startKey && !e.deadlineKey && v.startKey && v.deadlineKey && v.deadlineKey < v.startKey) e.deadlineKey = t('err.deadlineRange');
  return e;
}
