// ===== KONFIGURASI FIREBASE — isi dari Firebase Console =====
// Project settings → Your apps → Web app → "SDK setup and configuration" → Config.
// Catatan: apiKey Firebase web BUKAN rahasia. Keamanan data dijaga oleh Firestore Security Rules,
// bukan oleh kerahasiaan key ini. Jangan pernah menaruh service account / private key di sini.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyA3ZkfABm8Pwvqmjs_8hXkMomBl1dtwESc',
  authDomain: 'learning-tracker01.firebaseapp.com',
  projectId: 'learning-tracker01',
  appId: '1:639369040790:web:cd9ebce7309303d3ea03b7'
};

export const isConfigured = () => Object.values(firebaseConfig).every(v => v && !String(v).startsWith('ISI'));
export const app = isConfigured() ? initializeApp(firebaseConfig) : null;
