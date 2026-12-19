// Kamus Bahasa Indonesia. Semua teks UI diambil dari sini agar bahasa lain mudah ditambahkan.
const dict = {
  'app.name': 'Learning Tracker',
  'nav.workspace': 'RUANG KERJA', 'nav.overview': 'Ringkasan', 'nav.home': 'Beranda', 'nav.tasks': 'Tugas',
  'nav.goals': 'Target', 'nav.projects': 'Proyek', 'nav.habits': 'Kebiasaan', 'nav.calendar': 'Kalender',
  'nav.reports': 'Laporan', 'nav.settings': 'Pengaturan', 'nav.rules': 'Aturan', 'nav.more': 'Lainnya', 'nav.designSystem': 'Design system',

  'shell.skip': 'Lewati ke konten', 'shell.search': 'Cari atau jalankan perintah…', 'shell.notifications': 'Notifikasi',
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
  'more.reports': 'Lihat sejauh mana Anda melangkah', 'more.settings': 'Ruang yang sesuai gaya Anda', 'more.rules': 'Atur perilaku aplikasi tanpa mengubah kode',
  'settings.appearance': 'Tampilan', 'settings.appearanceHint': 'Pilih tema yang terasa nyaman di mata Anda.',

  'auth.login': 'Masuk', 'auth.register': 'Daftar', 'auth.reset': 'Atur ulang password',
  'auth.heroTitle': 'Sedikit kemajuan. Dunia kemungkinan.', 'auth.heroText': 'Satu tempat untuk belajar, kebiasaan, dan ambisi Anda.',
  'auth.heroFoot': 'Belajar dengan niat. Tumbuh sesuai ritme Anda.',
  'auth.welcomeBack': 'Selamat datang kembali', 'auth.welcomeBackText': 'Perjalanan belajar Anda menunggu di tempat terakhir Anda tinggalkan.',
  'auth.email': 'Alamat email', 'auth.password': 'Password', 'auth.remember': 'Ingat saya (perangkat pribadi)', 'auth.rememberHint': 'Jika dimatikan, data tidak disimpan di perangkat ini untuk akses offline.', 'auth.forgot': 'Lupa password?',
  'auth.newHere': 'Baru di Learning Tracker?', 'auth.createAccount': 'Buat akun', 'auth.haveAccount': 'Sudah punya akun?',
  'auth.registerTitle': 'Mulai bab berikutnya.', 'auth.registerText': 'Target Anda layak punya tempat untuk tumbuh.',
  'auth.name': 'Nama lengkap', 'auth.confirm': 'Konfirmasi password', 'auth.passwordHint': 'Minimal 8 karakter, dengan angka atau simbol.',
  'auth.terms': 'Saya menyetujui Ketentuan Penggunaan.',
  'auth.resetTitle': 'Atur ulang password', 'auth.resetText': 'Masukkan email Anda. Kami kirim tautan untuk membuat password baru.',
  'auth.sendLink': 'Kirim tautan', 'auth.backToLogin': 'Kembali ke halaman masuk',
  'auth.resetSent': 'Jika email terdaftar, tautan pengaturan ulang sudah dikirim. Periksa kotak masuk dan folder spam.',
  'auth.showPw': 'Tampilkan password', 'auth.hidePw': 'Sembunyikan password',
  'auth.configMissing': 'Firebase belum dikonfigurasi. Isi js/firebase/config.js (lihat docs/firebase-setup.md), lalu muat ulang halaman.',
  'err.required': 'Wajib diisi.', 'err.email': 'Format email tidak valid.', 'err.pwMin': 'Minimal 8 karakter.',
  'err.pwStrength': 'Tambahkan angka atau simbol.', 'err.pwMatch': 'Konfirmasi password tidak sama.',
  'err.terms': 'Setujui ketentuan untuk melanjutkan.', 'err.nameLong': 'Maksimal 80 karakter.',
  'fb.auth/invalid-credential': 'Email atau password salah.', 'fb.auth/wrong-password': 'Email atau password salah.',
  'fb.auth/user-not-found': 'Email atau password salah.', 'fb.auth/invalid-email': 'Format email tidak valid.',
  'fb.auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk.', 'fb.auth/weak-password': 'Password terlalu lemah.',
  'fb.auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.',
  'fb.auth/network-request-failed': 'Tidak ada koneksi. Periksa internet Anda.', 'fb.auth/user-disabled': 'Akun ini dinonaktifkan.',
  'fb.auth/operation-not-allowed': 'Login email/password belum diaktifkan di Firebase Console.',
  'fb.auth/invalid-api-key': 'API key Firebase tidak valid. Periksa js/firebase/config.js.',
  'fb.auth/configuration-not-found': 'Authentication belum diaktifkan di Firebase Console.',
  'fb.permission-denied': 'Akses ditolak oleh Security Rules. Pastikan rules sudah dipublikasikan.',
  'fb.unavailable': 'Layanan tidak dapat dijangkau. Periksa koneksi Anda.', 'fb.resource-exhausted': 'Kuota Firebase habis. Coba lagi nanti.',
  'fb.failed-precondition': 'Firestore belum dibuat di Firebase Console.',
  'fb.unknown': 'Terjadi kesalahan. Silakan coba lagi.',
  'settings.profile': 'Profil pribadi', 'settings.profileHint': 'Kelola data diri dan akun Anda.', 'settings.name': 'Nama lengkap',
  'settings.email': 'Alamat email', 'settings.save': 'Simpan perubahan', 'settings.saved': 'Perubahan disimpan',
  'settings.region': 'Preferensi regional', 'settings.regionHint': 'Jadwal dan laporan mengikuti zona waktu Anda.',
  'settings.timezone': 'Zona waktu', 'settings.account': 'Akun', 'settings.uid': 'ID akun', 'settings.logout': 'Keluar',
  'settings.logoutTitle': 'Keluar dari akun?', 'settings.logoutText': 'Anda perlu masuk lagi untuk mengakses data Anda.',
  'settings.profileUnavailable': 'Profil belum dapat dimuat, jadi perubahan dinonaktifkan sementara.',
  'common.cancel': 'Batal',
  'onb.title': 'Selamat datang di Learning Tracker', 'onb.text': 'Mulai dengan membuat target, lalu pecah menjadi tugas kecil yang bisa Anda selesaikan hari ini.',
  'onb.start': 'Mulai',

  'err.titleLong': 'Maksimal 200 karakter.', 'err.textLong': 'Maksimal 5000 karakter.', 'err.dateInvalid': 'Tanggal tidak valid.',
  'err.timeNeedsDate': 'Isi tanggal jika memilih waktu.', 'err.timeInvalid': 'Waktu tidak valid.',
  'err.minutes': 'Isi bilangan bulat 0–100000.', 'err.catLong': 'Maksimal 40 karakter.', 'err.nameTaken': 'Nama kategori sudah dipakai.',
  'err.categoryMissing': 'Kategori tidak ditemukan.', 'err.noSession': 'Sesi tidak aktif. Masuk kembali.',

  'err.rangeInvalid': 'Tanggal selesai harus sama dengan atau setelah tanggal mulai.', 'err.parentMissing': 'Target induk tidak ditemukan.',
  'err.parentRank': 'Induk harus berperiode lebih besar (harian → mingguan → bulanan → tahunan).',
  'err.childRank': 'Target turunan harus berperiode lebih kecil dari target ini.',
  'err.manualHasTasks': 'Lepas tugas yang terhubung terlebih dahulu sebelum memakai target angka.',
  'err.target': 'Isi angka lebih dari 0.', 'err.current': 'Isi angka 0 atau lebih.', 'err.unitLong': 'Maksimal 20 karakter.',
  'err.pinYearly': 'Hanya target tahunan yang dapat menjadi North Star.', 'err.goalMissing': 'Target tidak ditemukan.',

  'err.days': 'Pilih minimal satu hari.', 'err.freqTimes': 'Isi 1–7 kali per minggu.', 'err.statusInvalid': 'Status tidak valid.',
  'err.endBeforeStart': 'Waktu selesai harus setelah waktu mulai.', 'err.endNeedsStart': 'Isi waktu mulai terlebih dahulu.',
  'err.projectMissing': 'Proyek tidak ditemukan.', 'err.deadlineRange': 'Tenggat harus sama dengan atau setelah tanggal mulai.',
  'err.habitFuture': 'Tidak bisa mencentang tanggal yang belum tiba.', 'err.habitBefore': 'Tanggal ini sebelum kebiasaan dibuat.',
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
