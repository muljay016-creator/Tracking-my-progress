// Tugas: users/{uid}/tasks.
// Strategi data (D10): listener realtime HANYA untuk tugas terbuka (todo/in_progress);
// tugas selesai/dibatalkan dimuat sekali (bertahap) agar kuota baca hemat.
import {
  userCol, userSubDoc, query, where, orderBy, limit, startAfter, getDocs, onSnapshot, addDoc, updateDoc,
  deleteDoc, getCountFromServer, serverTimestamp, deleteField, Timestamp
} from '../firebase/firestore.js';
import { getTimeZone, zonedTimeToDate } from '../utils/date.js';
import { validateTaskInput, STATUSES } from '../utils/validation.js';
import { t } from '../i18n/id.js';

const PAGE = 30;
const OPEN = ['todo', 'in_progress'];
const fresh = () => ({ uid: null, projLinked: new Map(), projLinkedLoaded: false, projLinkedError: null, unsubProj: null, recent: new Map(), recentSince: null, recentSinceDate: null, recentAt: 0, recentLoaded: false, recentError: null, loadingRecent: false, linked: new Map(), linkedLoaded: false, linkedError: null, unsubLinked: null, open: new Map(), completed: new Map(), cancelled: new Map(), loaded: false, error: null,
  unsub: null, closedLoaded: false, loadingClosed: false, closedError: null, completedCount: null, cursor: null, hasMore: false });
const S = { ...fresh(), subs: new Set() };
const emit = () => S.subs.forEach(fn => fn());

const toD = v => (v?.toDate ? v.toDate() : null);
function fromDoc(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  return {
    id: d.id, title: x.title || '', description: x.description || '', categoryId: x.categoryId ?? null,
    goalId: x.goalId ?? null, projectId: x.projectId ?? null, priority: x.priority || 'medium', status: x.status || 'todo',
    dueAt: toD(x.dueAt), dueDateKey: x.dueDateKey ?? null, hasDueTime: !!x.hasDueTime,
    estimatedMinutes: x.estimatedMinutes ?? null, actualMinutes: x.actualMinutes ?? null, notes: x.notes || '',
    scheduledStart: toD(x.scheduledStart), scheduledEnd: toD(x.scheduledEnd), completedAt: toD(x.completedAt), createdAt: toD(x.createdAt), updatedAt: toD(x.updatedAt)
  };
}

/* ---------- sinkronisasi ---------- */
export const subscribeTasks = fn => { S.subs.add(fn); return () => S.subs.delete(fn); };

export function startTaskSync(uid) {
  if (S.uid === uid && S.unsub) return;
  stopTaskSync(true);
  S.uid = uid;
  S.unsub = onSnapshot(query(userCol(uid, 'tasks'), where('status', 'in', OPEN)), snap => {
    S.open = new Map(snap.docs.map(d => [d.id, fromDoc(d)]));
    S.loaded = true; S.error = null; emit();
  }, err => { console.error('Task sync:', err); S.error = err; S.loaded = true; emit(); });
  // Semua tugas yang terhubung ke goal (apa pun statusnya) — sumber perhitungan progres goal (Phase 4).
  // where('goalId','>','') = hanya dokumen dengan goalId berupa string (null/tidak ada tidak ikut), tanpa indeks komposit.
  S.unsubLinked = onSnapshot(query(userCol(uid, 'tasks'), where('goalId', '>', '')), snap => {
    S.linked = new Map(snap.docs.map(d => [d.id, fromDoc(d)]));
    S.linkedLoaded = true; S.linkedError = null; emit();
  }, err => { console.error('Linked task sync:', err); S.linkedError = err; S.linkedLoaded = true; emit(); });
  // Sama untuk tugas yang terhubung ke proyek (Phase 6) — sumber progres proyek.
  S.unsubProj = onSnapshot(query(userCol(uid, 'tasks'), where('projectId', '>', '')), snap => {
    S.projLinked = new Map(snap.docs.map(d => [d.id, fromDoc(d)]));
    S.projLinkedLoaded = true; S.projLinkedError = null; emit();
  }, err => { console.error('Project task sync:', err); S.projLinkedError = err; S.projLinkedLoaded = true; emit(); });
}

