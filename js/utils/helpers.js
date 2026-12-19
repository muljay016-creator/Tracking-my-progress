// Helper umum. Tidak bergantung pada modul lain.
export const esc = (v = '') =>
  String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Hanya format #RRGGBB yang boleh masuk ke atribut style (cegah injeksi CSS dari data yang tidak sesuai format).
export const safeColor = (c, fallback = '#6B7090') => (/^#[0-9A-Fa-f]{6}$/.test(c || '') ? c : fallback);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const debounce = (fn, ms = 250) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

// Ikon Lucide: aman dipanggil walau library belum/ gagal dimuat.
export const refreshIcons = () => { try { window.lucide?.createIcons(); } catch (e) { console.warn('Lucide:', e); } };
export const icon = (name, cls = '') => `<i data-lucide="${esc(name)}" class="${esc(cls)}"></i>`;
