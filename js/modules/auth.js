// Login, Registrasi, dan Lupa password (satu modul, tiga tampilan berdasarkan rute).
import { appStore } from '../store.js';
import { t } from '../i18n/id.js';
import { esc } from '../utils/helpers.js';
import { field, passwordField, bindPasswordToggles, clearErrors, showErrors, showFormError, setLoading } from '../components/form.js';
import { validateLogin, validateRegister, isEmail } from '../utils/validation.js';
import { registerAccount, loginAccount, requestPasswordReset, friendlyError } from '../services/auth-service.js';

const layout = (switchHtml, inner) => `
  <div class="auth">
    <aside class="auth-hero">
      <a class="brand" href="#/login"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/></svg></span>
        <span class="brand-text"><b>LEARNING</b><small>TRACKER</small></span></a>
      <div><h2>${esc(t('auth.heroTitle'))}</h2><p>${esc(t('auth.heroText'))}</p></div>
      <p style="margin:0">${esc(t('auth.heroFoot'))}</p>
    </aside>
    <section class="auth-main">
      <div class="auth-switch">${switchHtml}</div>
      <div class="auth-card">${inner}</div>
      <p class="muted small" style="text-align:center">© ${new Date().getFullYear()} Learning Tracker</p>
    </section>
  </div>`;

const configNotice = () => appStore.get().configMissing ? `<div class="notice" role="alert">${esc(t('auth.configMissing'))}</div>` : '';
const errBox = '<div class="form-error" data-form-error role="alert" hidden></div>';
const pwArgs = { showLabel: t('auth.showPw'), hideLabel: t('auth.hidePw') };

const views = {
  login: () => layout(
    `${esc(t('auth.newHere'))} <a class="link" href="#/register">${esc(t('auth.createAccount'))}</a>`,
    `<div><h1>${esc(t('auth.welcomeBack'))}</h1><p class="muted">${esc(t('auth.welcomeBackText'))}</p></div>
     ${configNotice()}
     <form id="auth-form" class="stack" style="gap:16px" novalidate>
       ${errBox}
       ${field({ id: 'f-email', name: 'email', label: t('auth.email'), type: 'email', autocomplete: 'email' })}
       ${passwordField({ id: 'f-pw', name: 'password', label: t('auth.password'), autocomplete: 'current-password', ...pwArgs })}
       <div class="form-row">
         <label class="check"><input type="checkbox" name="remember" checked> ${esc(t('auth.remember'))}</label>
         <a class="link" href="#/reset">${esc(t('auth.forgot'))}</a>
       </div>
       <p class="muted small" style="margin-top:-8px">${esc(t('auth.rememberHint'))}</p>
       <button class="btn btn-primary" type="submit">${esc(t('auth.login'))}</button>
     </form>`),

  register: () => layout(
    `${esc(t('auth.haveAccount'))} <a class="link" href="#/login">${esc(t('auth.login'))}</a>`,
    `<div><h1>${esc(t('auth.registerTitle'))}</h1><p class="muted">${esc(t('auth.registerText'))}</p></div>
     ${configNotice()}
     <form id="auth-form" class="stack" style="gap:16px" novalidate>
       ${errBox}
       ${field({ id: 'f-name', name: 'name', label: t('auth.name'), autocomplete: 'name', maxlength: 80 })}
       ${field({ id: 'f-email', name: 'email', label: t('auth.email'), type: 'email', autocomplete: 'email' })}
       ${passwordField({ id: 'f-pw', name: 'password', label: t('auth.password'), autocomplete: 'new-password', hint: t('auth.passwordHint'), ...pwArgs })}
       ${passwordField({ id: 'f-pw2', name: 'confirm', label: t('auth.confirm'), autocomplete: 'new-password', ...pwArgs })}
       <div class="field"><label class="check"><input type="checkbox" name="terms"> ${esc(t('auth.terms'))}</label>
         <span class="field-error" data-err="terms" role="alert"></span></div>
       <button class="btn btn-primary" type="submit">${esc(t('auth.createAccount'))}</button>
     </form>`),

  reset: () => layout(
    `<a class="link" href="#/login">${esc(t('auth.backToLogin'))}</a>`,
    `<div><h1>${esc(t('auth.resetTitle'))}</h1><p class="muted">${esc(t('auth.resetText'))}</p></div>
     ${configNotice()}
     <form id="auth-form" class="stack" style="gap:16px" novalidate>
       ${errBox}
       <div class="notice notice-ok" data-ok role="status" hidden>${esc(t('auth.resetSent'))}</div>
       ${field({ id: 'f-email', name: 'email', label: t('auth.email'), type: 'email', autocomplete: 'email' })}
       <button class="btn btn-primary" type="submit">${esc(t('auth.sendLink'))}</button>
     </form>`)
};

const handlers = {
  login: {
    read: f => ({ email: f.email.value, password: f.password.value, remember: f.remember.checked }),
    validate: validateLogin,
    run: loginAccount            // sukses → listener auth mengisi store → router mengalihkan ke Ringkasan
  },
  register: {
    read: f => ({ name: f.name.value, email: f.email.value, password: f.password.value, confirm: f.confirm.value, terms: f.terms.checked }),
    validate: validateRegister,
    run: registerAccount
  },
  reset: {
    read: f => ({ email: f.email.value }),
    validate: v => (!v.email.trim() ? { email: t('err.required') } : !isEmail(v.email.trim()) ? { email: t('err.email') } : {}),
    run: async v => { await requestPasswordReset(v.email); },
    done: form => { form.querySelector('[data-ok]').hidden = false; }
  }
};

export function render(el, { path }) {
  const view = views[path] ? path : 'login';
  el.innerHTML = views[view]();
  const form = el.querySelector('#auth-form');
  const h = handlers[view];
  const btn = form.querySelector('button[type="submit"]');
  bindPasswordToggles(form);          // pada form (dibuat ulang tiap render), bukan container router
  if (appStore.get().configMissing) btn.disabled = true;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    const values = h.read(form.elements);
    const errs = h.validate(values);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    setLoading(btn, true);
    try {
      await h.run(values);
      if (h.done) { h.done(form); setLoading(btn, false); }
      // login/register: tombol tetap "memuat" sampai router berpindah halaman
    } catch (err) {
      console.error(err);
      // Reset password: selalu tampilkan hasil netral agar tidak membocorkan email yang terdaftar
      if (view === 'reset' && err?.code === 'auth/user-not-found') { h.done(form); }
      else showFormError(form, friendlyError(err));
      setLoading(btn, false);
    }
  });
  form.elements[view === 'register' ? 'name' : 'email'].focus();
}