export function stopTaskSync(silent = false) {
  S.unsub?.(); S.unsubLinked?.(); S.unsubProj?.(); rangeCache.clear();
  Object.assign(S, fresh());
  if (!silent) emit();
}

export function restartTaskSync() { const uid = S.uid; stopTaskSync(true); if (uid) startTaskSync(uid); emit(); }

export async function loadClosed({ more = false } = {}) {
  if (!S.uid || S.loadingClosed) return;
  const uid = S.uid;
  S.loadingClosed = true; S.closedError = null; emit();
  try {
    const col = userCol(uid, 'tasks');
    const qC = more && S.cursor
      ? query(col, orderBy('completedAt', 'desc'), startAfter(S.cursor), limit(PAGE))
      : query(col, orderBy('completedAt', 'desc'), limit(PAGE));
    const jobs = [getDocs(qC)];
    if (!more) {
      jobs.push(getDocs(query(col, where('status', '==', 'cancelled'), limit(100))));
      jobs.push(getCountFromServer(query(col, where('status', '==', 'completed'))).then(s => s.data().count).catch(() => null));
    }
    const [cs, cn, cnt] = await Promise.all(jobs);
    if (S.uid !== uid) return;
    if (!more) S.completed = new Map();
    cs.docs.forEach(d => S.completed.set(d.id, fromDoc(d)));
    if (cs.docs.length) S.cursor = cs.docs[cs.docs.length - 1];
    S.hasMore = cs.docs.length === PAGE;
    if (!more) { S.cancelled = new Map(cn.docs.map(d => [d.id, fromDoc(d)])); S.completedCount = cnt; }
    S.closedLoaded = true;
  } catch (e) { console.error('Load closed:', e); S.closedError = e; }
  finally { S.loadingClosed = false; emit(); }
}

// Tugas selesai sejak sinceKey (untuk statistik dashboard). Cache 60 detik; perubahan lokal ditangani remember().
export async function loadRecentCompleted(sinceKey) {
  if (!S.uid || S.loadingRecent) return;
  if (S.recentSince === sinceKey && Date.now() - S.recentAt < 60000) return;
  const uid = S.uid;
  S.loadingRecent = true; emit();
  try {
    const since = zonedTimeToDate(sinceKey, '00:00:00', getTimeZone());
    const snap = await getDocs(query(userCol(uid, 'tasks'), where('completedAt', '>=', Timestamp.fromDate(since)), orderBy('completedAt', 'desc'), limit(500)));
    if (S.uid !== uid) return;
    S.recent = new Map(snap.docs.map(d => [d.id, fromDoc(d)]));
    S.recentSince = sinceKey; S.recentSinceDate = since; S.recentAt = Date.now(); S.recentError = null;
  } catch (e) { console.error('Load recent:', e); S.recentError = e; }
  finally { S.recentLoaded = true; S.loadingRecent = false; emit(); }
}

// Tugas selesai pada rentang tanggal (untuk Laporan). Rentang pada satu field (completedAt) → tanpa indeks komposit. Cache 60 detik.
const rangeCache = new Map();
export async function loadCompletedBetween(startKey, endKey) {
  const uid = need(), ck = `${uid}|${startKey}|${endKey}`, hit = rangeCache.get(ck);
  if (hit && Date.now() - hit.at < 60000) return hit.value;
  const tz = getTimeZone();
  const a = Timestamp.fromDate(zonedTimeToDate(startKey, '00:00:00', tz)), b = Timestamp.fromDate(zonedTimeToDate(endKey, '23:59:59', tz));
  const snap = await getDocs(query(userCol(uid, 'tasks'), where('completedAt', '>=', a), where('completedAt', '<=', b), limit(2001)));
  const value = { tasks: snap.docs.slice(0, 2000).map(fromDoc), truncated: snap.docs.length > 2000 };
  rangeCache.set(ck, { at: Date.now(), value });
  return value;
}

