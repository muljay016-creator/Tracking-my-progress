// Tema: 'light' | 'dark' | 'system'. Disimpan lokal dulu; sinkron ke Firestore di Phase 2.
const KEY = 'lt.theme';
const mq = window.matchMedia('(prefers-color-scheme: dark)');

export const getTheme = () => { try { return localStorage.getItem(KEY) || 'system'; } catch { return 'system'; } };

export function applyTheme(mode = getTheme()) {
  const dark = mode === 'dark' || (mode === 'system' && mq.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0D101A' : '#F7F8FC');
}

export function setTheme(mode) {
  try { localStorage.setItem(KEY, mode); } catch { /* penyimpanan diblokir: tema tetap diterapkan */ }
  applyTheme(mode);
}

mq.addEventListener('change', () => { if (getTheme() === 'system') applyTheme(); });
