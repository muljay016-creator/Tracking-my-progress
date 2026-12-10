// Aksi lintas-halaman (menu pengguna, Pengaturan): keluar & hapus data offline.
import { confirmDialog } from './components/modal.js';
import { toast } from './components/toast.js';
import { appStore } from './store.js';
import { logoutAccount, friendlyError } from './services/auth-service.js';
import { flushPending, clearLocalCache } from './firebase/firestore.js';
import { cacheMode } from './utils/device.js';
import { t } from './i18n/id.js';

const unsynced = () => { const s = appStore.get(); return s.pending + (s.startupPending ? 1 : 0); };

// Beri kesempatan sinkron (maks. 5 detik) sebelum data lokal dihapus.
async function settle(ms = 5000) {
  if (!navigator.onLine) return false;
  try { await Promise.race([flushPending(), new Promise((_, rej) => setTimeout(rej, ms))]); return true; } catch { return false; }
}

// Cache lokal harus dihapus SETELAH terminate(); instance Firestore tidak bisa dipakai lagi → muat ulang halaman.
async function wipeAndReload(hash) {
  const r = await clearLocalCache();
  if (!r.ok) sessionStorage.setItem('lt.notice', 'Data lokal belum dapat dihapus karena tab lain masih terbuka. Tutup tab lain lalu muat ulang halaman.');
  if (hash) location.hash = hash;
  location.reload();
}

export async function requestLogout() {
  const n = unsynced(), offline = !navigator.onLine;
  const message = n
    ? `Ada perubahan yang belum tersinkron ke server${offline ? ' (Anda sedang offline)' : ''}. Jika Anda keluar sekarang, perubahan itu dapat hilang.`
    : cacheMode === 'persistent' ? 'Anda perlu masuk lagi untuk mengakses data. Data yang tersimpan di perangkat ini untuk akses offline akan dihapus.' : t('settings.logoutText');
  const ok = await confirmDialog({ title: t('settings.logoutTitle'), message, confirmLabel: n ? 'Tetap keluar' : t('settings.logout'), cancelLabel: t('common.cancel'), variant: 'danger' });
  if (!ok) return;
  if (n && !offline) await settle();
  try { await logoutAccount(); } catch (e) { toast({ title: friendlyError(e), type: 'error' }); return; }
  await wipeAndReload('#/login');
}

export async function requestWipeLocal() {
  const n = unsynced();
  const ok = await confirmDialog({
    title: 'Hapus data offline di perangkat ini?',
    message: `Salinan data lokal akan dihapus dan halaman dimuat ulang; data Anda di server tidak berubah, tetapi akan dimuat ulang dari server (memakai kuota baca).${n ? ' Ada perubahan yang belum tersinkron dan dapat hilang.' : ''}`,
    confirmLabel: n ? 'Tetap hapus' : 'Hapus data offline', cancelLabel: 'Batal', variant: 'danger'
  });
  if (!ok) return;
  if (n) await settle();
  await wipeAndReload(null);
}