/* ---------- selektor ---------- */
const byDue = (a, b) => a.dueAt && b.dueAt ? a.dueAt - b.dueAt : a.dueAt ? -1 : b.dueAt ? 1 : (b.createdAt || 0) - (a.createdAt || 0);
export const getOpenTasks = () => [...S.open.values()].sort(byDue);
export const getCompletedTasks = () => [...S.completed.values()].sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
export const getCancelledTasks = () => [...S.cancelled.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
export const getRecentCompleted = () => [...S.recent.values()];
export const getProjectTasks = () => [...S.projLinked.values()];
export const getTasksOfProject = id => [...S.projLinked.values()].filter(x => x.projectId === id);
export const getLinkedTasks = () => [...S.linked.values()];
export const getTasksOfGoal = id => [...S.linked.values()].filter(x => x.goalId === id);
export const findTask = id => S.open.get(id) || S.completed.get(id) || S.cancelled.get(id) || null;
export const getTaskMeta = () => ({
  recentLoaded: S.recentLoaded, recentError: S.recentError,
  projLinkedLoaded: S.projLinkedLoaded, projLinkedError: S.projLinkedError,
  loaded: S.loaded, error: S.error, linkedLoaded: S.linkedLoaded, linkedError: S.linkedError, closedLoaded: S.closedLoaded, loadingClosed: S.loadingClosed, closedError: S.closedError,
  completedCount: S.completedCount ?? (S.closedLoaded ? S.completed.size : null), hasMoreCompleted: S.hasMore
});

/* ---------- mutasi ---------- */
function need() { if (!S.uid) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return S.uid; }
function assertValid(input) {
  const errs = validateTaskInput(input);
  if (Object.keys(errs).length) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: errs });
}
const num = v => (v === '' || v == null ? null : Number(v));

// Tenggat: tanggal wajib; jika jam kosong → akhir hari (23:59:59) pada zona waktu pengguna (D8)
function dueFields({ dueDate, dueTime, endTime }) {
  if (!dueDate) return { dueAt: null, dueDateKey: null, hasDueTime: false, scheduledStart: null, scheduledEnd: null };
  const tz = getTimeZone(), dueAt = Timestamp.fromDate(zonedTimeToDate(dueDate, dueTime || '23:59:59', tz));
  // Blok waktu kalender: jam mulai (= waktu tenggat) + jam selesai, pada tanggal yang sama
  const block = dueTime && endTime;
  return { dueAt, dueDateKey: dueDate, hasDueTime: !!dueTime,
    scheduledStart: block ? dueAt : null, scheduledEnd: block ? Timestamp.fromDate(zonedTimeToDate(dueDate, endTime, tz)) : null };
}

function remember(task) {
  S.completed.delete(task.id); S.cancelled.delete(task.id); S.recent.delete(task.id);
  if (task.status === 'completed' && task.completedAt && S.recentSinceDate && task.completedAt >= S.recentSinceDate) S.recent.set(task.id, task);
  if (task.status === 'completed') S.completed.set(task.id, task);
  else if (task.status === 'cancelled') S.cancelled.set(task.id, task);
  emit();
}
function adjustCount(prev, next) {
  if (S.completedCount == null) return;
  if (prev !== 'completed' && next === 'completed') S.completedCount++;
  if (prev === 'completed' && next !== 'completed') S.completedCount--;
}

