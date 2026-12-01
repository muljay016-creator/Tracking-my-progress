// Lapisan Firebase: Firestore. Modul lain TIDAK boleh mengimpor SDK langsung — impor dari sini.
// Semua data pengguna berada di bawah users/{uid}/... (isolasi berdasarkan UID).
import { app } from './config.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, orderBy,
  limit, startAfter, getDocs, onSnapshot, writeBatch, getCountFromServer, serverTimestamp, deleteField, Timestamp
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

export const db = app ? getFirestore(app) : null;
export const userDocRef = uid => doc(db, 'users', uid);
export const userCol = (uid, name) => collection(db, 'users', uid, name);
export const userSubDoc = (uid, name, id) => doc(db, 'users', uid, name, id);
export {
  doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, startAfter,
  getDocs, onSnapshot, writeBatch, getCountFromServer, serverTimestamp, deleteField, Timestamp
};
