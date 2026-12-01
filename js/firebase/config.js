// ===== KONFIGURASI FIREBASE — isi dari Firebase Console =====
// Project settings → Your apps → Web app → "SDK setup and configuration" → Config.
// Catatan: apiKey Firebase web BUKAN rahasia. Keamanan data dijaga oleh Firestore Security Rules,
// bukan oleh kerahasiaan key ini. Jangan pernah menaruh service account / private key di sini.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';

export const firebaseConfig = {
  apiKey: 'ISI_API_KEY',
  authDomain: 'ISI_PROJECT_ID.firebaseapp.com',
  projectId: 'ISI_PROJECT_ID',
  appId: 'ISI_APP_ID'
};

export const isConfigured = () => Object.values(firebaseConfig).every(v => v && !String(v).startsWith('ISI'));
export const app = isConfigured() ? initializeApp(firebaseConfig) : null;
