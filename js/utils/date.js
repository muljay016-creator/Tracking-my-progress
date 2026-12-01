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
