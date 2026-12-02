// Goal: users/{uid}/goals. Hierarki: yearly → monthly → weekly → daily (induk selalu periode lebih besar).
import {
  db, doc, userCol, userSubDoc, onSnapshot, updateDoc, deleteDoc, query, where, getDocs, writeBatch, serverTimestamp, Timestamp
} from '../firebase/firestore.js';
import { getTimeZone, zonedTimeToDate } from '../utils/date.js';
import { validateGoalInput, GOAL_STATUSES } from '../utils/validation.js';
import { getTasksOfGoal } from './task-service.js';
import { t } from '../i18n/id.js';

const G = { uid: null, list: [], loaded: false, error: null, unsub: null, subs: new Set() };
const emit = () => G.subs.forEach(fn => fn());
const num = v => Number(String(v).replace(',', '.'));

export const subscribeGoals = fn => { G.subs.add(fn); return () => G.subs.delete(fn); };
export const getGoals = () => G.list;
export const goalById = id => (id ? G.list.find(g => g.id === id) || null : null);
export const getGoalMeta = () => ({ loaded: G.loaded, error: G.error });

function fromDoc(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  return {
    id: d.id, title: x.title || '', description: x.description || '', periodType: x.periodType || 'monthly',
    parentGoalId: x.parentGoalId ?? null, startKey: x.startKey || '', endKey: x.endKey || '', status: x.status || 'active',
    mode: x.mode || 'tasks', target: x.target ?? null, current: x.current ?? null, unit: x.unit || '', pinned: !!x.pinned,
    createdAt: x.createdAt?.toDate ? x.createdAt.toDate() : null
  };
}

export function startGoalSync(uid) {
  if (G.uid === uid && G.unsub) return;
  stopGoalSync(true);
  G.uid = uid;
  G.unsub = onSnapshot(userCol(uid, 'goals'), snap => {
    G.list = snap.docs.map(fromDoc); G.loaded = true; G.error = null; emit();
  }, err => { console.error('Goal sync:', err); G.error = err; G.loaded = true; emit(); });
}

export function stopGoalSync(silent = false) {
  G.unsub?.();
  Object.assign(G, { uid: null, list: [], loaded: false, error: null, unsub: null });
  if (!silent) emit();
}

function need() { if (!G.uid) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return G.uid; }
function check(input, selfId) {
  const errs = validateGoalInput(input, G.list, selfId, { taskCount: selfId ? getTasksOfGoal(selfId).length : 0 });
  if (Object.keys(errs).length) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: errs });
}

function fields(input) {
  const tz = getTimeZone(), manual = input.mode === 'manual';
  return {
    title: input.title.trim(), description: (input.description || '').trim(), periodType: input.periodType,
    parentGoalId: input.parentGoalId || null, startKey: input.startKey, endKey: input.endKey,
    startDate: Timestamp.fromDate(zonedTimeToDate(input.startKey, '00:00:00', tz)),
    endDate: Timestamp.fromDate(zonedTimeToDate(input.endKey, '23:59:59', tz)),
    mode: input.mode, target: manual ? num(input.target) : null, current: manual ? num(input.current) : null,
    unit: manual ? (input.unit || '').trim() : '', pinned: !!input.pinned && input.periodType === 'yearly'
  };
}

// Hanya satu North Star: saat sebuah goal ditandai, yang lain dilepas dalam batch yang sama (konsisten).
const unpinOthers = (batch, uid, exceptId) =>
  G.list.filter(g => g.pinned && g.id !== exceptId).forEach(g => batch.update(userSubDoc(uid, 'goals', g.id), { pinned: false, updatedAt: serverTimestamp() }));

export async function createGoal(input) {
  const uid = need(); check(input);
  const f = fields(input);
  const ref = doc(userCol(uid, 'goals'));
  const batch = writeBatch(db);
  batch.set(ref, { ...f, status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  if (f.pinned) unpinOthers(batch, uid, ref.id);
  await batch.commit();
  return ref.id;
}

export async function updateGoal(goal, input) {
  const uid = need(); check(input, goal.id);
  const f = fields(input), status = input.status || goal.status;
  const batch = writeBatch(db);
  batch.update(userSubDoc(uid, 'goals', goal.id), { ...f, status, updatedAt: serverTimestamp() });
  if (f.pinned) unpinOthers(batch, uid, goal.id);
  await batch.commit();
}

export function setGoalStatus(goal, status) {
  const uid = need();
  if (!GOAL_STATUSES.includes(status)) throw new Error('status tidak valid');
  return updateDoc(userSubDoc(uid, 'goals', goal.id), { status, updatedAt: serverTimestamp() });
}

export function setManualCurrent(goal, current) {
  const uid = need(), n = num(current);
  if (!(n >= 0 && n <= 1e9)) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: { current: t('err.current') } });
  return updateDoc(userSubDoc(uid, 'goals', goal.id), { current: n, updatedAt: serverTimestamp() });
}

export const countLinks = id => ({ children: G.list.filter(g => g.parentGoalId === id).length, tasks: getTasksOfGoal(id).length });

// Kebijakan hapus: turunan menjadi target tanpa induk, tugas dilepas (goalId → null). Tidak ada yang ikut terhapus.
export async function deleteGoal(goal) {
  const uid = need();
  const taskSnap = await getDocs(query(userCol(uid, 'tasks'), where('goalId', '==', goal.id)));
  const ops = [
    ...G.list.filter(g => g.parentGoalId === goal.id).map(g => [userSubDoc(uid, 'goals', g.id), { parentGoalId: null }]),
    ...taskSnap.docs.map(d => [d.ref, { goalId: null }])
  ];
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    ops.slice(i, i + 400).forEach(([ref, patch]) => batch.update(ref, { ...patch, updatedAt: serverTimestamp() }));
    await batch.commit();
  }
  await deleteDoc(userSubDoc(uid, 'goals', goal.id));
}
