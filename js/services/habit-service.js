// Kebiasaan: users/{uid}/habits dan habitLogs. ID log deterministik `${habitId}_${dateKey}` → tidak mungkin ada log ganda.
import { db, userCol, userSubDoc, onSnapshot, addDoc, updateDoc, setDoc, deleteDoc, query, where, getDocs, writeBatch, serverTimestamp } from '../firebase/firestore.js';
import { dateKey, addDays } from '../utils/date.js';
import { validateHabitInput } from '../utils/validation.js';
import { getRule } from '../utils/rules.js';
import { t } from '../i18n/id.js';

const H = { uid: null, habits: [], logs: new Map(), loaded: false, logsLoaded: false, error: null, unsubH: null, unsubL: null, windowStartKey: null, subs: new Set() };
const emit = () => H.subs.forEach(fn => fn());

export const subscribeHabits = fn => { H.subs.add(fn); return () => H.subs.delete(fn); };
export const getHabits = () => H.habits;
export const habitById = id => H.habits.find(h => h.id === id) || null;
export const getDoneSet = id => H.logs.get(id) || new Set();
export const getDoneMap = () => H.logs;
export const getHabitMeta = () => ({ loaded: H.loaded && H.logsLoaded, error: H.error, windowStartKey: H.windowStartKey });

const toD = v => (v?.toDate ? v.toDate() : null);
function fromDoc(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  return { id: d.id, title: x.title || '', description: x.description || '', categoryId: x.categoryId ?? null, frequency: x.frequency || 'daily',
    days: Array.isArray(x.days) ? x.days : [], targetCount: x.targetCount ?? null, isActive: x.isActive !== false, startKey: x.startKey || '', createdAt: toD(x.createdAt) };
}

export function startHabitSync(uid) {
  if (H.uid === uid && H.unsubH) return;
  stopHabitSync(true);
  H.uid = uid;
  H.windowStartKey = addDays(dateKey(), -(getRule('habitHistoryDays') - 1));   // jendela log (aturan); streak lebih panjang ditandai "N+"
  H.unsubH = onSnapshot(userCol(uid, 'habits'), snap => { H.habits = snap.docs.map(fromDoc); H.loaded = true; H.error = null; emit(); },
    err => { console.error('Habit sync:', err); H.error = err; H.loaded = true; emit(); });
  H.unsubL = onSnapshot(query(userCol(uid, 'habitLogs'), where('dateKey', '>=', H.windowStartKey)), snap => {
    const m = new Map();
    snap.docs.forEach(d => { const x = d.data(); if (x.completed !== false && x.habitId && x.dateKey) (m.get(x.habitId) || m.set(x.habitId, new Set()).get(x.habitId)).add(x.dateKey); });
    H.logs = m; H.logsLoaded = true; emit();
  }, err => { console.error('Habit log sync:', err); H.error = err; H.logsLoaded = true; emit(); });
}
export function stopHabitSync(silent = false) {
  H.unsubH?.(); H.unsubL?.();
  Object.assign(H, { uid: null, habits: [], logs: new Map(), loaded: false, logsLoaded: false, error: null, unsubH: null, unsubL: null, windowStartKey: null });
  if (!silent) emit();
}

function need() { if (!H.uid) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return H.uid; }
function check(v) {
  const errs = validateHabitInput(v);
  if (Object.keys(errs).length) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: errs });
}
const fields = (v, categoryExists) => {
  if (v.categoryId && !categoryExists(v.categoryId)) throw Object.assign(new Error(t('err.categoryMissing')), { code: 'app/validation', errors: { categoryId: t('err.categoryMissing') } });
  return { title: v.title.trim(), description: (v.description || '').trim(), categoryId: v.categoryId || null, frequency: v.frequency,
    days: v.frequency === 'weekdays' ? [...new Set(v.days)].sort() : [], targetCount: v.frequency === 'weekly' ? Number(v.targetCount) : null };
};

export async function createHabit(v, { categoryExists = () => true } = {}) {
  const uid = need(); check(v);
  const ref = await addDoc(userCol(uid, 'habits'), { ...fields(v, categoryExists), isActive: true, startKey: dateKey(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}
export async function updateHabit(h, v, { categoryExists = () => true } = {}) {
  const uid = need(); check(v);
  await updateDoc(userSubDoc(uid, 'habits', h.id), { ...fields(v, categoryExists), isActive: v.isActive !== false, updatedAt: serverTimestamp() });
}
export const setHabitActive = (h, isActive) => updateDoc(userSubDoc(need(), 'habits', h.id), { isActive, updatedAt: serverTimestamp() });

// Centang/batalkan centang pada tanggal tertentu. Tanggal masa depan dan sebelum habit dibuat ditolak.
export async function toggleHabitLog(h, key) {
  const uid = need();
  const bad = msg => Object.assign(new Error(msg), { code: 'app/validation', errors: { date: msg } });
  if (key > dateKey()) throw bad(t('err.habitFuture'));
  if (key < h.startKey) throw bad(t('err.habitBefore'));
  const ref = userSubDoc(uid, 'habitLogs', `${h.id}_${key}`);
  if (getDoneSet(h.id).has(key)) { await deleteDoc(ref); return false; }
  await setDoc(ref, { habitId: h.id, dateKey: key, completed: true, notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return true;
}

// Hapus habit beserta semua lognya (log tidak berguna tanpa habit-nya).
export async function deleteHabit(h) {
  const uid = need();
  const snap = await getDocs(query(userCol(uid, 'habitLogs'), where('habitId', '==', h.id)));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(userSubDoc(uid, 'habits', h.id));
}
