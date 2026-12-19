// Aksi tugas yang dipakai lebih dari satu halaman (Tugas & Ringkasan).
import { toast } from '../components/toast.js';
import { friendlyError } from '../services/auth-service.js';
import { changeStatus, deleteTask, findTask, setActualMinutes, createTask } from '../services/task-service.js';
import { getRule } from '../utils/rules.js';
import { openModal } from '../components/modal.js';
import { burst, rectOf } from '../utils/fx.js';
import { field, clearErrors, showErrors, setLoading } from '../components/form.js';
import { openTaskForm } from './task-form.js';

export const openNewTask = (defaults = {}) => openTaskForm({
  defaults,
  onSaved: id => toast({
    title: 'Tugas dibuat', message: 'Langkah berikutnya siap Anda kerjakan.', actionLabel: 'Urungkan',
    onAction: async () => { const t = findTask(id); if (t) try { await deleteTask(t); } catch (e) { toast({ title: friendlyError(e), type: 'error' }); } }
  })
});

// Centang: selesai ⇄ belum mulai. Selesai menampilkan toast dengan Urungkan.
export async function toggleTask(task, anchor) {
  const pos = rectOf(anchor);      // ambil posisi sekarang: setelah menulis, daftar digambar ulang dan tombol ini terhapus
  const prev = task.status, next = prev === 'completed' ? 'todo' : 'completed';
  try {
    await changeStatus(task, next);
    if (next === 'completed') burst(pos);
    if (next === 'completed') toast({
      title: 'Tugas selesai', message: task.title, actionLabel: 'Urungkan',
      ...(task.actualMinutes == null ? { secondaryLabel: 'Catat waktu', onSecondary: () => openLogTime(findTask(task.id) || task) } : {}),
      onAction: () => { const cur = findTask(task.id); if (cur) changeStatus(cur, prev).catch(e => toast({ title: friendlyError(e), type: 'error' })); }
    });
  } catch (e) { console.error(e); toast({ title: friendlyError(e), type: 'error' }); }
}

// Isian cepat "berapa menit?" agar statistik waktu mudah terisi (tanpa membuka form Ubah tugas penuh)
export function openLogTime(task) {
  const m = openModal({
    title: 'Catat waktu', subtitle: task.title, size: 'sm',
    body: `<form id="log-form" class="stack" style="gap:12px" novalidate>
        ${field({ id: 'lt-min', name: 'actualMinutes', label: 'Berapa menit Anda mengerjakannya?', value: task.actualMinutes ?? '', extra: 'inputmode="numeric"' })}
        <div class="row" role="group" aria-label="Pilihan cepat">${[15, 30, 45, 60, 90, 120].map(n => `<button type="button" class="btn btn-secondary" style="height:36px;padding:0 12px" data-min="${n}">${n}</button>`).join('')}</div></form>`,
    footer: `<button type="button" class="btn btn-secondary" data-cancel>Batal</button><button type="submit" form="log-form" class="btn btn-primary" data-save>Simpan</button>`
  });
  const form = m.el.querySelector('#log-form');
  m.el.querySelector('[data-cancel]').addEventListener('click', () => m.close());
  form.addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (b) form.elements.actualMinutes.value = b.dataset.min; });
  form.addEventListener('submit', async e => {
    e.preventDefault(); clearErrors(form);
    const v = form.elements.actualMinutes.value.trim();
    if (!/^\d+$/.test(v) || Number(v) > 100000) { showErrors(form, { actualMinutes: 'Isi bilangan bulat 0–100000.' }); return; }
    const btn = m.el.querySelector('[data-save]'); setLoading(btn, true);
    try { await setActualMinutes(task, Number(v)); m.close(true); toast({ title: 'Waktu dicatat', message: `${v} menit`, duration: 2500 }); }
    catch (err) { console.error(err); toast({ title: friendlyError(err), type: 'error' }); setLoading(btn, false); }
  });
  form.elements.actualMinutes.focus();
  return m;
}

// Tambah cepat: hanya judul (+ tenggat hari ini bila diminta). Selebihnya memakai nilai bawaan dari Aturan.
export async function quickAddTask(title, dueDate = '') {
  const id = await createTask({ title, description: '', categoryId: '', priority: getRule('defaultPriority'), dueDate, dueTime: '', endTime: '', estimatedMinutes: '', notes: '', goalId: '', projectId: '' });
  toast({
    title: 'Tugas ditambahkan', message: title, actionLabel: 'Urungkan',
    onAction: async () => { const t = findTask(id); if (t) try { await deleteTask(t); } catch (e) { toast({ title: friendlyError(e), type: 'error' }); } }
  });
  return id;
}
