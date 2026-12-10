// Alur autentikasi (orkestrasi): register, login, logout, reset password, dan pesan error ramah.
import { createAccount, signInAccount, signOutAccount, sendResetEmail, updateDisplayName, setRemember } from '../firebase/auth.js';
import { ensureUserProfile, setPendingName } from './user-service.js';
import { applyDeviceMode } from '../utils/device.js';
import { t } from '../i18n/id.js';

export async function registerAccount({ name, email, password }) {
  setPendingName(name.trim());
  if (applyDeviceMode(true)) { location.reload(); await new Promise(() => {}); }   // pendaftaran = perangkat pribadi
  const cred = await createAccount(email.trim(), password);
  await updateDisplayName(cred.user, name.trim()).catch(() => {});
  await ensureUserProfile(cred.user);          // gagal di sini = rules/Firestore belum siap → terlihat jelas
  return cred.user;
}

export async function loginAccount({ email, password, remember }) {
  await setRemember(remember);
  const cred = await signInAccount(email.trim(), password);
  // "Ingat saya" mati = perangkat bersama → tanpa cache offline persisten. Firestore harus diinisialisasi ulang → muat ulang.
  if (applyDeviceMode(remember)) { location.reload(); await new Promise(() => {}); }
  return cred;
}

export const logoutAccount = () => signOutAccount();
export const requestPasswordReset = email => sendResetEmail(email.trim());

export function friendlyError(e) {
  const code = e?.code || '';
  const key = `fb.${code}`;
  const msg = t(key);
  return msg === key ? t('fb.unknown') : msg;
}
