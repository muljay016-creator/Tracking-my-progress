// PWA: pendaftaran Service Worker, pemberitahuan versi baru, dan pemasangan ("Add to Home Screen").
import { toast } from './components/toast.js';

let deferred = null;
const subs = new Set();
const emit = () => subs.forEach(fn => fn());
export const subscribePwa = fn => { subs.add(fn); return () => subs.delete(fn); };

export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const canInstall = () => !!deferred;
export const swState = () => ({ supported: 'serviceWorker' in navigator, controlled: !!navigator.serviceWorker?.controller });

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; emit(); });
window.addEventListener('appinstalled', () => { deferred = null; emit(); toast({ title: 'Aplikasi terpasang', message: 'Buka dari layar utama atau menu aplikasi.', duration: 4000 }); });

export async function promptInstall() {
  if (!deferred) return 'unavailable';
  deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; emit();
  return outcome;
}

let updateNoticeOpen = false;

const offerReload = (onAction, message = 'Muat ulang untuk memakai pembaruan.') => {
  if (updateNoticeOpen) return;

  updateNoticeOpen = true;

  toast({
    title: 'Versi baru tersedia',
    message,
    actionLabel: 'Muat ulang',
    onAction: () => {
      updateNoticeOpen = false;
      onAction?.();
    },
    duration: 0
  });
};

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  if (!(location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) return null;   // SW hanya di HTTPS/localhost
  const hadController = !!navigator.serviceWorker.controller;
  try {
    const reg = await navigator.serviceWorker.register('service-worker.js');
    const waitingUpdate = w => offerReload(() => w.postMessage({ type: 'SKIP_WAITING' }));
    if (reg.waiting && hadController) waitingUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) waitingUpdate(w); });
    });
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.type === 'ASSETS_UPDATED') offerReload(() => location.reload()); });
    return reg;
  } catch (e) { console.warn('Service Worker tidak terdaftar:', e); return null; }
}
