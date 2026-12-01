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
