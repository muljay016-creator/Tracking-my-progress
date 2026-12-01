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
