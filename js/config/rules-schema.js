// SKEMA ATURAN APLIKASI — satu-satunya tempat mendefinisikan aturan yang bisa diubah dari panel "Aturan".
// Panel (js/modules/rules.js) dan validasi Security Rules (scripts/gen-rules.mjs) dibangun dari file ini.
// Menambah aturan baru = tambah satu entri di sini + hubungkan dengan getRule('kunci') di kode yang memakainya.
//  type: 'number' (min/max/step/unit) | 'bool' | 'select' (options: [[nilai, label], ...])
//  store: 'prefs' = disimpan di users/{uid}.preferences (bukan appRules); reload: true = berlaku setelah halaman dimuat ulang.

export const GROUPS = [
  ['tampilan', 'Tampilan & animasi', 'Bagaimana aplikasi terlihat dan bergerak.'],
  ['waktu', 'Waktu & tanggal', 'Awal pekan untuk kalender, grafik, kebiasaan, dan laporan.'],
  ['tugas', 'Tugas', 'Nilai bawaan dan tampilan daftar tugas.'],
  ['progres', 'Perhitungan progres', 'Cara progres target dan proyek dihitung dan dinilai.'],
  ['target', 'Target & proyek', 'Nilai bawaan saat membuat target dan proyek baru.'],
  ['kebiasaan', 'Kebiasaan', 'Nilai bawaan dan jendela data kebiasaan.'],
  ['ringkasan', 'Ringkasan (dashboard)', 'Isi dan jangkauan halaman Ringkasan.'],
  ['kalender', 'Kalender', 'Jam yang ditampilkan dan perilaku blok waktu.'],
  ['laporan', 'Laporan', 'Nilai bawaan dan isi laporan.']
];

