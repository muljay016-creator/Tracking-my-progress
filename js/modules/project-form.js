// Form buat/ubah proyek.
import { openModal, confirmDiscard } from '../components/modal.js';
import { field, selectField, textareaField, clearErrors, showErrors, showFormError, setLoading } from '../components/form.js';
import { esc } from '../utils/helpers.js';
import { getRule } from '../utils/rules.js';
import { validateProjectInput } from '../utils/validation.js';
import { friendlyError } from '../services/auth-service.js';
import { createProject, updateProject } from '../services/project-service.js';
import { getCategories, categoryById } from '../services/category-service.js';
import { PROJECT_STATUS_LABEL } from './project-ui.js';

export function openProjectForm({ project = null, onSaved } = {}) {
  const edit = !!project;
  const init = { title: project?.title || '', description: project?.description || '', categoryId: project?.categoryId || '', status: project?.status || getRule('projectDefaultStatus'),
    startKey: project?.startKey || '', deadlineKey: project?.deadlineKey || '' };
  let saved = false;
  const m = openModal({
    title: edit ? 'Ubah proyek' : 'Proyek baru', subtitle: 'Beri setiap ide jalur yang jelas dari awal sampai selesai.',
    body: `<form id="project-form" class="stack" style="gap:16px" novalidate>
      <div class="form-error" data-form-error role="alert" hidden></div>
      ${field({ id: 'pf-title', name: 'title', label: 'Nama proyek *', placeholder: 'mis. Situs portofolio', value: init.title, maxlength: 200 })}
      ${textareaField({ id: 'pf-desc', name: 'description', label: 'Deskripsi', value: init.description, rows: 2 })}
      <div class="form-grid">
        ${selectField({ id: 'pf-cat', name: 'categoryId', label: 'Kategori', options: `<option value="">Tanpa kategori</option>${getCategories().map(c => `<option value="${esc(c.id)}" ${c.id === init.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}` })}
        ${selectField({ id: 'pf-status', name: 'status', label: 'Status', options: Object.entries(PROJECT_STATUS_LABEL).map(([v, l]) => `<option value="${v}" ${v === init.status ? 'selected' : ''}>${l}</option>`).join('') })}
        ${field({ id: 'pf-start', name: 'startKey', label: 'Mulai (opsional)', type: 'date', value: init.startKey })}
        ${field({ id: 'pf-end', name: 'deadlineKey', label: 'Tenggat (opsional)', type: 'date', value: init.deadlineKey })}
      </div></form>`,
    footer: `<button type="button" class="btn btn-secondary" data-cancel>Batal</button>
             <button type="submit" form="project-form" class="btn btn-primary" data-save>${edit ? 'Simpan perubahan' : 'Buat proyek'}</button>`,
    beforeClose: async () => saved || JSON.stringify(read()) === initial || (await confirmDiscard())
  });
  const form = m.el.querySelector('#project-form');
  const read = () => { const f = form.elements; return { title: f.title.value, description: f.description.value, categoryId: f.categoryId.value, status: f.status.value, startKey: f.startKey.value, deadlineKey: f.deadlineKey.value }; };
  const initial = JSON.stringify(read());
  m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
  form.addEventListener('submit', async e => {
    e.preventDefault(); clearErrors(form);
    const v = read(), errs = validateProjectInput(v);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    const btn = m.el.querySelector('[data-save]'); setLoading(btn, true);
    try {
      const o = { categoryExists: id => !!categoryById(id) };
      const id = edit ? (await updateProject(project, v, o), project.id) : await createProject(v, o);
      saved = true; m.close(true); onSaved?.(id);
    } catch (err) {
      if (err.errors) showErrors(form, err.errors); else { console.error(err); showFormError(form, friendlyError(err)); }
      setLoading(btn, false);
    }
  });
  form.elements.title.focus();
  return m;
}
