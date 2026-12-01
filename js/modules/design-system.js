// Halaman pengembangan (#/design-system): memverifikasi komponen dasar. Tidak ada di menu.
import { pageHeader, badge, progressBar, emptyState, errorState, skeletonRows } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { openModal, confirmDelete, confirmDiscard } from '../components/modal.js';

export function render(el) {
  el.innerHTML = pageHeader({ title: 'Design system', subtitle: 'Komponen dasar dan keadaannya.' }) + `
  <div class="stack">
    <section class="card stack" style="gap:16px"><h2 class="card-title">Aksi</h2>
      <div class="row">
        <button class="btn btn-primary" data-demo="toast-ok">Buat tugas</button>
        <button class="btn btn-secondary" data-demo="toast-info">Lihat detail</button>
        <button class="btn btn-danger" data-demo="delete">Hapus tugas</button>
        <button class="btn btn-secondary" data-demo="toast-err">Toast error</button>
        <button class="btn btn-secondary" data-demo="modal">Buka modal / sheet</button>
        <button class="btn btn-secondary" data-demo="discard">Dialog keluar tanpa simpan</button>
      </div></section>
    <section class="card stack" style="gap:16px"><h2 class="card-title">Status &amp; prioritas</h2>
      <div class="row">${badge('Berjalan')}${badge('Selesai', 'success')}${badge('Tinggi', 'warning')}${badge('Terlambat', 'danger')}${badge('Belum mulai', 'neutral')}</div></section>
    <section class="card stack" style="gap:16px"><h2 class="card-title">Input</h2>
      <div class="field" style="max-width:360px"><label for="ds-in">Nama tugas</label><input id="ds-in" class="input" placeholder="mis. Selesaikan modul React"></div>
      <div class="field" style="max-width:360px"><label for="ds-in2">Dengan error</label><input id="ds-in2" class="input" aria-invalid="true" aria-describedby="ds-err"><span id="ds-err" class="field-error">Judul wajib diisi.</span></div></section>
    <section class="card stack" style="gap:12px;max-width:420px"><h2 class="card-title">Kartu progres</h2>
      <p class="muted">14 dari 21 hari selesai</p>${progressBar(67)}<p class="small" style="color:rgb(var(--c-primary-ink))">67% selesai</p>
      <p class="muted small">Tanpa aktivitas:</p>${progressBar(null)}</section>
    <div class="grid-cards">
      <section class="card">${emptyState({ title: 'Belum ada apa-apa.', message: 'Buat tugas pertama Anda untuk memulai.' })}</section>
      <section class="card"><h2 class="card-title">Memuat ruang kerja</h2>${skeletonRows(3)}</section>
      <section class="card">${errorState({ title: 'Tidak dapat menyinkronkan', message: 'Perubahan tersimpan di perangkat ini. Periksa koneksi Anda.' })}</section>
    </div>
    <section class="card card-hero"><p class="small" style="opacity:.8">Fokus harian</p><h2 style="font-size:24px;font-weight:600;margin:6px 0 12px">Sisakan ruang untuk hal baru.</h2>
      <div class="progress" style="background:rgb(255 255 255 / .2)"><i style="width:67%;background:#fff"></i></div></section>
  </div>`;

  const actions = {
    'toast-ok': () => toast({ title: 'Tugas dibuat', message: 'Langkah berikutnya siap Anda kerjakan.', actionLabel: 'Urungkan', onAction: () => toast({ title: 'Dibatalkan', type: 'info', duration: 2000 }) }),
    'toast-info': () => toast({ title: 'Informasi', message: 'Ini toast netral.', type: 'info' }),
    'toast-err': () => toast({ title: 'Gagal menyimpan', message: 'Periksa koneksi lalu coba lagi.', type: 'error' }),
    delete: async () => { const ok = await confirmDelete('Selesaikan modul React hooks'); toast({ title: ok ? 'Dihapus (simulasi)' : 'Dibatalkan', type: 'info', duration: 2000 }); },
    discard: async () => { const ok = await confirmDiscard(); toast({ title: ok ? 'Perubahan dibuang' : 'Lanjut mengedit', type: 'info', duration: 2000 }); },
    modal: () => openModal({
      title: 'Buat tugas', subtitle: 'Satu langkah jelas menuju target Anda.',
      body: '<div class="field"><label for="m-in">Nama tugas *</label><input id="m-in" class="input" placeholder="mis. Selesaikan modul React"></div>',
      footer: '<button type="button" class="btn btn-secondary" data-close-btn>Batal</button><button type="button" class="btn btn-primary" data-close-btn>Buat tugas</button>'
    })
  };
  const onClick = e => {
    const b = e.target.closest('[data-demo]');
    if (b) actions[b.dataset.demo]?.();
  };
  el.addEventListener('click', onClick);
  // tombol footer modal (demo) menutup modal
  const onModal = e => { if (e.target.closest('[data-close-btn]')) e.target.closest('.modal-backdrop')?.querySelector('[data-close]')?.click(); };
  document.getElementById('modal-root').addEventListener('click', onModal);
  return () => { el.removeEventListener('click', onClick); document.getElementById('modal-root').removeEventListener('click', onModal); };
}