export const RULES = [
  // --- tampilan ---
  { key: 'motion', group: 'tampilan', label: 'Tingkat animasi', help: 'Penuh: semua animasi. Ringan: hanya transisi lembut. Mati: tanpa animasi.', type: 'select', options: [['full', 'Penuh'], ['reduced', 'Ringan'], ['off', 'Mati']], default: 'full' },
  { key: 'celebrate', group: 'tampilan', label: 'Efek perayaan', help: 'Percikan kecil saat menyelesaikan tugas atau mencentang kebiasaan.', type: 'bool', default: true },
  { key: 'toastSeconds', group: 'tampilan', label: 'Lama notifikasi', help: 'Berapa lama pesan singkat (toast) tampil sebelum hilang.', type: 'number', min: 2, max: 15, step: 1, unit: 'detik', default: 5 },
  // --- waktu ---
  { key: 'weekStartsOn', group: 'waktu', label: 'Pekan dimulai hari', help: 'Dipakai kalender, grafik mingguan, kebiasaan, dan laporan.', type: 'select', options: [['1', 'Senin'], ['0', 'Minggu']], default: 1, asNumber: true, store: 'prefs' },
  // --- tugas ---
  { key: 'taskPageSize', group: 'tugas', label: 'Jumlah tugas per halaman', help: 'Banyaknya baris yang tampil sebelum tombol "Tampilkan lebih banyak".', type: 'number', min: 10, max: 100, step: 5, unit: 'tugas', default: 20 },
  { key: 'defaultPriority', group: 'tugas', label: 'Prioritas bawaan tugas baru', help: 'Terisi otomatis di form Buat tugas.', type: 'select', options: [['low', 'Rendah'], ['medium', 'Sedang'], ['high', 'Tinggi']], default: 'medium' },
  // --- progres ---
  { key: 'inProgressWeight', group: 'progres', label: 'Bobot tugas "Berjalan"', help: 'Berapa persen tugas berstatus Berjalan dihitung terhadap progres target dan proyek (0% = hanya yang selesai dihitung).', type: 'number', min: 0, max: 90, step: 10, unit: '%', default: 0 },
  { key: 'nearThreshold', group: 'progres', label: 'Batas "hampir tercapai"', help: 'Target dengan progres di atas batas ini (dan belum 100%) dianggap hampir tercapai.', type: 'number', min: 50, max: 99, step: 1, unit: '%', default: 75 },
  { key: 'suggestComplete', group: 'progres', label: 'Sarankan menandai tercapai di 100%', help: 'Menampilkan label "Siap ditandai tercapai" pada target yang progresnya penuh. Status tetap diubah manual.', type: 'bool', default: true },
  { key: 'warnOutsideParent', group: 'progres', label: 'Peringatkan rentang di luar target induk', help: 'Menampilkan peringatan (bukan larangan) bila tanggal target turunan keluar dari rentang induknya.', type: 'bool', default: true },
  // --- target & proyek ---
  { key: 'goalDefaultPeriod', group: 'target', label: 'Periode bawaan target baru', help: 'Periode yang terpilih saat membuat target.', type: 'select', options: [['yearly', 'Tahunan'], ['monthly', 'Bulanan'], ['weekly', 'Mingguan'], ['daily', 'Harian']], default: 'monthly' },
  { key: 'projectDefaultStatus', group: 'target', label: 'Status bawaan proyek baru', help: 'Status yang terpilih saat membuat proyek.', type: 'select', options: [['planning', 'Perencanaan'], ['in_progress', 'Berjalan']], default: 'planning' },
  // --- kebiasaan ---
  { key: 'habitHistoryDays', group: 'kebiasaan', label: 'Jendela riwayat kebiasaan', help: 'Berapa hari log centang dimuat. Lebih kecil = hemat kuota baca; streak lebih panjang dari jendela ditandai "N+".', type: 'number', min: 60, max: 365, step: 10, unit: 'hari', default: 180, reload: true },
  { key: 'habitDefaultFrequency', group: 'kebiasaan', label: 'Frekuensi bawaan kebiasaan baru', help: 'Frekuensi yang terpilih saat membuat kebiasaan.', type: 'select', options: [['daily', 'Setiap hari'], ['weekdays', 'Hari tertentu'], ['weekly', 'N kali seminggu']], default: 'daily' },
  { key: 'habitDefaultTimes', group: 'kebiasaan', label: 'Target bawaan "N kali seminggu"', help: 'Nilai awal untuk kebiasaan dengan frekuensi N kali seminggu.', type: 'number', min: 1, max: 7, step: 1, unit: 'kali', default: 3 },
  // --- ringkasan ---
  { key: 'statsHistoryDays', group: 'ringkasan', label: 'Jangkauan riwayat statistik', help: 'Berapa hari tugas selesai dimuat untuk grafik, kalender, dan ringkasan. Minimal 45 agar grafik bulanan lengkap.', type: 'number', min: 45, max: 120, step: 5, unit: 'hari', default: 45 },
  { key: 'upcomingDays', group: 'ringkasan', label: 'Jangkauan "Tenggat mendatang"', help: 'Berapa hari ke depan tenggat ditampilkan di Ringkasan.', type: 'number', min: 3, max: 60, step: 1, unit: 'hari', default: 14 },
  { key: 'nextStepsLimit', group: 'ringkasan', label: 'Jumlah "Langkah berikutnya"', help: 'Banyaknya tugas yang tampil di kartu Langkah berikutnya.', type: 'number', min: 3, max: 10, step: 1, unit: 'tugas', default: 5 },
  { key: 'chartDefaultMetric', group: 'ringkasan', label: 'Metrik grafik bawaan', help: 'Metrik yang tampil pertama kali di grafik Aktivitas belajar.', type: 'select', options: [['count', 'Jumlah tugas selesai'], ['minutes', 'Jam tercatat']], default: 'count' },
  { key: 'chartDefaultRange', group: 'ringkasan', label: 'Rentang grafik bawaan', help: 'Rentang yang tampil pertama kali di grafik Aktivitas belajar.', type: 'select', options: [['week', 'Minggu'], ['month', 'Bulan']], default: 'week' },
  // --- kalender ---
  { key: 'calHourStart', group: 'kalender', label: 'Jam awal tampilan minggu', help: 'Jam pertama pada kisi waktu tampilan Minggu.', type: 'number', min: 0, max: 12, step: 1, unit: 'jam', default: 6 },
  { key: 'calHourEnd', group: 'kalender', label: 'Jam akhir tampilan minggu', help: 'Jam terakhir pada kisi waktu (harus minimal 4 jam setelah jam awal).', type: 'number', min: 14, max: 24, step: 1, unit: 'jam', default: 22 },
  { key: 'calBlockMinutes', group: 'kalender', label: 'Durasi bawaan blok waktu', help: 'Tinggi blok untuk tugas yang punya jam tetapi tanpa waktu selesai.', type: 'number', min: 15, max: 240, step: 15, unit: 'menit', default: 60 },
  { key: 'calShowCompleted', group: 'kalender', label: 'Tampilkan tugas selesai', help: 'Menampilkan tugas yang sudah selesai (dicoret) di kalender.', type: 'bool', default: true },
  // --- laporan ---
  { key: 'reportDefaultPeriod', group: 'laporan', label: 'Periode laporan bawaan', help: 'Periode yang terbuka pertama kali di halaman Laporan.', type: 'select', options: [['day', 'Harian'], ['week', 'Mingguan'], ['month', 'Bulanan'], ['year', 'Tahunan']], default: 'week' },
  { key: 'reportTopCategories', group: 'laporan', label: 'Jumlah kategori di laporan', help: 'Kategori terbanyak yang ditampilkan; sisanya digabung menjadi "Lainnya".', type: 'number', min: 3, max: 10, step: 1, unit: 'kategori', default: 5 },
  { key: 'reportInsightMin', group: 'laporan', label: 'Minimal tugas untuk menampilkan wawasan', help: 'Wawasan "hari paling produktif" hanya muncul bila tugas selesai di periode ≥ angka ini.', type: 'number', min: 1, max: 20, step: 1, unit: 'tugas', default: 3 },
  { key: 'reportIncludeHabits', group: 'laporan', label: 'Sertakan kebiasaan di laporan', help: 'Menampilkan konsistensi kebiasaan di laporan dan cetakan.', type: 'bool', default: true },
  { key: 'reportIncludeGoals', group: 'laporan', label: 'Sertakan target di laporan', help: 'Menampilkan target yang bergerak/berakhir di laporan dan cetakan.', type: 'bool', default: true }
];
