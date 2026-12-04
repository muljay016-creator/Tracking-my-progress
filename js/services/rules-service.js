// Menyimpan aturan aplikasi ke users/{uid}.appRules (atau preferences untuk aturan bertanda store:'prefs').
import { userDocRef, updateDoc, serverTimestamp, deleteField } from '../firebase/firestore.js';
import { appStore } from '../store.js';
import { DEFS, coerce, crossCheck, defaults, getAllRules, loadRules } from '../utils/rules.js';
import { RULES } from '../config/rules-schema.js';
import { t } from '../i18n/id.js';

const need = () => { const u = appStore.get().user; if (!u) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return u.uid; };
const bad = errors => Object.assign(new Error('validation'), { code: 'app/validation', errors });
const storedOnly = () => { const s = appStore.get().profile?.appRules || {}; return { ...s }; };

function applyLocal(key, value, remove = false) {
  const def = DEFS.get(key);
  if (def.store === 'prefs') {
    appStore.set({ prefs: { ...appStore.get().prefs, [key]: remove ? def.default : value } });
    return;
  }
  const next = storedOnly();
  if (remove) delete next[key]; else next[key] = value;
  appStore.set({ profile: { ...appStore.get().profile, appRules: next } });
  loadRules(next);
}

export async function saveRule(key, raw) {
  const uid = need(), def = DEFS.get(key);
  if (!def) throw bad({ [key]: 'Aturan tidak dikenal.' });
  const r = coerce(def, raw);
  if (!r.ok) throw bad({ [key]: r.error });
  if (def.store !== 'prefs') {
    const cc = crossCheck({ ...getAllRules(), [key]: r.value });
    if (cc) throw bad({ [cc.key]: cc.error });
  }
  await updateDoc(userDocRef(uid), { [def.store === 'prefs' ? `preferences.${key}` : `appRules.${key}`]: r.value, updatedAt: serverTimestamp() });
  applyLocal(key, r.value);
  return r.value;
}

export async function resetRule(key) {
  const uid = need(), def = DEFS.get(key);
  if (def.store === 'prefs') await updateDoc(userDocRef(uid), { [`preferences.${key}`]: def.default, updatedAt: serverTimestamp() });
  else await updateDoc(userDocRef(uid), { [`appRules.${key}`]: deleteField(), updatedAt: serverTimestamp() });
  applyLocal(key, null, true);
}

export async function resetAllRules() {
  const uid = need(), patch = { updatedAt: serverTimestamp() };
  for (const d of RULES) patch[d.store === 'prefs' ? `preferences.${d.key}` : `appRules.${d.key}`] = d.store === 'prefs' ? d.default : deleteField();
  await updateDoc(userDocRef(uid), patch);
  appStore.set({ prefs: { ...appStore.get().prefs, weekStartsOn: DEFS.get('weekStartsOn').default }, profile: { ...appStore.get().profile, appRules: {} } });
  loadRules({});
}

// Impor JSON { kunci: nilai }. Nilai tidak valid dilewati (dilaporkan), yang valid disimpan sekaligus.
export async function importRules(obj) {
  const uid = need();
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw bad({ file: 'Isi file harus berupa objek JSON { "kunci": nilai }.' });
  const good = {}, skipped = [];
  for (const [k, v] of Object.entries(obj)) {
    const d = DEFS.get(k), r = d && coerce(d, v);
    if (r?.ok) good[k] = r.value; else skipped.push(k);
  }
  const merged = { ...defaults(), ...Object.fromEntries(Object.entries(storedOnly())), ...good };
  const cc = crossCheck(merged);
  if (cc) { delete good.calHourStart; delete good.calHourEnd; skipped.push('calHourStart/calHourEnd'); }
  if (!Object.keys(good).length) return { applied: 0, skipped };
  const patch = { updatedAt: serverTimestamp() };
  for (const [k, v] of Object.entries(good)) patch[DEFS.get(k).store === 'prefs' ? `preferences.${k}` : `appRules.${k}`] = v;
  await updateDoc(userDocRef(uid), patch);
  for (const [k, v] of Object.entries(good)) applyLocal(k, v);
  return { applied: Object.keys(good).length, skipped };
}

export function exportRules() {
  const out = {};
  for (const d of RULES) out[d.key] = d.store === 'prefs' ? (appStore.get().prefs?.[d.key] ?? d.default) : getAllRules()[d.key];
  return out;
}
