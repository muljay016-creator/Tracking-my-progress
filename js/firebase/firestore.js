// Lapisan Firebase: Firestore. Modul lain TIDAK boleh mengimpor SDK langsung — impor dari sini.
// Semua data pengguna berada di bawah users/{uid}/... (isolasi berdasarkan UID).
//
// OFFLINE (Phase 8):
//  • Cache persisten (IndexedDB, multi-tab) bila perangkat dinyatakan pribadi; cache MEMORI bila perangkat bersama
//    (login tanpa "Ingat saya"). Firestore tidak menghapus cache otomatis antar-sesi → lihat clearLocalCache().
//  • Penulisan: promise Firestore baru selesai setelah SERVER mengonfirmasi, sehingga saat offline akan menggantung.
//    write() membuat UI tidak ikut menggantung: offline → langsung dianggap tersimpan lokal; online → menunggu konfirmasi
//    maksimal ACK_WAIT_MS (penolakan Rules yang cepat tetap tampil sebagai error), selebihnya berlanjut di latar belakang
//    dan kegagalannya dilaporkan lewat setWriteFailureHandler().
import { app } from './config.js';
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, terminate,
  clearIndexedDbPersistence, waitForPendingWrites,
  doc, getDoc, setDoc as _setDoc, updateDoc as _updateDoc, deleteDoc as _deleteDoc, collection, query, where, orderBy,
  limit, startAfter, getDocs, onSnapshot, writeBatch as _writeBatch, getCountFromServer, serverTimestamp, deleteField, Timestamp
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

/* ---------- mode perangkat & inisialisasi ---------- */
const PERSIST_KEY = 'lt.persist';
export const persistenceWanted = () => { try { return localStorage.getItem(PERSIST_KEY) !== '0'; } catch { return true; } };
// true bila nilai berubah (pemanggil perlu memuat ulang halaman agar Firestore diinisialisasi ulang dengan cache yang benar)
export function setPersistenceWanted(on) {
  const changed = persistenceWanted() !== !!on;
  try { localStorage.setItem(PERSIST_KEY, on ? '1' : '0'); } catch { /* penyimpanan diblokir */ }
  return changed;
}

export let cacheMode = 'none';       // 'persistent' | 'memory' | 'none'
function init() {
  if (!app) return null;
  try {
    const persistent = persistenceWanted();
    const d = initializeFirestore(app, { localCache: persistent ? persistentLocalCache({ tabManager: persistentMultipleTabManager() }) : memoryLocalCache() });
    cacheMode = persistent ? 'persistent' : 'memory';
    return d;
  } catch (e) {
    console.warn('Cache persisten tidak tersedia; memakai cache memori:', e);
    try { const d = initializeFirestore(app, { localCache: memoryLocalCache() }); cacheMode = 'memory'; return d; }
    catch { cacheMode = 'memory'; return getFirestore(app); }
  }
}
export const db = init();
export const userDocRef = uid => doc(db, 'users', uid);
export const userCol = (uid, name) => collection(db, 'users', uid, name);
export const userSubDoc = (uid, name, id) => doc(db, 'users', uid, name, id);

/* ---------- pelacak penulisan tertunda ---------- */
const ACK_WAIT_MS = 4000;
const pend = { n: 0, subs: new Set(), onFail: null };
export const pendingWrites = () => pend.n;
export const subscribePending = fn => { pend.subs.add(fn); return () => pend.subs.delete(fn); };
export const setWriteFailureHandler = fn => { pend.onFail = fn; };
const emitPending = () => pend.subs.forEach(fn => fn(pend.n));

export function write(promise) {
  pend.n++; emitPending();
  let settled = false, late = false;
  const fin = () => { if (!settled) { settled = true; pend.n = Math.max(0, pend.n - 1); emitPending(); } };
  promise.then(fin, err => { fin(); if (late) pend.onFail?.(err); });     // gagal SETELAH UI melanjutkan → laporkan terpisah
  return new Promise((resolve, reject) => {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const t = setTimeout(() => { late = true; resolve(); }, offline ? 0 : ACK_WAIT_MS);
    promise.then(v => { clearTimeout(t); resolve(v); }, err => { clearTimeout(t); if (!late) reject(err); });
  });
}

export const setDoc = (...a) => write(_setDoc(...a));
export const updateDoc = (...a) => write(_updateDoc(...a));
export const deleteDoc = (...a) => write(_deleteDoc(...a));
// addDoc asli mengembalikan referensi hanya setelah server mengonfirmasi (menggantung saat offline) → buat ID di klien.
export const addDoc = (colRef, data) => { const ref = doc(colRef); return write(_setDoc(ref, data)).then(() => ref); };
export function writeBatch(dbArg) {
  const b = _writeBatch(dbArg), commit = b.commit.bind(b);
  b.commit = () => write(commit());
  return b;
}

// Menunggu semua penulisan (termasuk sisa sesi sebelumnya) tersinkron ke server.
export const flushPending = () => waitForPendingWrites(db);

// Hapus cache lokal (dipanggil saat keluar/ganti akun). Wajib terminate() dulu; instance tidak boleh dipakai lagi → muat ulang halaman.
// Catatan dokumentasi Firebase: ini TIDAK menimpa data secara aman; untuk perangkat tidak tepercaya jangan aktifkan cache persisten.
export async function clearLocalCache() {
  if (!db) return { ok: true };
  try { await terminate(db); } catch (e) { console.warn('terminate:', e); }
  if (cacheMode !== 'persistent') return { ok: true };
  try { await clearIndexedDbPersistence(db); return { ok: true }; }
  catch (e) { console.warn('clearIndexedDbPersistence:', e); return { ok: false, code: e?.code || 'unknown' }; }
}

export {
  doc, getDoc, collection, query, where, orderBy, limit, startAfter, getDocs, onSnapshot, getCountFromServer, serverTimestamp, deleteField, Timestamp
};
