import { t } from '../i18n/id.js';

export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// Aturan password (D16): minimal 8 karakter + angka atau simbol
export function passwordError(v) {
  if (v.length < 8) return t('err.pwMin');
  if (!/[0-9]|[^A-Za-z0-9]/.test(v)) return t('err.pwStrength');
  return '';
}

export function validateLogin({ email, password }) {
  const e = {};
  if (!email.trim()) e.email = t('err.required'); else if (!isEmail(email.trim())) e.email = t('err.email');
  if (!password) e.password = t('err.required');
  return e;
}

export function validateRegister({ name, email, password, confirm, terms }) {
  const e = {};
  if (!name.trim()) e.name = t('err.required'); else if (name.trim().length > 80) e.name = t('err.nameLong');
  if (!email.trim()) e.email = t('err.required'); else if (!isEmail(email.trim())) e.email = t('err.email');
  const pe = password ? passwordError(password) : t('err.required');
  if (pe) e.password = pe;
  if (!confirm) e.confirm = t('err.required'); else if (confirm !== password) e.confirm = t('err.pwMatch');
  if (!terms) e.terms = t('err.terms');
  return e;
}

export function validateName(name) {
  if (!name.trim()) return t('err.required');
  if (name.trim().length > 80) return t('err.nameLong');
  return '';
}
