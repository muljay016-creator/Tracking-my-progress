// Status jaringan & sinkronisasi → appStore { online, pending, startupPending }.
//  pending         = penulisan sesi ini yang belum dikonfirmasi server.
//  startupPending  = ada penulisan sisa sesi sebelumnya (tersimpan di perangkat) yang belum tersinkron.
import { appStore } from '../store.js';
import { pendingWrites, subscribePending, flushPending, setWriteFailureHandler } from '../firebase/firestore.js';
import { toast } from '../components/toast.js';
import { friendlyError } from './auth-service.js';

let started = false, wasPending = false;

export function initSyncStatus() {
  if (started) return;
  started = true;
  const update = () => {
    const online = navigator.onLine, pending = pendingWrites();
    if (pending > 0) wasPending = true;
    if (pending === 0 && wasPending && online && !appStore.get().startupPending) { wasPending = false; toast({ title: 'Semua perubahan tersinkron', type: 'info', duration: 2500 }); }
    appStore.set({ online, pending });
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  subscribePending(update);
  setWriteFailureHandler(err => toast({ title: 'Perubahan gagal disimpan di server', message: friendlyError(err), type: 'error', duration: 9000 }));
  update();
}

// Dipanggil setelah login: apakah ada perubahan tersimpan lokal dari sesi lalu yang belum tersinkron?
export function checkStartupPending() {
  appStore.set({ startupPending: true });
  flushPending().then(() => { appStore.set({ startupPending: false }); if (wasPending && navigator.onLine) wasPending = false; })
    .catch(() => appStore.set({ startupPending: false }));
}
