// Aksi tugas yang dipakai lebih dari satu halaman (Tugas & Ringkasan).
import { toast } from '../components/toast.js';
import { friendlyError } from '../services/auth-service.js';
import { changeStatus, deleteTask, findTask } from '../services/task-service.js';
import { openTaskForm } from './task-form.js';

export const openNewTask = (defaults = {}) => openTaskForm({
  defaults,
  onSaved: id => toast({
    title: 'Tugas dibuat', message: 'Langkah berikutnya siap Anda kerjakan.', actionLabel: 'Urungkan',
    onAction: async () => { const t = findTask(id); if (t) try { await deleteTask(t); } catch (e) { toast({ title: friendlyError(e), type: 'error' }); } }
  })
});

// Centang: selesai ⇄ belum mulai. Selesai menampilkan toast dengan Urungkan.
export async function toggleTask(task) {
  const prev = task.status, next = prev === 'completed' ? 'todo' : 'completed';
  try {
    await changeStatus(task, next);
    if (next === 'completed') toast({
      title: 'Tugas selesai', message: task.title, actionLabel: 'Urungkan',
      onAction: () => { const cur = findTask(task.id); if (cur) changeStatus(cur, prev).catch(e => toast({ title: friendlyError(e), type: 'error' })); }
    });
  } catch (e) { console.error(e); toast({ title: friendlyError(e), type: 'error' }); }
}
