// Form buat/ubah kebiasaan (jadwal: setiap hari / hari tertentu / N kali seminggu).
import { openModal, confirmDiscard, confirmDialog } from '../components/modal.js';
import { field, selectField, textareaField, clearErrors, showErrors, showFormError, setLoading } from '../components/form.js';
import { toast } from '../components/toast.js';
import { esc } from '../utils/helpers.js';
import { getRule } from '../utils/rules.js';
import { validateHabitInput } from '../utils/validation.js';
import { friendlyError } from '../services/auth-service.js';
import { createHabit, updateHabit, deleteHabit } from '../services/habit-service.js';
import { getCategories, categoryById } from '../services/category-service.js';

export const DAY_ORDER = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab'], [0, 'Min']];
export const FREQ_LABEL = { daily: 'Setiap hari', weekdays: 'Hari tertentu', weekly: 'N kali seminggu' };
export const scheduleText = h => h.frequency === 'daily' ? 'Setiap hari'
  : h.frequency === 'weekly' ? `${h.targetCount}× per minggu`
  : DAY_ORDER.filter(([d]) => (h.days || []).includes(d)).map(([, l]) => l).join(', ');

export function openHabitForm({ habit = null, onSaved } = {}) {
  const edit = !!habit;
  const init = { title: habit?.title || '', description: habit?.description || '', categoryId: habit?.categoryId || '', frequency: habit?.frequency || getRule('habitDefaultFrequency'),
    days: habit?.days?.length ? habit.days : [1, 2, 3, 4, 5], targetCount: habit?.targetCount ?? getRule('habitDefaultTimes'), isActive: habit ? habit.isActive : true };
  let saved = false;
  const m = openModal({
    title: edit ? 'Ubah kebiasaan' : 'Kebiasaan baru', subtitle: 'Satu janji kecil kepada diri sendiri.',
    body: `<form id="habit-form" class="stack" style="gap:16px" novalidate>
      <div class="form-error" data-form-error role="alert" hidden></div>
      ${field({ id: 'hf-title', name: 'title', label: 'Nama kebiasaan *', placeholder: 'mis. Membaca 20 menit', value: init.title, maxlength: 120 })}
      ${textareaField({ id: 'hf-desc', name: 'description', label: 'Deskripsi', value: init.description, rows: 2 })}
      <div class="form-grid">
        ${selectField({ id: 'hf-cat', name: 'categoryId', label: 'Kategori', options: `<option value="">Tanpa kategori</option>${getCategories().map(c => `<option value="${esc(c.id)}" ${c.id === init.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}` })}
        ${selectField({ id: 'hf-freq', name: 'frequency', label: 'Frekuensi', options: Object.entries(FREQ_LABEL).map(([v, l]) => `<option value="${v}" ${v === init.frequency ? 'selected' : ''}>${l}</option>`).join('') })}
      </div>
      <div id="hf-days" ${init.frequency === 'weekdays' ? '' : 'hidden'}><p style="font-weight:500;font-size:13px;margin-bottom:8px">Hari</p>
        <div class="row" role="group" aria-label="Hari terjadwal">${DAY_ORDER.map(([d, l]) => `<label class="day-chip"><input type="checkbox" class="day-check" value="${d}" ${init.days.includes(d) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
        <span class="field-error" data-err="days" role="alert"></span></div>
      <div id="hf-times" ${init.frequency === 'weekly' ? '' : 'hidden'}>${field({ id: 'hf-n', name: 'targetCount', label: 'Berapa kali per minggu? (1–7)', value: init.targetCount, extra: 'inputmode="numeric"' })}</div>
      ${edit ? `<label class="check"><input type="checkbox" name="isActive" ${init.isActive ? 'checked' : ''}> Aktif (hilangkan centang untuk menjeda)</label>` : ''}
    </form>`,
    footer: `${edit ? '<button type="button" class="btn btn-danger" data-del>Hapus</button>' : ''}<button type="button" class="btn btn-secondary" data-cancel>Batal</button>
             <button type="submit" form="habit-form" class="btn btn-primary" data-save>${edit ? 'Simpan perubahan' : 'Buat kebiasaan'}</button>`,
    beforeClose: async () => saved || JSON.stringify(read()) === initial || (await confirmDiscard())
  });
  const form = m.el.querySelector('#habit-form');
  const read = () => {
    const f = form.elements;
    return { title: f.title.value, description: f.description.value, categoryId: f.categoryId.value, frequency: f.frequency.value,
      days: [...form.querySelectorAll('.day-check:checked')].map(i => Number(i.value)), targetCount: f.targetCount.value.trim(), isActive: f.isActive ? f.isActive.checked : true };
  };
  const initial = JSON.stringify(read());
  form.elements.frequency.addEventListener('change', () => {
    const fq = form.elements.frequency.value;
    m.el.querySelector('#hf-days').hidden = fq !== 'weekdays';
    m.el.querySelector('#hf-times').hidden = fq !== 'weekly';
  });
  m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
  m.el.querySelector('[data-del]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Hapus kebiasaan ini?', message: `“${habit.title}” dan seluruh riwayat centangnya akan dihapus permanen.`, confirmLabel: 'Hapus kebiasaan', cancelLabel: 'Simpan kebiasaan', variant: 'danger' });
    if (!ok) return;
    try { await deleteHabit(habit); saved = true; m.close(true); toast({ title: 'Kebiasaan dihapus', type: 'info', duration: 3000 }); }
    catch (e) { console.error(e); toast({ title: friendlyError(e), type: 'error' }); }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault(); clearErrors(form);
    const v = read(), errs = validateHabitInput(v);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    const btn = m.el.querySelector('[data-save]'); setLoading(btn, true);
    try {
      const o = { categoryExists: id => !!categoryById(id) };
      const id = edit ? (await updateHabit(habit, v, o), habit.id) : await createHabit(v, o);
      saved = true; m.close(true); onSaved?.(id);
    } catch (err) {
      if (err.errors) showErrors(form, err.errors); else { console.error(err); showFormError(form, friendlyError(err)); }
      setLoading(btn, false);
    }
  });
  form.elements.title.focus();
  return m;
}
