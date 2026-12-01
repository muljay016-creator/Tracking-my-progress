// Alur autentikasi (orkestrasi): register, login, logout, reset password, dan pesan error ramah.
import { createAccount, signInAccount, signOutAccount, sendResetEmail, updateDisplayName, setRemember } from '../firebase/auth.js';
import { ensureUserProfile, setPendingName } from './user-service.js';
import { t } from '../i18n/id.js';

export async function registerAccount({ name, email, password }) {
  setPendingName(name.trim());
  const cred = await createAccount(email.trim(), password);
  await updateDisplayName(cred.user, name.trim()).catch(() => {});
  await ensureUserProfile(cred.user);          // gagal di sini = rules/Firestore belum siap → terlihat jelas
  return cred.user;
}

export async function loginAccount({ email, password, remember }) {
  await setRemember(remember);
  return signInAccount(email.trim(), password);
}

export const logoutAccount = () => signOutAccount();
export const requestPasswordReset = email => sendResetEmail(email.trim());

export function friendlyError(e) {
  const code = e?.code || '';
  const key = `fb.${code}`;
  const msg = t(key);
  return msg === key ? t('fb.unknown') : msg;
}
