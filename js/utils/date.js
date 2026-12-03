// Semua tanggal dihitung pada zona waktu pengguna (default Asia/Jakarta).
import { appStore } from '../store.js';
import { t } from '../i18n/id.js';

export const DEFAULT_TZ = 'Asia/Jakarta';
export const getTimeZone = () => appStore.get().prefs?.timezone || DEFAULT_TZ;

// 'YYYY-MM-DD' pada zona waktu pengguna (dipakai untuk habitLogs & kalender).
export const dateKey = (d = new Date(), tz = getTimeZone()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export const longDate = (d = new Date(), tz = getTimeZone()) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(d);

export function greeting(d = new Date(), tz = getTimeZone()) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }).format(d));
  return t(h < 11 ? 'greet.morning' : h < 15 ? 'greet.noon' : h < 18 ? 'greet.afternoon' : 'greet.evening');
}

/* ---------- Phase 3: tanggal tenggat (semua pada zona waktu pengguna) ---------- */
export const isDateKey = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function tzOffsetMs(date, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(date).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(date.getTime() / 1000) * 1000;
}

// 'YYYY-MM-DD' + 'HH:mm[:ss]' pada zona waktu tz → Date (instan UTC yang benar)
export function zonedTimeToDate(key, time = '00:00', tz = getTimeZone()) {
  const [y, m, d] = key.split('-').map(Number);
  const [hh, mm, ss = 0] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm, ss);
  const ts = guess - tzOffsetMs(new Date(guess - tzOffsetMs(new Date(guess), tz)), tz);
  return new Date(ts);
}

export const timeLabel = (d, tz = getTimeZone()) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }).format(d);

export function dateLabel(key) {
  const today = dateKey();
  if (key === today) return 'Hari ini';
  if (key === addDays(today, 1)) return 'Besok';
  if (key === addDays(today, -1)) return 'Kemarin';
  const [y, m, d] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', ...(String(y) === today.slice(0, 4) ? {} : { year: 'numeric' }), timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
}

export const formatDue = task => !task.dueDateKey ? '' : dateLabel(task.dueDateKey) + (task.hasDueTime && task.dueAt ? `, ${timeLabel(task.dueAt)}` : '');
// Terlambat = turunan (tidak disimpan): tugas terbuka dengan tenggat yang sudah lewat
export const isOverdue = (task, now = new Date()) => !!task.dueAt && ['todo', 'in_progress'].includes(task.status) && task.dueAt < now;

/* ---------- Phase 4: rentang periode goal ---------- */
const dow = key => new Date(key + 'T00:00:00Z').getUTCDay();
const fmtUTC = (key, opts) => new Intl.DateTimeFormat('id-ID', { ...opts, timeZone: 'UTC' }).format(new Date(key + 'T00:00:00Z'));

// Rentang bawaan [mulai, selesai] untuk suatu periode yang mencakup tanggal `key`
export function defaultRange(period, key = dateKey(), weekStartsOn = 1) {
  const [y, m] = key.split('-').map(Number);
  if (period === 'yearly') return [`${y}-01-01`, `${y}-12-31`];
  if (period === 'monthly') {
    const mm = String(m).padStart(2, '0');
    return [`${y}-${mm}-01`, `${y}-${mm}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`];
  }
  if (period === 'weekly') { const s = addDays(key, -((dow(key) - weekStartsOn + 7) % 7)); return [s, addDays(s, 6)]; }
  return [key, key];
}

export function isoWeek(key) {
  const d = new Date(key + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + 3);
  const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - first) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
}

export function rangeLabel(g) {
  if (g.periodType === 'yearly') return g.startKey.slice(0, 4);
  if (g.periodType === 'monthly') return fmtUTC(g.startKey, { month: 'long', year: 'numeric' });
  if (g.periodType === 'daily') return dateLabel(g.startKey);
  return `${fmtUTC(g.startKey, { day: 'numeric', month: 'short' })} – ${fmtUTC(g.endKey, { day: 'numeric', month: 'short' })}`;
}

export function periodChip(g) {
  if (g.periodType === 'yearly') return g.startKey.slice(0, 4);
  if (g.periodType === 'monthly') return fmtUTC(g.startKey, { month: 'short' }).replace('.', '').toUpperCase();
  if (g.periodType === 'weekly') return 'M' + String(isoWeek(g.startKey)).padStart(2, '0');
  return g.startKey.slice(8, 10);
}

/* ---------- Phase 6: kisi bulan & navigasi ---------- */
const pad2 = n => String(n).padStart(2, '0');
export function daysInMonth(key) { const [y, m] = key.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export function addMonths(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${pad2(t.getUTCMonth() + 1)}-${pad2(Math.min(d, last))}`;
}
// Semua tanggal yang ditampilkan pada kisi bulan (baris penuh, mulai dari hari pertama pekan)
export function monthGrid(key, weekStartsOn = 1) {
  const first = key.slice(0, 8) + '01';
  const lead = (dow(first) - weekStartsOn + 7) % 7;
  const rows = Math.ceil((lead + daysInMonth(key)) / 7);
  const start = addDays(first, -lead);
  return Array.from({ length: rows * 7 }, (_, i) => addDays(start, i));
}
export const monthTitle = key => fmtUTC(key, { month: 'long', year: 'numeric' });
export const weekdayShort = key => fmtUTC(key, { weekday: 'short' });
export const dayNumber = key => Number(key.slice(8));
export const minutesOfDay = (d, tz = getTimeZone()) => { const [h, m] = timeLabel(d, tz).split(':').map(Number); return h * 60 + m; };
