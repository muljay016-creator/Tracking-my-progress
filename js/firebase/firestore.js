// Lapisan Firebase: Firestore. Modul lain TIDAK boleh mengimpor SDK langsung — impor dari sini.
// Semua data pengguna berada di bawah users/{uid}/... (isolasi berdasarkan UID).
import { app } from './config.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

export const db = app ? getFirestore(app) : null;
export const userDocRef = uid => doc(db, 'users', uid);
export { doc, getDoc, setDoc, updateDoc, serverTimestamp };
