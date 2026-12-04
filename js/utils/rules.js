// Penyimpanan aturan di memori + validasi. Murni (tanpa Firebase/DOM) agar dapat diuji.
// Nilai tidak valid dari penyimpanan DIABAIKAN (kembali ke bawaan) — aplikasi tidak pernah rusak karena data aturan yang salah.
import { RULES } from '../config/rules-schema.js';

export const DEFS = new Map(RULES.map(r => [r.key, r]));
export const defaults = () => Object.fromEntries(RULES.filter(r => r.store !== 'prefs').map(r => [r.key, r.default]));

// → { ok: true, value } | { ok: false, error }
export function coerce(def, raw) {
  if (def.type === 'bool') {
    if (typeof raw === 'boolean') return { ok: true, value: raw };
    if (raw === 'true' || raw === 'false') return { ok: true, value: raw === 'true' };
    return { ok: false, error: 'Pilih aktif atau nonaktif.' };
  }
  if (def.type === 'number') {
    const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim().replace(',', '.'));
    if (String(raw ?? '').trim() === '' || !Number.isFinite(n)) return { ok: false, error: 'Isi dengan angka.' };
    if (!Number.isInteger(n)) return { ok: false, error: 'Isi bilangan bulat.' };
    if (n < def.min || n > def.max) return { ok: false, error: `Isi antara ${def.min} dan ${def.max}${def.unit ? ' ' + def.unit : ''}.` };
    return { ok: true, value: n };
  }
  if (def.type === 'select') {
    const hit = def.options.find(([v]) => String(v) === String(raw));
    return hit ? { ok: true, value: def.asNumber ? Number(hit[0]) : String(hit[0]) } : { ok: false, error: 'Pilihan tidak dikenal.' };
  }
  return { ok: false, error: 'Tipe aturan tidak dikenal.' };
}

// Aturan antar-kunci (tidak bisa dicek per kunci)
export function crossCheck(values) {
  if (values.calHourEnd - values.calHourStart < 4) return { key: 'calHourEnd', error: 'Jam akhir harus minimal 4 jam setelah jam awal.' };
  return null;
}

let current = defaults();
const subs = new Set();
export const getRule = key => current[key];
export const progressOpts = () => ({ inProgressWeight: current.inProgressWeight });
export const getAllRules = () => ({ ...current });
export const subscribeRules = fn => { subs.add(fn); return () => subs.delete(fn); };

export function loadRules(stored) {
  const base = defaults();
  for (const [k, v] of Object.entries(stored || {})) {
    const d = DEFS.get(k);
    if (!d || d.store === 'prefs') continue;
    const r = coerce(d, v);
    if (r.ok) base[k] = r.value;
  }
  if (crossCheck(base)) { base.calHourStart = defaults().calHourStart; base.calHourEnd = defaults().calHourEnd; }
  current = base;
  subs.forEach(fn => fn());
}