export async function createTask(input, { categoryExists = () => true, goalExists = () => true, projectExists = () => true } = {}) {
  const uid = need(); assertValid(input);
  if (input.categoryId && !categoryExists(input.categoryId)) throw Object.assign(new Error(t('err.categoryMissing')), { code: 'app/validation', errors: { categoryId: t('err.categoryMissing') } });
  if (input.goalId && !goalExists(input.goalId)) throw Object.assign(new Error(t('err.goalMissing')), { code: 'app/validation', errors: { goalId: t('err.goalMissing') } });
  if (input.projectId && !projectExists(input.projectId)) throw Object.assign(new Error(t('err.projectMissing')), { code: 'app/validation', errors: { projectId: t('err.projectMissing') } });
  const ref = await addDoc(userCol(uid, 'tasks'), {
    title: input.title.trim(), description: (input.description || '').trim(), categoryId: input.categoryId || null,
    goalId: input.goalId || null, projectId: input.projectId || null, priority: input.priority || 'medium', status: 'todo',
    ...dueFields(input), estimatedMinutes: num(input.estimatedMinutes), actualMinutes: null, notes: (input.notes || '').trim(),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateTask(task, input, { categoryExists = () => true, goalExists = () => true, projectExists = () => true } = {}) {
  const uid = need(); assertValid(input);
  if (input.categoryId && !categoryExists(input.categoryId)) throw Object.assign(new Error(t('err.categoryMissing')), { code: 'app/validation', errors: { categoryId: t('err.categoryMissing') } });
  if (input.goalId && !goalExists(input.goalId)) throw Object.assign(new Error(t('err.goalMissing')), { code: 'app/validation', errors: { goalId: t('err.goalMissing') } });
  if (input.projectId && !projectExists(input.projectId)) throw Object.assign(new Error(t('err.projectMissing')), { code: 'app/validation', errors: { projectId: t('err.projectMissing') } });
  const next = input.status || task.status;
  const due = dueFields(input);
  const fields = {
    title: input.title.trim(), description: (input.description || '').trim(), categoryId: input.categoryId || null,
    goalId: input.goalId || null, projectId: input.projectId || null, priority: input.priority || task.priority, status: next, ...due,
    estimatedMinutes: num(input.estimatedMinutes), actualMinutes: num(input.actualMinutes), notes: (input.notes || '').trim(),
    updatedAt: serverTimestamp()
  };
  if (next === 'completed' && task.status !== 'completed') fields.completedAt = serverTimestamp();
  if (next !== 'completed' && task.status === 'completed') fields.completedAt = deleteField();
  await updateDoc(userSubDoc(uid, 'tasks', task.id), fields);
  adjustCount(task.status, next);
  remember({
    ...task, ...fields, dueAt: due.dueAt ? due.dueAt.toDate() : null, scheduledStart: due.scheduledStart ? due.scheduledStart.toDate() : null,
    scheduledEnd: due.scheduledEnd ? due.scheduledEnd.toDate() : null, status: next,
    completedAt: next === 'completed' ? (task.completedAt || new Date()) : null, updatedAt: new Date()
  });
}

export async function changeStatus(task, next) {
  const uid = need();
  if (!STATUSES.includes(next)) throw new Error('status tidak valid');
  const fields = { status: next, updatedAt: serverTimestamp() };
  if (next === 'completed' && task.status !== 'completed') fields.completedAt = serverTimestamp();
  if (next !== 'completed' && task.status === 'completed') fields.completedAt = deleteField();   // dibuka kembali: hapus completedAt
  await updateDoc(userSubDoc(uid, 'tasks', task.id), fields);
  adjustCount(task.status, next);
  remember({ ...task, status: next, completedAt: next === 'completed' ? (task.completedAt || new Date()) : null, updatedAt: new Date() });
}

export async function deleteTask(task) {
  const uid = need();
  await deleteDoc(userSubDoc(uid, 'tasks', task.id));
  if (task.status === 'completed' && S.completedCount != null) S.completedCount--;
  S.open.delete(task.id); S.completed.delete(task.id); S.cancelled.delete(task.id); S.linked.delete(task.id); S.projLinked.delete(task.id); S.recent.delete(task.id);
  emit();
}

// Dipanggil setelah kategori dihapus agar cache tugas selesai/dibatalkan ikut diperbarui
export function detachCategoryLocally(categoryId) {
  for (const m of [S.completed, S.cancelled, S.recent]) for (const x of m.values()) if (x.categoryId === categoryId) x.categoryId = null;
  emit();
}

// Catat waktu aktual (menit) tanpa membuka form penuh. Memperbarui semua salinan lokal agar statistik langsung berubah.
export async function setActualMinutes(task, minutes) {
  const uid = need(), n = Number(minutes);
  if (!(Number.isInteger(n) && n >= 0 && n <= 100000)) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: { actualMinutes: t('err.minutes') } });
  await updateDoc(userSubDoc(uid, 'tasks', task.id), { actualMinutes: n, updatedAt: serverTimestamp() });
  for (const m of [S.open, S.completed, S.cancelled, S.recent, S.linked, S.projLinked]) { const x = m.get(task.id); if (x) x.actualMinutes = n; }
  emit();
}
