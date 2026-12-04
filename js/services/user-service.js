// Layanan profil & preferensi pengguna: users/{uid}
import { userDocRef, getDoc, setDoc, updateDoc, serverTimestamp } from '../firebase/firestore.js';
import { auth, updateDisplayName } from '../firebase/auth.js';
import { getTheme } from '../utils/theme.js';

export const DEFAULT_PREFS = {
  theme: 'system', timezone: 'Asia/Jakarta', weekStartsOn: 1, dateFormat: 'DD MMM YYYY', language: 'id',
  currency: 'IDR', monthlyLearningBudget: 0,
  notifications: { taskReminder: true, deadlineReminder: true, habitReminder: true, goalReminder: true, reminderTime: '09:00' }
};

let pendingName = '';
const inflight = new Map();
export const setPendingName = n => { pendingName = n; };

const toProfile = (uid, d) => ({
  uid, name: d.name, email: d.email, photoURL: d.photoURL || '',
  onboardingCompleted: !!d.onboardingCompleted,
  appRules: d.appRules && typeof d.appRules === 'object' ? d.appRules : {},
  preferences: { ...DEFAULT_PREFS, ...(d.preferences || {}), notifications: { ...DEFAULT_PREFS.notifications, ...(d.preferences?.notifications || {}) } }
});

// Idempoten: membaca profil, atau membuatnya sekali saja. Panggilan bersamaan berbagi satu promise
// (mencegah dua setDoc create yang akan menabrak aturan "createdAt tidak boleh berubah").
export function ensureUserProfile(user) {
  if (inflight.has(user.uid)) return inflight.get(user.uid);
  const p = (async () => {
    const ref = userDocRef(user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return toProfile(user.uid, snap.data());
    const name = (pendingName || user.displayName || (user.email || '').split('@')[0] || 'Pengguna').trim().slice(0, 80);
    pendingName = '';
    const data = {
      uid: user.uid, name, email: user.email || '', photoURL: '',
      preferences: { ...DEFAULT_PREFS, theme: getTheme() },
      onboardingCompleted: false, schemaVersion: 1,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    };
    await setDoc(ref, data);
    return toProfile(user.uid, data);
  })().finally(() => inflight.delete(user.uid));
  inflight.set(user.uid, p);
  return p;
}

export async function updateProfileName(uid, name) {
  const clean = name.trim();
  await updateDoc(userDocRef(uid), { name: clean, updatedAt: serverTimestamp() });
  if (auth?.currentUser) await updateDisplayName(auth.currentUser, clean).catch(() => {});
  return clean;
}

// patch: { theme: 'dark' } / { timezone: 'Asia/Makassar' } → disimpan sebagai preferences.<key>
export function updatePreferences(uid, patch) {
  const fields = { updatedAt: serverTimestamp() };
  for (const [k, v] of Object.entries(patch)) fields[`preferences.${k}`] = v;
  return updateDoc(userDocRef(uid), fields);
}

export const completeOnboarding = uid =>
  updateDoc(userDocRef(uid), { onboardingCompleted: true, updatedAt: serverTimestamp() });
