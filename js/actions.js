// Aksi lintas-halaman (dipakai menu pengguna & Pengaturan).
import { confirmDialog } from './components/modal.js';
import { toast } from './components/toast.js';
import { logoutAccount, friendlyError } from './services/auth-service.js';
import { t } from './i18n/id.js';

export async function requestLogout() {
  const ok = await confirmDialog({
    title: t('settings.logoutTitle'), message: t('settings.logoutText'),
    confirmLabel: t('settings.logout'), cancelLabel: t('common.cancel'), variant: 'danger'
  });
  if (!ok) return;
  try { await logoutAccount(); } catch (e) { toast({ title: friendlyError(e), type: 'error' }); }
}
