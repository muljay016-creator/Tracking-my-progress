// Form buat/ubah goal. Aturan hierarki: induk harus periode lebih besar; rentang di luar induk hanya peringatan.
import { openModal, confirmDiscard } from '../components/modal.js';
import { field, selectField, textareaField, clearErrors, showErrors, showFormError, setLoading } from '../components/form.js';
import { esc } from '../utils/helpers.js';
import { defaultRange, rangeLabel } from '../utils/date.js';
import { appStore } from '../store.js';
import { getRule } from '../utils/rules.js';
import { PERIOD_RANK, validateGoalInput } from '../utils/validation.js';
import { friendlyError } from '../services/auth-service.js';
import { getGoals, goalById, createGoal, updateGoal } from '../services/goal-service.js';
import { getTasksOfGoal } from '../services/task-service.js';
import { PERIOD_LABEL, MODE_LABEL, GOAL_STATUS_LABEL, goalOptionLabel } from './goal-ui.js';

const opts = (map, sel) => Object.entries(map).map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');

export function openGoalForm({ goal = null, defaults = {}, onSaved } = {}) {
  const edit = !!goal;
  const weekStart = appStore.get().prefs?.weekStartsOn ?? 1;
  const period0 = goal?.periodType || defaults.periodType || getRule('goalDefaultPeriod');
  const [ds, de] = defaultRange(period0, undefined, weekStart);
  const init = {
    title: goal?.title || '', description: goal?.description || '', periodType: period0,
    parentGoalId: goal?.parentGoalId || defaults.parentGoalId || '', startKey: goal?.startKey || ds, endKey: goal?.endKey || de,
    mode: goal?.mode || 'tasks', target: goal?.target ?? '', current: goal?.current ?? 0, unit: goal?.unit || '',
    pinned: !!goal?.pinned, status: goal?.status || 'active'
  };
  let lastPeriod = period0, saved = false;

  const parentOptions = (period, sel) => {
    const eligible = getGoals().filter(g => g.id !== goal?.id && g.status !== 'archived' && PERIOD_RANK[g.periodType] > PERIOD_RANK[period])
      .sort((a, b) => PERIOD_RANK[a.periodType] - PERIOD_RANK[b.periodType] || a.startKey.localeCompare(b.startKey));
    return `<option value="">Tanpa induk</option>${eligible.map(g => `<option value="${esc(g.id)}" ${g.id === sel ? 'selected' : ''}>${goalOptionLabel(g)}</option>`).join('')}`;
  };

  const m = openModal({
    title: edit ? 'Ubah target' : 'Buat target', subtitle: edit ? 'Jaga arah Anda tetap jelas.' : 'Hubungkan usaha hari ini dengan gambaran besar.',
    body: `<form id="goal-form" class="stack" style="gap:16px" novalidate>
      <div class="form-error" data-form-error role="alert" hidden></div>
      ${field({ id: 'gf-title', name: 'title', label: 'Judul target *', placeholder: 'mis. Menjadi product builder yang percaya diri', value: init.title, maxlength: 200 })}
      ${textareaField({ id: 'gf-desc', name: 'description', label: 'Deskripsi', value: init.description, placeholder: 'Mengapa target ini penting?' })}
      <div class="form-grid">
        ${selectField({ id: 'gf-period', name: 'periodType', label: 'Periode', options: opts(PERIOD_LABEL, init.periodType) })}
        ${selectField({ id: 'gf-parent', name: 'parentGoalId', label: 'Target induk', options: parentOptions(init.periodType, init.parentGoalId) })}
        ${field({ id: 'gf-start', name: 'startKey', label: 'Mulai', type: 'date', value: init.startKey })}
        ${field({ id: 'gf-end', name: 'endKey', label: 'Selesai', type: 'date', value: init.endKey })}
        <div class="full notice" id="gf-warn" role="status" hidden></div>
        <div class="full">${selectField({ id: 'gf-mode', name: 'mode', label: 'Cara mengukur progres', options: opts(MODE_LABEL, init.mode) })}</div>
        <div class="full form-grid" id="gf-manual" ${init.mode === 'manual' ? '' : 'hidden'} style="padding:0">
          ${field({ id: 'gf-target', name: 'target', label: 'Target (angka)', value: init.target, extra: 'inputmode="decimal"' })}
          ${field({ id: 'gf-current', name: 'current', label: 'Capaian saat ini', value: init.current, extra: 'inputmode="decimal"' })}
          ${field({ id: 'gf-unit', name: 'unit', label: 'Satuan (opsional)', value: init.unit, placeholder: 'mis. buku, jam', maxlength: 20 })}
        </div>
        ${edit ? selectField({ id: 'gf-status', name: 'status', label: 'Status', options: opts(GOAL_STATUS_LABEL, init.status) }) : ''}
        <div class="full" id="gf-pin-wrap" ${init.periodType === 'yearly' ? '' : 'hidden'}>
          <label class="check"><input type="checkbox" name="pinned" ${init.pinned ? 'checked' : ''}> Jadikan North Star (arah utama Anda)</label>
          <span class="field-error" data-err="pinned" role="alert"></span></div>
      </div>
    </form>`,
    footer: `<button type="button" class="btn btn-secondary" data-cancel>Batal</button>
             <button type="submit" form="goal-form" class="btn btn-primary" data-save>${edit ? 'Simpan perubahan' : 'Buat target'}</button>`,
    beforeClose: async () => saved || JSON.stringify(read()) === initial || (await confirmDiscard())
  });
  const form = m.el.querySelector('#goal-form');
  const $ = id => m.el.querySelector(id);

  function read() {
    const f = form.elements;
    return {
      title: f.title.value, description: f.description.value, periodType: f.periodType.value, parentGoalId: f.parentGoalId.value,
      startKey: f.startKey.value, endKey: f.endKey.value, mode: f.mode.value, target: f.target.value.trim(), current: f.current.value.trim(),
      unit: f.unit.value, pinned: f.pinned.checked, status: f.status?.value
    };
  }
  const initial = JSON.stringify(read());

  function refreshDerived() {
    const v = read();
    $('#gf-manual').hidden = v.mode !== 'manual';
    $('#gf-pin-wrap').hidden = v.periodType !== 'yearly';
    const p = goalById(v.parentGoalId);
    const warn = $('#gf-warn');
    const outside = getRule('warnOutsideParent') && p && v.startKey && v.endKey && (v.startKey < p.startKey || v.endKey > p.endKey);
    warn.hidden = !outside;
    if (outside) warn.textContent = `Rentang tanggal berada di luar rentang target induk (${rangeLabel(p)}). Tetap boleh disimpan.`;
  }

  form.elements.periodType.addEventListener('change', () => {
    const f = form.elements, np = f.periodType.value;
    const [os, oe] = defaultRange(lastPeriod, undefined, weekStart);
    if (f.startKey.value === os && f.endKey.value === oe) {           // tanggal belum diubah pengguna → ikut periode baru
      [f.startKey.value, f.endKey.value] = defaultRange(np, undefined, weekStart);
    }
    f.parentGoalId.innerHTML = parentOptions(np, f.parentGoalId.value);
    if (np !== 'yearly') f.pinned.checked = false;
    lastPeriod = np;
    refreshDerived();
  });
  ['parentGoalId', 'startKey', 'endKey', 'mode'].forEach(n => form.elements[n].addEventListener('change', refreshDerived));
  refreshDerived();

  m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    const v = read();
    const errs = validateGoalInput(v, getGoals(), goal?.id, { taskCount: goal ? getTasksOfGoal(goal.id).length : 0 });
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    const btn = m.el.querySelector('[data-save]');
    setLoading(btn, true);
    try {
      const id = edit ? (await updateGoal(goal, v), goal.id) : await createGoal(v);
      saved = true; m.close(true); onSaved?.(id, v);
    } catch (err) {
      if (err.errors) showErrors(form, err.errors);
      else { console.error(err); showFormError(form, friendlyError(err)); }
      setLoading(btn, false);
    }
  });
  form.elements.title.focus();
  return m;
}
