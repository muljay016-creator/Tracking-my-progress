// Modal (desktop) / bottom sheet (mobile) + dialog konfirmasi. Fokus terkunci, Esc menutup.
import { esc, refreshIcons } from '../utils/helpers.js';
import { t } from '../i18n/id.js';

const stack = [];
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// beforeClose: async () => boolean — kembalikan false untuk menahan penutupan (mis. form belum disimpan)
export function openModal({ title, subtitle = '', body = '', footer = '', size = 'md', beforeClose, onClose } = {}) {
  const root = document.getElementById('modal-root');
  const prevFocus = document.activeElement;
  const id = 'm' + Math.random().toString(36).slice(2, 8);

  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal-panel modal-${esc(size)}" role="dialog" aria-modal="true" aria-labelledby="${id}" tabindex="-1">
      <div class="modal-head">
        <div><h2 id="${id}">${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}</div>
        <button type="button" class="icon-btn" data-close aria-label="${esc(t('common.close'))}"><i data-lucide="x"></i></button>
      </div>
      <div class="modal-body"></div>
      ${footer ? '<div class="modal-foot"></div>' : ''}
    </div>`;
  const panel = wrap.firstElementChild;
  const put = (sel, content) => { const n = panel.querySelector(sel); if (n) (typeof content === 'string' ? (n.innerHTML = content) : n.append(content)); };
  put('.modal-body', body);
  if (footer) put('.modal-foot', footer);

  let closed = false;
  const api = { el: panel, close: async (force = false) => {
    if (closed) return;
    if (!force && beforeClose && (await beforeClose()) === false) return;
    closed = true;
    wrap.remove();
    stack.splice(stack.indexOf(api), 1);
    if (!stack.length) document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKey, true);
    prevFocus?.focus?.();
    onClose?.();
  } };

  function onKey(e) {
    if (stack[stack.length - 1] !== api) return;
    if (e.key === 'Escape') { e.stopPropagation(); api.close(); }
    if (e.key === 'Tab') {
      const f = [...panel.querySelectorAll(FOCUSABLE)];
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  wrap.addEventListener('mousedown', e => { if (e.target === wrap) api.close(); });
  panel.querySelector('[data-close]').addEventListener('click', () => api.close());
  document.addEventListener('keydown', onKey, true);
  stack.push(api);
  document.body.classList.add('modal-open');
  root.append(wrap);
  refreshIcons();
  (panel.querySelector('[data-autofocus]') || panel.querySelector(FOCUSABLE) || panel).focus();
  return api;
}

// variant 'danger': [Batal (netral)] [Hapus (merah)]; 'discard': [Lanjut mengedit (utama)] [Buang (netral)]
export function confirmDialog({ title, message, confirmLabel, cancelLabel, variant = 'danger' }) {
  return new Promise(resolve => {
    let result = false;
    const cancelCls = variant === 'discard' ? 'btn-primary' : 'btn-secondary';
    const okCls = variant === 'discard' ? 'btn-secondary' : 'btn-danger';
    const m = openModal({
      title, size: 'sm',
      body: `<p class="muted">${esc(message)}</p>`,
      footer: `<button type="button" class="btn ${cancelCls}" data-cancel data-autofocus>${esc(cancelLabel)}</button>
               <button type="button" class="btn ${okCls}" data-ok>${esc(confirmLabel)}</button>`,
      onClose: () => resolve(result)
    });
    m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
    m.el.querySelector('[data-ok]').addEventListener('click', () => { result = true; m.close(); });
  });
}

export const confirmDelete = (name, what = 'tugas') => confirmDialog({
  title: `Hapus ${what} ini?`,
  message: `“${name}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
  confirmLabel: `Hapus ${what}`, cancelLabel: `Simpan ${what}`, variant: 'danger'
});

export const confirmDiscard = () => confirmDialog({
  title: 'Keluar tanpa menyimpan?',
  message: 'Perubahan Anda belum disimpan. Tetap di sini untuk melanjutkan mengedit.',
  confirmLabel: 'Buang perubahan', cancelLabel: 'Lanjut mengedit', variant: 'discard'
});
