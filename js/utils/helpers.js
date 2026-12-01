// Helper umum. Tidak bergantung pada modul lain.
export const esc = (v = '') =>
  String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const debounce = (fn, ms = 250) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

// Ikon Lucide: aman dipanggil walau library belum/ gagal dimuat.
export const refreshIcons = () => { try { window.lucide?.createIcons(); } catch (e) { console.warn('Lucide:', e); } };
export const icon = (name, cls = '') => `<i data-lucide="${esc(name)}" class="${esc(cls)}"></i>`;
