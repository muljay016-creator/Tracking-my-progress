// Modal "Kelola kategori": tambah, ubah, hapus. Dipakai dari halaman Tugas dan form tugas.
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { showErrors, clearErrors } from '../components/form.js';
import { esc, refreshIcons } from '../utils/helpers.js';
import { validateCategory } from '../utils/validation.js';
import { friendlyError } from '../services/auth-service.js';
import {
  CATEGORY_COLORS, getCategories, subscribeCategories, createCategory, updateCategory,
  deleteCategory, countTasksInCategory, seedDefaultCategories
} from '../services/category-service.js';

const swatches = sel => CATEGORY_COLORS.map(c =>
  `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-pressed="${c === sel}" aria-label="Warna ${c}"></button>`).join('');

export function openCategoryManager({ onCreated, onClose } = {}) {
  let editingId = null, editColor = CATEGORY_COLORS[0], newColor = CATEGORY_COLORS[0], unsub = null;
  const m = openModal({
    title: 'Kelola kategori', subtitle: 'Satu daftar kategori untuk semua tugas Anda.',
    body: `<form id="cat-new" class="stack" style="gap:12px" novalidate>
        <div class="form-error" data-form-error role="alert" hidden></div>
        <div class="field"><label for="cat-name">Kategori baru</label>
          <div class="row" style="flex-wrap:nowrap"><input class="input" id="cat-name" name="name" maxlength="40" placeholder="mis. Bahasa" aria-describedby="cat-name-err">
          <button class="btn btn-primary" type="submit">Tambah</button></div>
          <span class="field-error" id="cat-name-err" data-err="name" role="alert"></span></div>
        <div class="swatches" id="sw-new">${swatches(newColor)}</div>
      </form><div id="cat-list" style="margin-top:16px"></div>`,
    footer: '<button type="button" class="btn btn-secondary" data-done data-autofocus>Selesai</button>',
    onClose: () => { unsub?.(); onClose?.(); }
  });
  const root = m.el;
  const list = root.querySelector('#cat-list');

  function drawList() {
    const cats = getCategories();
    if (!cats.length) {
      list.innerHTML = `<p class="muted">Belum ada kategori.</p><button type="button" class="btn btn-secondary" data-act="seed" style="margin-top:8px">Tambahkan kategori awal</button>`;
      return;
    }
    list.innerHTML = cats.map(c => c.id === editingId
      ? `<form class="cat-row cat-edit" data-id="${esc(c.id)}" novalidate>
           <div style="flex:1;min-width:0"><input class="input" name="name" value="${esc(c.name)}" maxlength="40" aria-label="Nama kategori" aria-describedby="ce-err">
           <span class="field-error" id="ce-err" data-err="name" role="alert"></span>
           <div class="swatches" style="margin-top:8px" data-edit-sw>${swatches(editColor)}</div></div>
           <button class="btn btn-primary" type="submit">Simpan</button><button type="button" class="btn btn-secondary" data-act="cancel">Batal</button></form>`
      : `<div class="cat-row" data-id="${esc(c.id)}"><i class="dot" style="background:${esc(c.color)}"></i><b style="flex:1;min-width:0">${esc(c.name)}</b>
           <button type="button" class="icon-btn" data-act="edit" aria-label="Ubah ${esc(c.name)}"><i data-lucide="pencil"></i></button>
           <button type="button" class="icon-btn" data-act="del" aria-label="Hapus ${esc(c.name)}"><i data-lucide="trash-2"></i></button></div>`).join('');
    refreshIcons();
  }
  drawList();
  unsub = subscribeCategories(drawList);

  const fail = (form, err) => {
    if (err.errors) showErrors(form, err.errors);
    else { console.error(err); toast({ title: friendlyError(err), type: 'error' }); }
  };

  root.addEventListener('click', async e => {
    const sw = e.target.closest('.swatch');
    if (sw) {
      const inEdit = sw.closest('[data-edit-sw]');
      if (inEdit) editColor = sw.dataset.color; else newColor = sw.dataset.color;
      sw.parentElement.querySelectorAll('.swatch').forEach(b => b.setAttribute('aria-pressed', String(b === sw)));
      return;
    }
    if (e.target.closest('[data-done]')) { m.close(); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const id = b.closest('[data-id]')?.dataset.id;
    const cat = getCategories().find(c => c.id === id);
    if (b.dataset.act === 'edit' && cat) { editingId = id; editColor = cat.color; drawList(); list.querySelector('input')?.focus(); }
    if (b.dataset.act === 'cancel') { editingId = null; drawList(); }
    if (b.dataset.act === 'seed') {
      b.disabled = true;
      try { await seedDefaultCategories(); } catch (err) { console.error(err); toast({ title: friendlyError(err), type: 'error' }); b.disabled = false; }
    }
    if (b.dataset.act === 'del' && cat) {
      let n = null;
      try { n = await countTasksInCategory(id); } catch { /* hitungan opsional */ }
      const ok = await confirmDialog({
        title: 'Hapus kategori ini?',
        message: `“${cat.name}” akan dihapus. ${n ? `${n} tugas akan menjadi “tanpa kategori” (tugasnya tidak ikut terhapus).` : 'Tugas tidak ikut terhapus.'}`,
        confirmLabel: 'Hapus kategori', cancelLabel: 'Simpan kategori', variant: 'danger'
      });
      if (!ok) return;
      try { await deleteCategory(id); toast({ title: 'Kategori dihapus', type: 'info', duration: 2500 }); }
      catch (err) { console.error(err); toast({ title: friendlyError(err), type: 'error' }); }
    }
  });

  root.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    clearErrors(form);
    const isNew = form.id === 'cat-new';
    const input = { name: form.elements.name.value, color: isNew ? newColor : editColor };
    const errs = validateCategory(input, getCategories(), isNew ? null : form.dataset.id);
    if (Object.keys(errs).length) { showErrors(form, errs); return; }
    try {
      if (isNew) {
        const id = await createCategory(input);
        form.reset(); form.elements.name.focus();
        onCreated?.(id);
        toast({ title: 'Kategori ditambahkan', duration: 2000 });
      } else {
        await updateCategory(form.dataset.id, input);
        editingId = null; drawList();
        toast({ title: 'Kategori diperbarui', duration: 2000 });
      }
    } catch (err) { fail(form, err); }
  });
  return m;
}
