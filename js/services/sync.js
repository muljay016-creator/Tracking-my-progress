// Menyalakan/mematikan sinkronisasi data per pengguna dan memperbarui badge sidebar dari data nyata.
import { appStore } from '../store.js';
import { startTaskSync, stopTaskSync, subscribeTasks, getOpenTasks } from './task-service.js';
import { startCategorySync, stopCategorySync } from './category-service.js';
import { startGoalSync, stopGoalSync } from './goal-service.js';
import { startHabitSync, stopHabitSync } from './habit-service.js';
import { startProjectSync, stopProjectSync } from './project-service.js';

let off = null;

export function startSync(uid) {
  startTaskSync(uid);
  startCategorySync(uid);
  startGoalSync(uid);
  startHabitSync(uid);
  startProjectSync(uid);
  off?.();
  off = subscribeTasks(() => {
    const n = getOpenTasks().length;
    const badges = appStore.get().badges;
    if (badges.tasks !== n) appStore.set({ badges: { ...badges, tasks: n } });
  });
}

export function stopSync() {
  off?.(); off = null;
  stopTaskSync(); stopCategorySync(); stopGoalSync(); stopHabitSync(); stopProjectSync();
  appStore.set({ badges: {} });
}
