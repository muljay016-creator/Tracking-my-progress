// Kamus Bahasa Indonesia. Semua teks UI diambil dari sini agar bahasa lain mudah ditambahkan.
const dict = {
  'app.name': 'Learning Tracker',
  'nav.workspace': 'RUANG KERJA', 'nav.overview': 'Ringkasan', 'nav.home': 'Beranda', 'nav.tasks': 'Tugas',
  'nav.goals': 'Target', 'nav.projects': 'Proyek', 'nav.habits': 'Kebiasaan', 'nav.calendar': 'Kalender',
  'nav.reports': 'Laporan', 'nav.settings': 'Pengaturan', 'nav.more': 'Lainnya', 'nav.designSystem': 'Design system',

  'shell.skip': 'Lewati ke konten', 'shell.search': 'Cari apa saja…', 'shell.notifications': 'Notifikasi',
  'shell.noNotif': 'Belum ada notifikasi.', 'shell.notifHint': 'Pengingat dan pencapaian akan muncul di sini.',
  'shell.tipTitle': 'Sedikit demi sedikit.', 'shell.tipText': 'Langkah kecil menjadi kemajuan yang luar biasa.',
  'shell.collapse': 'Ciutkan sidebar', 'shell.expand': 'Perluas sidebar', 'shell.workspace': 'Ruang kerja pribadi',
  'shell.online': 'Online', 'shell.offline': 'Offline', 'shell.offlineToast': 'Perubahan disimpan di perangkat ini.',
  'shell.backOnline': 'Kembali online', 'shell.account': 'Akun pribadi', 'shell.guest': 'Pengguna',
  'shell.accountSettings': 'Pengaturan akun', 'shell.mainNav': 'Navigasi utama', 'shell.bottomNav': 'Navigasi bawah',

  'common.close': 'Tutup', 'common.retry': 'Coba lagi', 'common.loading': 'Memuat ruang kerja Anda',
  'state.emptyTitle': 'Belum ada apa-apa.', 'state.emptyText': 'Hal besar dimulai dari satu langkah kecil.',
  'state.errorTitle': 'Gagal memuat halaman', 'state.errorText': 'Periksa koneksi Anda, lalu coba lagi.',
  'placeholder.title': 'Modul ini sedang dibangun', 'placeholder.text': 'Halaman ini akan aktif pada Phase {phase}.',

  'greet.morning': 'Selamat pagi', 'greet.noon': 'Selamat siang', 'greet.afternoon': 'Selamat sore', 'greet.evening': 'Selamat malam',
  'dashboard.tagline': 'Anda sedang membangun sesuatu yang bertahan lama.',
  'tasks.subtitle': 'Ubah niat menjadi langkah kecil yang bermakna.',
  'goals.subtitle': 'Hubungkan usaha hari ini dengan gambaran besar.',
  'projects.subtitle': 'Beri setiap ide jalur yang jelas.',
  'habits.subtitle': 'Hadir untuk diri sendiri, satu langkah kecil setiap hari.',
  'calendar.subtitle': 'Sediakan waktu untuk hal yang ingin Anda jadi.',
  'reports.subtitle': 'Pahami ritme dan rayakan kemajuan Anda.',
  'settings.subtitle': 'Ruang kerja yang bekerja sesuai cara Anda.',
  'more.subtitle': 'Semua yang Anda butuhkan untuk terus berkembang.',
  'more.projects': 'Wujudkan ide Anda', 'more.habits': 'Hadir setiap hari',
  'more.reports': 'Lihat sejauh mana Anda melangkah', 'more.settings': 'Ruang yang sesuai gaya Anda',
  'settings.appearance': 'Tampilan', 'settings.appearanceHint': 'Pilih tema yang terasa nyaman di mata Anda.',
  'settings.light': 'Terang', 'settings.dark': 'Gelap', 'settings.system': 'Ikuti perangkat', 'settings.themeSaved': 'Tema diperbarui'
};

export const t = (key, vars = {}) => {
  let s = dict[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
};

// Terapkan terjemahan ke elemen statis di index.html
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-label]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.i18nLabel)); });
}
