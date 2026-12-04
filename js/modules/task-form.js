// Form buat/ubah tugas (modal di desktop, bottom sheet di mobile). Berhenti-tanpa-simpan → konfirmasi.
import { openModal, confirmDiscard } from '../components/modal.js';
import { field, selectField, textareaField, clearErrors, showErrors, showFormError, setLoading } from '../components/form.js';
import { esc } from '../utils/helpers.js';
import { getRule } from '../utils/rules.js';
import { timeLabel, getTimeZone } from '../utils/date.js';
import { validateTaskInput } from '../utils/validation.js';
import { friendlyError } from '../services/auth-service.js';
import { createTask, updateTask } from '../services/task-service.js';
import { getCategories, categoryById, subscribeCategories } from '../services/category-service.js';
import { getGoals, goalById } from '../services/goal-service.js';
import { getProjects, projectById } from '../services/project-service.js';
import { openCategoryManager } from './categories.js';
import { goalOptionLabel } from './goal-ui.js';
import { STATUS_LABEL, PRIORITY_LABEL } from './task-ui.js';

const opts = (map, sel) => Object.entries(map).map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');

export function openTaskForm({ task = null, defaults = {}, onSaved } = {}) {
  const edit = !!task;
  const init = {
    title: task?.title || '', description: task?.description || '', categoryId: task?.categoryId || '', goalId: task?.goalId || defaults.goalId || '', projectId: task?.projectId || defaults.projectId || '',
    priority: task?.priority || getRule('defaultPriority'), dueDate: task?.dueDateKey || defaults.dueDate || '',
    dueTime: task?.hasDueTime && task.dueAt ? timeLabel(task.dueAt, getTimeZone()) : (defaults.dueTime || ''),
    endTime: task?.scheduledEnd ? timeLabel(task.scheduledEnd, getTimeZone()) : '', status: task?.status || 'todo',
    estimatedMinutes: task?.estimatedMinutes ?? '', actualMinutes: task?.actualMinutes ?? '', notes: task?.notes || ''
  };
  let prevCat = init.categoryId, saved = false, unsub = null;
  const catOptions = sel => `<option value="">Tanpa kategori</option>${getCategories().map(c =>
    `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new">+ Buat kategori…</option>`;
  // Hanya target berbasis tugas yang aktif (plus target yang sudah tertaut pada tugas ini) yang bisa dipilih
  const goalOptions = sel => `<option value="">Tanpa target</option>${getGoals()
    .filter(g => (g.mode === 'tasks' && g.status === 'active') || g.id === sel)
    .sort((a, b) => a.startKey.localeCompare(b.startKey))
    .map(g => `<option value="${esc(g.id)}" ${g.id === sel ? 'selected' : ''}>${goalOptionLabel(g)}</option>`).join('')}`;
  const projectOptions = sel => `<option value="">Tanpa proyek</option>${getProjects()
    .filter(p => p.status !== 'completed' || p.id === sel)
    .sort((a, b) => a.title.localeCompare(b.title, 'id'))
    .map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}`;
  const hasExtra = init.estimatedMinutes !== '' || init.actualMinutes !== '' || init.notes;

  const m = openModal({
    title: edit ? 'Ubah tugas' : 'Buat tugas', subtitle: edit ? 'Jaga langkah berikutnya tetap jelas.' : 'Satu langkah jelas menuju target Anda.',
    body: `<form id="task-form" class="stack" style="gap:16px" novalidate>
      <div class="form-error" data-form-error role="alert" hidden></div>
      ${field({ id: 'tf-title', name: 'title', label: 'Nama tugas *', placeholder: 'mis. Selesaikan modul React hooks', value: init.title, maxlength: 200 })}
      ${textareaField({ id: 'tf-desc', name: 'description', label: 'Deskripsi', value: init.description, placeholder: 'Tambahkan konteks, tautan, atau daftar langkah…' })}
      <div class="form-grid">
        ${selectField({ id: 'tf-cat', name: 'categoryId', label: 'Kategori', options: catOptions(init.categoryId) })}
        ${selectField({ id: 'tf-prio', name: 'priority', label: 'Prioritas', options: opts(PRIORITY_LABEL, init.priority) })}
        ${field({ id: 'tf-date', name: 'dueDate', label: 'Tanggal tenggat', type: 'date', value: init.dueDate })}
        ${field({ id: 'tf-time', name: 'dueTime', label: 'Waktu (opsional)', type: 'time', value: init.dueTime })}
        ${field({ id: 'tf-end', name: 'endTime', label: 'Waktu selesai (opsional)', type: 'time', value: init.endTime })}
        <div></div>
        ${selectField({ id: 'tf-goal', name: 'goalId', label: 'Tautkan ke target', options: goalOptions(init.goalId) })}
        ${selectField({ id: 'tf-proj', name: 'projectId', label: 'Tautkan ke proyek', options: projectOptions(init.projectId) })}
        ${edit ? selectField({ id: 'tf-status', name: 'status', label: 'Status', options: opts(STATUS_LABEL, init.status) }) : ''}
      </div>
      <details ${hasExtra ? 'open' : ''}><summary>Detail tambahan</summary>
        <div class="form-grid" style="margin-top:12px">
          ${field({ id: 'tf-est', name: 'estimatedMinutes', label: 'Estimasi (menit)', value: init.estimatedMinutes, extra: 'inputmode="numeric"' })}
          ${edit ? field({ id: 'tf-act', name: 'actualMinutes', label: 'Waktu aktual (menit)', value: init.actualMinutes, extra: 'inputmode="numeric"' }) : ''}
          <div class="full">${textareaField({ id: 'tf-notes', name: 'notes', label: 'Catatan pengerjaan', value: init.notes })}</div>
        </div></details>
    </form>`,
    footer: `<button type="button" class="btn btn-secondary" data-cancel>Batal</button>
             <button type="submit" form="task-form" class="btn btn-primary" data-save>${edit ? 'Simpan perubahan' : 'Buat tugas'}</button>`,
    beforeClose: async () => saved || JSON.stringify(read()) === initial || (await confirmDiscard()),
    onClose: () => unsub?.()
  });
  const form = m.el.querySelector('#task-form');
  const sel = form.elements.categoryId;

  function read() {
    const f = form.elements;
    return {
      title: f.title.value, description: f.description.value, categoryId: f.categoryId.value === '__new' ? prevCat : f.categoryId.value, goalId: f.goalId.value, projectId: f.projectId.value, endTime: f.endTime.value,
      priority: f.priority.value, dueDate: f.dueDate.value, dueTime: f.dueTime.value, status: f.status?.value,
      estimatedMinutes: f.estimatedMinutes.value.trim(), actualMinutes: f.actualMinutes?.value.trim() ?? '', notes: f.notes.value
    };
  }
  const initial = JSON.stringify(read());
  // Error pada field di "Detail tambahan" harus terlihat: buka bagiannya sebelum menampilkan error
  const showAll = errs => {
    if (errs.estimatedMinutes || errs.actualMinutes || errs.notes) form.querySelector('details').open = true;
    showErrors(form, errs);
  };

  const populate = () => { sel.innerHTML = catOptions(prevCat); sel.value = categoryById(prevCat) ? prevCat : ''; };
  unsub = subscribeCategories(populate);
  sel.addEventListener('change', () => {
    if (sel.value === '__new') {
      sel.value = prevCat;
      openCategoryManager({ onCreated: id => { prevCat = id; populate(); } });
    } else prevCat = sel.value;
  });

  m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors(form);
    const v = read();
    const errs = validateTaskInput(v);
    if (Object.keys(errs).length) { showAll(errs); return; }
    const btn = m.el.querySelector('[data-save]');
    setLoading(btn, true);
    try {
      const o = { categoryExists: id => !!categoryById(id), goalExists: id => !!goalById(id), projectExists: id => !!projectById(id) };
      const id = edit ? (await updateTask(task, v, o), task.id) : await createTask(v, o);
      saved = true;
      m.close(true);
      onSaved?.(id, v);
    } catch (err) {
      if (err.errors) showAll(err.errors);
      else { console.error(err); showFormError(form, friendlyError(err)); }
      setLoading(btn, false);
    }
  });
  form.elements.title.focus();
  return m;
}
