// Panel "Aturan Aplikasi": mengatur perilaku aplikasi (disimpan di users/{uid}.appRules) tanpa mengubah kode.
// Panel dibangun otomatis dari js/config/rules-schema.js. Tidak mengubah Security Rules Firebase (itu hidup di server).
import { pageHeader } from '../components/ui.js';
import { confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { appStore } from '../store.js';
import { GROUPS, RULES } from '../config/rules-schema.js';
import { DEFS, getAllRules } from '../utils/rules.js';
import { saveRule, resetRule, resetAllRules, importRules, exportRules } from '../services/rules-service.js';
import { friendlyError } from '../services/auth-service.js';
import { playEnter } from '../utils/fx.js';

const valueOf = d => (d.store === 'prefs' ? (appStore.get().prefs?.[d.key] ?? d.default) : getAllRules()[d.key]);
const same = (a, b) => String(a) === String(b);

function control(d, v) {
  const id = `r-${d.key}`;
  if (d.type === 'bool') return `<label class="switch"><input type="checkbox" id="${id}" role="switch" ${v ? 'checked' : ''} aria-label="${esc(d.label)}"><span></span></label>`;
  if (d.type === 'select') return `<select class="input rule-sel" id="${id}" aria-label="${esc(d.label)}">${d.options.map(([o, l]) => `<option value="${esc(o)}" ${same(o, v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<input class="input rule-num" id="${id}" type="number" inputmode="numeric" min="${d.min}" max="${d.max}" step="${d.step || 1}" value="${esc(v)}" aria-label="${esc(d.label)}">${d.unit ? `<span class="muted small">${esc(d.unit)}</span>` : ''}`;
}
const defLabel = d => (d.type === 'bool' ? (d.default ? 'Aktif' : 'Nonaktif') : d.type === 'select' ? d.options.find(([o]) => same(o, d.default))?.[1] : `${d.default}${d.unit ? ' ' + d.unit : ''}`);

export function render(el) {
  const profileOk = !!appStore.get().profile;
  el.innerHTML = pageHeader({ title: 'Aturan Aplikasi', subtitle: 'Atur perilaku aplikasi sesuai cara Anda bekerja, tanpa mengubah kode.' }) + `
    <section class="card notice-card"><i data-lucide="info"></i><p class="small">Aturan di sini berlaku untuk <b>akun Anda</b> dan tersimpan di Firestore. Batas keamanan data (mis. panjang maksimum teks, siapa yang boleh membaca data)
      dijaga oleh <b>Security Rules Firebase</b> di server dan tidak dapat diubah dari halaman ini.</p></section>
    ${profileOk ? '' : '<div class="notice" role="alert" style="margin-bottom:16px">Profil belum dapat dimuat, jadi perubahan aturan dinonaktifkan sementara.</div>'}
    <div class="row rules-bar"><label class="search search-lite"><i data-lucide="search"></i><input id="rule-q" type="search" placeholder="Cari aturan…" aria-label="Cari aturan"></label>
      <button type="button" class="btn btn-secondary" id="rules-export">Ekspor JSON</button>
      <button type="button" class="btn btn-secondary" id="rules-import">Impor JSON</button>
      <button type="button" class="btn btn-danger" id="rules-reset" ${profileOk ? '' : 'disabled'}>Kembalikan semua ke bawaan</button>
      <input type="file" id="rules-file" accept="application/json,.json" hidden></div>
    <div id="rules-root" class="stack"></div>`;
  const root = el.querySelector('#rules-root');

  function draw() {
    root.innerHTML = GROUPS.map(([gid, title, desc]) => {
      const rows = RULES.filter(r => r.group === gid).map(d => {
        const v = valueOf(d), mod = !same(v, d.default);
        return `<div class="rule" data-key="${d.key}" data-text="${esc((d.label + ' ' + d.help).toLowerCase())}">
          <div class="rule-text"><label for="r-${d.key}"><b>${esc(d.label)}</b></label><p class="muted small">${esc(d.help)}</p>
            ${d.reload ? '<p class="small k-warn">Berlaku setelah halaman dimuat ulang.</p>' : ''}<span class="field-error" data-rerr role="alert"></span></div>
          <div class="rule-ctl">${control(d, v)}<span class="muted small rule-def">Bawaan: ${esc(defLabel(d))}</span>
            <button type="button" class="icon-btn" data-reset aria-label="Kembalikan ${esc(d.label)} ke bawaan" ${mod ? '' : 'hidden'}><i data-lucide="rotate-ccw"></i></button></div></div>`;
      }).join('');
      return `<section class="card rule-group" data-group="${gid}"><h2 class="card-title">${esc(title)}</h2><p class="muted small" style="margin-bottom:4px">${esc(desc)}</p>${rows}</section>`;
    }).join('');
    refreshIcons();
    playEnter();
  }

  const rowOf = k => root.querySelector(`.rule[data-key="${k}"]`);
  const setErr = (k, msg) => { const r = rowOf(k); if (r) r.querySelector('[data-rerr]').textContent = msg || ''; };
  const syncRow = k => {
    const d = DEFS.get(k), r = rowOf(k), v = valueOf(d), c = r.querySelector('input,select');
    if (c.type === 'checkbox') c.checked = !!v; else c.value = String(v);
    r.querySelector('[data-reset]').hidden = same(v, d.default);
  };

  root.addEventListener('change', async e => {
    const row = e.target.closest('.rule'); if (!row) return;
    const k = row.dataset.key, d = DEFS.get(k), raw = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setErr(k, '');
    try { await saveRule(k, raw); syncRow(k); toast({ title: 'Aturan disimpan', message: d.label, duration: 1800 }); }
    catch (err) {
      if (err.errors) { Object.entries(err.errors).forEach(([key, m]) => setErr(rowOf(key) ? key : k, m)); }
      else { console.error(err); toast({ title: friendlyError(err), type: 'error' }); }
      syncRow(k);
    }
  });

  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-reset]'); if (!b) return;
    const k = b.closest('.rule').dataset.key;
    try { await resetRule(k); syncRow(k); setErr(k, ''); toast({ title: 'Dikembalikan ke bawaan', message: DEFS.get(k).label, duration: 1800 }); }
    catch (err) { console.error(err); toast({ title: friendlyError(err), type: 'error' }); }
  });

  el.querySelector('#rule-q').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    root.querySelectorAll('.rule').forEach(r => { r.hidden = !!q && !r.dataset.text.includes(q); });
    root.querySelectorAll('.rule-group').forEach(g => { g.hidden = ![...g.querySelectorAll('.rule')].some(r => !r.hidden); });
  });

  el.querySelector('#rules-export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(exportRules(), null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'aturan-learning-tracker.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  el.querySelector('#rules-import').addEventListener('click', () => el.querySelector('#rules-file').click());
  el.querySelector('#rules-file').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const res = await importRules(JSON.parse(await f.text()));
      draw();
      toast({ title: `${res.applied} aturan diimpor`, message: res.skipped.length ? `Dilewati (tidak valid): ${res.skipped.slice(0, 4).join(', ')}${res.skipped.length > 4 ? '…' : ''}` : '', type: res.skipped.length ? 'info' : 'success', duration: 6000 });
    } catch (err) { if (!(err instanceof SyntaxError)) console.error(err); toast({ title: err.errors?.file || (err instanceof SyntaxError ? 'File bukan JSON yang valid.' : friendlyError(err)), type: 'error' }); }
  });
  el.querySelector('#rules-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Kembalikan semua aturan?', message: 'Seluruh aturan akan kembali ke nilai bawaan. Data Anda (tugas, target, dll.) tidak berubah.', confirmLabel: 'Kembalikan semua', cancelLabel: 'Batal', variant: 'danger' });
    if (!ok) return;
    try { await resetAllRules(); draw(); toast({ title: 'Semua aturan dikembalikan ke bawaan', duration: 2500 }); }
    catch (err) { console.error(err); toast({ title: friendlyError(err), type: 'error' }); }
  });
  draw();
}
