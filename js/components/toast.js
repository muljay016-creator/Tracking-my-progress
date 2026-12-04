import { esc, refreshIcons } from '../utils/helpers.js';
import { getRule } from '../utils/rules.js';

const ICON = { success: 'check', error: 'x', info: 'info' };

// toast({ title, message, type: 'success'|'error'|'info', actionLabel, onAction, duration }) -> fungsi close
export function toast({ title, message = '', type = 'success', actionLabel = '', onAction, secondaryLabel = '', onSecondary, duration = getRule('toastSeconds') * 1000 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return () => {};
  const n = document.createElement('div');
  n.className = `toast toast-${type}`;
  n.setAttribute('role', type === 'error' ? 'alert' : 'status');
  n.innerHTML = `<i data-lucide="${ICON[type] || 'info'}" class="toast-ic"></i>
    <div class="toast-body"><b>${esc(title)}</b>${message ? `<p>${esc(message)}</p>` : ''}</div>
    ${secondaryLabel ? `<button type="button" class="toast-action" data-sec>${esc(secondaryLabel)}</button>` : ''}
    ${actionLabel ? `<button type="button" class="toast-action" data-pri>${esc(actionLabel)}</button>` : ''}`;
  let timer;
  const close = () => { clearTimeout(timer); n.classList.add('toast-out'); setTimeout(() => n.remove(), 180); };
  n.querySelector('[data-pri]')?.addEventListener('click', () => { onAction?.(); close(); });
  n.querySelector('[data-sec]')?.addEventListener('click', () => { onSecondary?.(); close(); });
  root.append(n);
  refreshIcons();
  if (duration > 0) timer = setTimeout(close, duration);
  return close;
}
