// Proyek: users/{uid}/projects. Progres dihitung dari tugas yang terhubung (lihat utils/progress.js).
import { db, userCol, userSubDoc, onSnapshot, addDoc, updateDoc, deleteDoc, query, where, getDocs, writeBatch, serverTimestamp } from '../firebase/firestore.js';
import { validateProjectInput, PROJECT_STATUSES } from '../utils/validation.js';
import { t } from '../i18n/id.js';

const P = { uid: null, list: [], loaded: false, error: null, unsub: null, subs: new Set() };
const emit = () => P.subs.forEach(fn => fn());

export const subscribeProjects = fn => { P.subs.add(fn); return () => P.subs.delete(fn); };
export const getProjects = () => P.list;
export const projectById = id => (id ? P.list.find(p => p.id === id) || null : null);
export const getProjectMeta = () => ({ loaded: P.loaded, error: P.error });

const toD = v => (v?.toDate ? v.toDate() : null);
function fromDoc(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  return { id: d.id, title: x.title || '', description: x.description || '', categoryId: x.categoryId ?? null, status: x.status || 'planning',
    startKey: x.startKey ?? null, deadlineKey: x.deadlineKey ?? null, createdAt: toD(x.createdAt), updatedAt: toD(x.updatedAt) };
}

export function startProjectSync(uid) {
  if (P.uid === uid && P.unsub) return;
  stopProjectSync(true);
  P.uid = uid;
  P.unsub = onSnapshot(userCol(uid, 'projects'), snap => { P.list = snap.docs.map(fromDoc); P.loaded = true; P.error = null; emit(); },
    err => { console.error('Project sync:', err); P.error = err; P.loaded = true; emit(); });
}
export function stopProjectSync(silent = false) {
  P.unsub?.();
  Object.assign(P, { uid: null, list: [], loaded: false, error: null, unsub: null });
  if (!silent) emit();
}

function need() { if (!P.uid) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return P.uid; }
function check(v) {
  const errs = validateProjectInput(v);
  if (Object.keys(errs).length) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: errs });
}
const fields = (v, categoryExists) => {
  if (v.categoryId && !categoryExists(v.categoryId)) throw Object.assign(new Error(t('err.categoryMissing')), { code: 'app/validation', errors: { categoryId: t('err.categoryMissing') } });
  return { title: v.title.trim(), description: (v.description || '').trim(), categoryId: v.categoryId || null, status: v.status,
    startKey: v.startKey || null, deadlineKey: v.deadlineKey || null };
};

export async function createProject(v, { categoryExists = () => true } = {}) {
  const uid = need(); check(v);
  const ref = await addDoc(userCol(uid, 'projects'), { ...fields(v, categoryExists), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}
export async function updateProject(p, v, { categoryExists = () => true } = {}) {
  const uid = need(); check(v);
  await updateDoc(userSubDoc(uid, 'projects', p.id), { ...fields(v, categoryExists), updatedAt: serverTimestamp() });
}
export function setProjectStatus(p, status) {
  const uid = need();
  if (!PROJECT_STATUSES.includes(status)) throw new Error('status tidak valid');
  return updateDoc(userSubDoc(uid, 'projects', p.id), { status, updatedAt: serverTimestamp() });
}

// Kebijakan hapus: tugas proyek TIDAK dihapus, hanya dilepas (projectId → null).
export async function deleteProject(p) {
  const uid = need();
  const snap = await getDocs(query(userCol(uid, 'tasks'), where('projectId', '==', p.id)));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach(d => batch.update(d.ref, { projectId: null, updatedAt: serverTimestamp() }));
    await batch.commit();
  }
  await deleteDoc(userSubDoc(uid, 'projects', p.id));
}
