import { esc, refreshIcons } from '../utils/helpers.js';

const ICON = { success: 'check', error: 'x', info: 'info' };

// toast({ title, message, type: 'success'|'error'|'info', actionLabel, onAction, duration }) -> fungsi close
export function toast({ title, message = '', type = 'success', actionLabel = '', onAction, duration = 5000 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return () => {};
  const n = document.createElement('div');
  n.className = `toast toast-${type}`;
  n.setAttribute('role', type === 'error' ? 'alert' : 'status');
  n.innerHTML = `<i data-lucide="${ICON[type] || 'info'}" class="toast-ic"></i>
    <div class="toast-body"><b>${esc(title)}</b>${message ? `<p>${esc(message)}</p>` : ''}</div>
    ${actionLabel ? `<button type="button" class="toast-action">${esc(actionLabel)}</button>` : ''}`;
  let timer;
  const close = () => { clearTimeout(timer); n.classList.add('toast-out'); setTimeout(() => n.remove(), 180); };
  n.querySelector('.toast-action')?.addEventListener('click', () => { onAction?.(); close(); });
  root.append(n);
  refreshIcons();
  if (duration > 0) timer = setTimeout(close, duration);
  return close;
}
