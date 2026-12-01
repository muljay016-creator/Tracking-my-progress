// Helper form: field HTML + tampilan error inline + status loading.
import { esc } from '../utils/helpers.js';

export const field = ({ id, name, label, type = 'text', placeholder = '', autocomplete = '', hint = '', value = '', maxlength = '', extra = '' }) => `
  <div class="field">
    <label for="${id}">${esc(label)}</label>
    <input class="input" id="${id}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" autocomplete="${autocomplete}"
      value="${esc(value)}" ${maxlength ? `maxlength="${maxlength}"` : ''} ${extra} aria-describedby="${id}-err">
    ${hint ? `<span class="muted small">${esc(hint)}</span>` : ''}
    <span class="field-error" id="${id}-err" data-err="${name}" role="alert"></span>
  </div>`;

export const passwordField = ({ id, name, label, autocomplete, hint = '', showLabel, hideLabel }) => `
  <div class="field">
    <label for="${id}">${esc(label)}</label>
    <div class="pw">
      <input class="input" id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" aria-describedby="${id}-err">
      <button type="button" class="pw-toggle" data-toggle="${id}" aria-label="${esc(showLabel)}" data-show="${esc(showLabel)}" data-hide="${esc(hideLabel)}"><i data-lucide="eye"></i></button>
    </div>
    ${hint ? `<span class="muted small">${esc(hint)}</span>` : ''}
    <span class="field-error" id="${id}-err" data-err="${name}" role="alert"></span>
  </div>`;

export function bindPasswordToggles(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-toggle]');
    if (!b) return;
    const input = root.querySelector('#' + b.dataset.toggle);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-label', show ? b.dataset.hide : b.dataset.show);
  });
}

export function clearErrors(form) {
  form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  form.querySelectorAll('[data-err]').forEach(s => { s.textContent = ''; });
  const g = form.querySelector('[data-form-error]');
  if (g) { g.hidden = true; g.textContent = ''; }
}

export function showErrors(form, errs) {
  for (const [name, msg] of Object.entries(errs)) {
    form.elements[name]?.setAttribute('aria-invalid', 'true');
    const s = form.querySelector(`[data-err="${name}"]`);
    if (s) s.textContent = msg;
  }
  form.querySelector('[aria-invalid="true"]')?.focus();
}

export function showFormError(form, msg) {
  const g = form.querySelector('[data-form-error]');
  if (g) { g.textContent = msg; g.hidden = false; }
}

export function setLoading(btn, on) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = '…'; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

export const selectField = ({ id, name, label, options = '' }) => `
  <div class="field">
    <label for="${id}">${esc(label)}</label>
    <select class="input" id="${id}" name="${name}" aria-describedby="${id}-err">${options}</select>
    <span class="field-error" id="${id}-err" data-err="${name}" role="alert"></span>
  </div>`;

export const textareaField = ({ id, name, label, value = '', placeholder = '', rows = 3 }) => `
  <div class="field">
    <label for="${id}">${esc(label)}</label>
    <textarea class="input" id="${id}" name="${name}" rows="${rows}" placeholder="${esc(placeholder)}" aria-describedby="${id}-err">${esc(value)}</textarea>
    <span class="field-error" id="${id}-err" data-err="${name}" role="alert"></span>
  </div>`;
