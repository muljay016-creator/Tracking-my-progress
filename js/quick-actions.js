// Pembuatan cepat (menu "Buat", palet perintah). Modul form dimuat saat dibutuhkan agar muat awal tetap ringan.
export async function quickCreate(kind) {
  if (kind === 'task') return (await import('./modules/task-actions.js')).openNewTask();
  if (kind === 'goal') return (await import('./modules/goal-form.js')).openGoalForm();
  if (kind === 'habit') return (await import('./modules/habit-form.js')).openHabitForm();
  if (kind === 'project') return (await import('./modules/project-form.js')).openProjectForm();
}
export async function openDetail(kind, id) {
  if (kind === 'task') return (await import('./modules/task-detail.js')).openTaskDetail(id);
  if (kind === 'goal') return (await import('./modules/goal-detail.js')).openGoalDetail(id);
  if (kind === 'project') return (await import('./modules/project-detail.js')).openProjectDetail(id);
}
