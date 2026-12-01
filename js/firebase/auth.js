// Lapisan Firebase: pembungkus tipis Authentication. Tidak ada logika bisnis di sini.
import { app } from './config.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile, setPersistence,
  browserLocalPersistence, browserSessionPersistence
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';

export const auth = app ? getAuth(app) : null;

export const watchAuth = cb => onAuthStateChanged(auth, user => cb(user), () => cb(null));
export const createAccount = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const signInAccount = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signOutAccount = () => signOut(auth);
export const sendResetEmail = email => sendPasswordResetEmail(auth, email);
export const updateDisplayName = (user, displayName) => updateProfile(user, { displayName });
export const setRemember = remember => setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
