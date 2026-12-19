// Kategori: users/{uid}/categories. Satu taksonomi bersama untuk tugas (dan modul lain nanti).
import {
  db, userCol, userSubDoc, onSnapshot, addDoc, updateDoc, deleteDoc, query, where, getDocs,
  getCountFromServer, writeBatch, serverTimestamp
} from '../firebase/firestore.js';
import { validateCategory } from '../utils/validation.js';
import { detachCategoryLocally } from './task-service.js';
import { t } from '../i18n/id.js';
import { safeColor } from '../utils/helpers.js';

export const CATEGORY_COLORS = ['#6254D9', '#3B7AD9', '#1E7A55', '#B26A12', '#C8404F', '#6B7090'];
export const DEFAULT_CATEGORIES = [['Belajar', '#6254D9'], ['Membaca', '#1E7A55'], ['Proyek', '#3B7AD9'], ['Pribadi', '#B26A12']];

const C = { uid: null, list: [], loaded: false, error: null, unsub: null, subs: new Set() };
const emit = () => C.subs.forEach(fn => fn());

export const subscribeCategories = fn => { C.subs.add(fn); return () => C.subs.delete(fn); };
export const getCategories = () => C.list;
export const categoryById = id => (id ? C.list.find(c => c.id === id) || null : null);
export const getCategoryMeta = () => ({ loaded: C.loaded, error: C.error });

export function startCategorySync(uid) {
  if (C.uid === uid && C.unsub) return;
  stopCategorySync(true);
  C.uid = uid;
  C.unsub = onSnapshot(userCol(uid, 'categories'), snap => {
    C.list = snap.docs.map(d => {
      const x = d.data({ serverTimestamps: 'estimate' });
      return { id: d.id, name: x.name || '', color: safeColor(x.color), description: x.description || '' };
    }).sort((a, b) => a.name.localeCompare(b.name, 'id'));
    C.loaded = true; C.error = null; emit();
  }, err => { console.error('Category sync:', err); C.error = err; C.loaded = true; emit(); });
}

export function stopCategorySync(silent = false) {
  C.unsub?.();
  Object.assign(C, { uid: null, list: [], loaded: false, error: null, unsub: null });
  if (!silent) emit();
}

function need() { if (!C.uid) throw Object.assign(new Error(t('err.noSession')), { code: 'app/no-session' }); return C.uid; }
function check(input, selfId) {
  const errs = validateCategory(input, C.list, selfId);
  if (Object.keys(errs).length) throw Object.assign(new Error('validation'), { code: 'app/validation', errors: errs });
}

export async function createCategory({ name, color }) {
  const uid = need(); check({ name, color });
  const ref = await addDoc(userCol(uid, 'categories'), {
    name: name.trim(), color, description: '', icon: 'tag', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateCategory(id, { name, color }) {
  const uid = need(); check({ name, color }, id);
  await updateDoc(userSubDoc(uid, 'categories', id), { name: name.trim(), color, updatedAt: serverTimestamp() });
}

export async function countTasksInCategory(id) {
  const uid = need();
  const snap = await getCountFromServer(query(userCol(uid, 'tasks'), where('categoryId', '==', id)));
  return snap.data().count;
}

// Kebijakan hapus: tugas yang memakai kategori ini TIDAK dihapus, hanya menjadi "tanpa kategori".
export async function deleteCategory(id) {
  const uid = need();
  const snap = await getDocs(query(userCol(uid, 'tasks'), where('categoryId', '==', id)));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach(d => batch.update(d.ref, { categoryId: null, updatedAt: serverTimestamp() }));
    await batch.commit();
  }
  await deleteDoc(userSubDoc(uid, 'categories', id));
  detachCategoryLocally(id);
}

export async function seedDefaultCategories() {
  const uid = need();
  const batch = writeBatch(db);
  DEFAULT_CATEGORIES.forEach(([name, color]) => batch.set(userSubDoc(uid, 'categories', 'default-' + name.toLowerCase()), {
    name, color, description: '', icon: 'tag', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await batch.commit();
}
