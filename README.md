# Learning Tracker — Phase 1–9 (… + Penyempurnaan UI/UX & Pengujian Mutu)

Isi fase ini: struktur proyek, design system (token Figma, light/dark), layout, sidebar desktop,
navigasi bawah mobile, router hash, dan komponen dasar (toast, modal/sheet, dialog konfirmasi, skeleton,
empty/error state). Firebase, data, dan fitur bisnis dimulai di Phase 2 dan seterusnya.

## Menjalankan (lokal)
ES Modules **tidak jalan lewat `file://`**, jadi gunakan server lokal (butuh internet hanya untuk modul Firebase dan ikon Lucide dari CDN; Tailwind dan Google Fonts sudah tidak dipakai):

    cd learning-tracker
    python3 -m http.server 8080      # atau: VS Code → "Live Server"

Buka http://localhost:8080


## Phase 2 — Firebase (WAJIB dikonfigurasi sebelum login berfungsi)
1. Ikuti `docs/firebase-setup.md` (buat proyek, aktifkan Email/Password, buat Firestore, publish `firestore.rules`).
2. Isi 4 nilai di `js/firebase/config.js`. Selama masih `ISI_...`, aplikasi menampilkan banner dan tombol login dinonaktifkan.
3. Jalankan uji isolasi data: `docs/test-isolation.md` (User A tidak boleh membaca/mengubah data User B).

Fitur: daftar (konfirmasi password), masuk ("Ingat saya"), keluar (dengan konfirmasi), lupa password (respons netral),
profil (nama), tema & zona waktu tersimpan di `users/{uid}.preferences`, onboarding sekali, rute privat dijaga guard.
SDK Firebase dipin ke 12.19.0 (tiga file `js/firebase/*.js` — ubah versi di ketiganya sekaligus).

### Checklist uji Phase 2 (Firebase asli)
- [ ] Buka aplikasi tanpa login → otomatis ke halaman Masuk
- [ ] Daftar dengan password lemah/tak cocok → pesan error per field; daftar benar → masuk Ringkasan + modal selamat datang
- [ ] Firestore Console: dokumen `users/{uid}` ada dengan field sesuai (tanpa password)
- [ ] Keluar → kembali ke Masuk; membuka `#/tasks` manual tetap dialihkan ke Masuk
- [ ] Masuk salah password → pesan "Email atau password salah."
- [ ] Lupa password → email reset diterima
- [ ] Pengaturan: ganti nama, tema, zona waktu → muncul di Firestore dan bertahan setelah refresh
- [ ] Semua T1–T11 di `docs/test-isolation.md` sesuai hasil yang diharapkan

## Phase 3 — Tugas & Kategori
**Langkah wajib:** publish ulang `firestore.rules` (berisi aturan tugas & kategori), lihat `docs/firebase-setup.md`.

Fitur: buat/ubah/hapus tugas; status (belum mulai, berjalan, selesai, dibatalkan); prioritas; tenggat tanggal + jam
(opsional; tanpa jam = akhir hari zona waktu Anda); estimasi, waktu aktual, catatan; kategori (tambah/ubah/hapus, warna);
pencarian dan filter (kategori, prioritas, status, tenggat); tab Semua/Hari ini/Mendatang/Selesai; detail tugas;
badge sidebar dari data nyata; undo untuk buat/selesai; konfirmasi hapus & keluar-tanpa-simpan.

Aturan yang berlaku:
- **Terlambat** dihitung (tenggat lewat & status belum selesai), tidak disimpan.
- Tab **Semua** = tugas aktif (belum mulai + berjalan). Riwayat ada di tab **Selesai** atau filter status **Dibatalkan**.
- **Total tugas** = aktif + selesai (tugas dibatalkan tidak dihitung).
- `completedAt` diisi saat selesai dan dihapus saat dibuka kembali (juga dipaksa oleh Security Rules).
- Menghapus kategori **tidak menghapus tugas**; tugasnya menjadi "Tanpa kategori".
- Data: listener realtime hanya untuk tugas aktif; tugas selesai dimuat bertahap (30 per halaman) agar hemat kuota.
- Belum ada di Phase 3 (sesuai keputusan): relasi goal/project (Phase 4/6), tugas berulang, tampilan papan.

### Checklist uji Phase 3 (Firebase asli)
- [ ] Rules terbaru sudah di-Publish tanpa error
- [ ] Tugas > Kelola kategori > "Tambahkan kategori awal"; tambah, ubah nama, ganti warna, hapus kategori
- [ ] Buat tugas tanpa judul → error; buat tugas lengkap (kategori, prioritas, tanggal + jam) → muncul di daftar
- [ ] Dokumen muncul di Firestore: `users/{uid}/tasks/{id}` dengan field sesuai, `status: "todo"`
- [ ] Tugas dengan tenggat kemarin tampil **Terlambat** (merah) dan masuk statistik Terlambat
- [ ] Mulai kerjakan → Berjalan; Selesaikan → hilang dari daftar aktif, muncul di tab Selesai, `completedAt` terisi
- [ ] Urungkan (toast) / centang di tab Selesai → kembali aktif, `completedAt` hilang
- [ ] Batalkan tugas → tidak masuk "Selesai"; terlihat lewat filter Dibatalkan
- [ ] Ubah tugas, Hapus tugas (ada dialog konfirmasi), tutup form yang berubah → dialog "Keluar tanpa menyimpan?"
- [ ] Cari "kata" di kolom pencarian atau topbar (Ctrl+K); filter kategori/prioritas/status/tenggat; Reset filter
- [ ] Badge angka di menu Tugas = jumlah tugas aktif; Refresh halaman: data tetap ada
- [ ] Mobile (lebar < 768px): daftar berupa kartu, tombol "+", form tampil sebagai bottom sheet
- [ ] Skenario T12–T25 di `docs/test-isolation.md` sesuai hasil yang diharapkan

## Phase 4 — Target (Goal Management)
**Langkah wajib:** publish ulang `firestore.rules` (menambah aturan `goals`). Opsional: `node tests/progress.test.mjs`
menjalankan 22 uji unit rumus progres (butuh Node; aplikasi sendiri tidak membutuhkannya).

Fitur: target Tahunan → Bulanan → Mingguan → Harian dengan induk; buat/ubah/hapus; status (aktif, tercapai, diarsipkan);
**North Star** (satu target tahunan utama); target berbasis tugas **atau** target angka manual (capaian/target/satuan);
menautkan tugas ke target dari form tugas; progres dihitung dari data nyata; tab periode, filter status, peta hierarki,
kartu momentum, dan detail target dengan aksi cepat (Tambah tugas, Tambah turunan, Tandai tercapai, Arsipkan).

Aturan perhitungan progres (disetujui di Phase 0):
- Unit = tugas langsung (selesai = 1, lainnya = 0; **dibatalkan tidak dihitung**) + setiap target turunan (nilai = progres turunan).
  Progres = rata-rata unit. Contoh: 2 tugas selesai + 1 turunan 50% → (1 + 1 + 0,5) / 3 = 83%.
- Target tanpa unit menampilkan **"Belum memiliki aktivitas"** dan "—", bukan 0% atau 100%. Turunan tanpa aktivitas / diarsipkan diabaikan.
- Target angka: capaian ÷ target (maksimal 100%); tugas tidak ikut dihitung (karena itu target angka tidak muncul di pemilih target pada form tugas).
- Progres 100% **tidak** otomatis menandai target "Tercapai"; Anda yang memutuskan.
- Induk harus periode lebih besar (jadi siklus mustahil). Rentang tanggal di luar induk hanya **peringatan**, bukan blokir.
- Menghapus target **tidak menghapus apa pun**: turunan menjadi target tanpa induk dan tugas dilepas dari target.

Strategi data (evaluasi ulang D10): tambahan satu listener realtime untuk **tugas yang terhubung ke target**
(`goalId` terisi, semua status) agar progres akurat. Kuota Spark (diverifikasi dari dokumentasi resmi): 50.000 baca,
20.000 tulis, 20.000 hapus per hari. Perkiraan kasar biaya buka aplikasi ≈ tugas aktif + tugas terhubung + target + kategori
(+ halaman pertama riwayat saat membuka tab Selesai); 500 dokumen ≈ 100 kali buka per hari. Cukup untuk pemakaian pribadi;
akan ditinjau lagi untuk versi publik (Phase 4 dokumen PRD). Pantau di Firebase Console → Firestore → Usage.

### Checklist uji Phase 4 (Firebase asli)
- [ ] Rules terbaru di-Publish tanpa error
- [ ] Buat target Tahunan (centang North Star) → kartu North Star muncul; target tanpa tugas menampilkan "—", bukan 0%/100%
- [ ] Buat target Bulanan dengan induk tahunan; di detailnya klik **Tambah turunan** → Mingguan dengan induk terisi
- [ ] Tugas > Buat tugas > **Tautkan ke target**; selesaikan tugas → persen target berubah sesuai rumus di atas
- [ ] Target angka: tambah "Baca 12 buku" (target 12, capaian 3) → 25%; perbarui capaian ke 9 → 75%
- [ ] Mengubah target Bulanan menjadi Mingguan saat punya turunan Mingguan → ditolak dengan pesan jelas
- [ ] Menandai target tahunan kedua sebagai North Star → yang pertama otomatis dilepas
- [ ] Tandai tercapai / Arsipkan / Aktifkan kembali; filter status bekerja
- [ ] Hapus target yang punya turunan dan tugas → dialog menyebut jumlahnya; setelah hapus, turunan & tugas masih ada
- [ ] Refresh halaman: data dan persen tetap sama; mobile: tab dapat digeser, daftar rapi
- [ ] Skenario T26–T36 di `docs/test-isolation.md` sesuai hasil yang diharapkan

## Phase 5 — Dashboard (Ringkasan)
**Tidak ada perubahan Security Rules** — tidak perlu publish ulang. Uji unit opsional: `node tests/stats.test.mjs` (25 uji).

Isi halaman (semua dari data nyata; pengguna baru melihat empty state, bukan angka contoh):
- **4 kartu**: Tugas selesai hari ini (selesai ÷ rencana hari ini), Waktu tercatat minggu ini (+ persen vs minggu lalu), Target aktif (+ yang hampir tercapai), Tugas terlambat.
- **Aktivitas belajar**: grafik batang per hari, metrik Tugas/Jam, rentang Minggu/Bulan, hari ini disorot, tabel tersembunyi untuk pembaca layar.
- **Fokus harian**: sisa tugas hari ini + progres; tautan ke tab "Hari ini" di halaman Tugas.
- **Langkah berikutnya**: tugas terlambat + bertenggat hari ini (maks. 5) dengan centang cepat dan Urungkan.
- **Tenggat mendatang** (14 hari): tugas dan target, klik untuk membuka detail.

Definisi (agar angka tidak ambigu):
- **Rencana hari ini** = tugas yang selesai hari ini + tugas aktif yang bertenggat hari ini. Tanpa rencana → "—", bukan 0%/100%.
- **Waktu tercatat** = jumlah "Waktu aktual" (menit) tugas yang selesai pada periode itu. Hanya terisi jika Anda mengisinya (form **Ubah tugas → Detail tambahan**). Persen perubahan tidak ditampilkan bila minggu lalu 0.
- Hari dihitung pada **zona waktu Anda** (mis. tugas selesai 00:30 WIB masuk hari itu, 23:50 WIB masuk hari sebelumnya).
- Data riwayat: tugas selesai 45 hari terakhir (maks. 500 dokumen) dimuat saat membuka Ringkasan dan di-cache 60 detik.
  Perubahan dari perangkat lain muncul paling lambat saat Anda membuka ulang Ringkasan setelah 60 detik.

Ditunda ke Phase 6 (butuh modul Habit): kartu **streak** dan widget **kebiasaan hari ini**.

### Checklist uji Phase 5 (Firebase asli)
- [ ] Akun baru/kosong: Ringkasan menampilkan sambutan + tombol "Buat target"/"Buat tugas" (tanpa angka)
- [ ] Setelah ada tugas: kartu, grafik, fokus, langkah berikutnya terisi; angka cocok dengan halaman Tugas/Target
- [ ] Selesaikan tugas bertenggat hari ini dari "Langkah berikutnya" → kartu 1 dan Fokus langsung berubah; Urungkan mengembalikannya
- [ ] Ubah tugas selesai → isi "Waktu aktual" 60 menit → kartu Waktu tercatat dan grafik metrik Jam bertambah
- [ ] Grafik: tombol Tugas/Jam dan Minggu/Bulan berfungsi; batang hari ini berwarna lebih pekat
- [ ] Tugas lewat tenggat → kartu "Tugas terlambat" menghitungnya dan muncul paling atas di Langkah berikutnya
- [ ] "Lihat tugas hari ini" membuka Tugas pada tab Hari ini
- [ ] Refresh halaman: angka sama; mode gelap dan mobile (kartu 2 kolom) tampil rapi
- [ ] Console browser (F12) tanpa error; jika muncul "The query requires an index", kirimkan pesannya

## Phase 6 — Kebiasaan, Proyek, Kalender (+ "Catat waktu")
**Langkah wajib:** publish ulang `firestore.rules` (menambah `habits`, `habitLogs`, `projects`, dan validasi jadwal tugas).
Uji unit opsional: `node tests/habit-stats.test.mjs` (31 uji: streak, jadwal, kalender konsistensi, progres proyek).

**Kebiasaan.** Frekuensi: setiap hari / hari tertentu (mis. Sen-Rab-Jum) / N kali per minggu. Streak dihitung **berdasarkan jadwal**
(hari libur tidak memutus; hari ini yang belum dicentang tidak memutus; tanggal masa depan tidak dihitung). Habit "N×/minggu"
memakai satuan **minggu**. Satu habit hanya bisa punya **satu log per tanggal** (ID dokumen wajib `habitId_YYYY-MM-DD`, dipaksa oleh Rules).
Kalender konsistensi bisa mencentang hari yang terlewat (mundur), tetapi tidak sebelum habit dibuat dan tidak untuk hari yang belum tiba.
Menghapus habit ikut menghapus log-lognya (konfirmasi menyebutnya). Habit dijeda tidak muncul di check-in dan tidak dihitung.
Kartu streak dan widget "Kebiasaan hari ini" kini ada di Ringkasan (kartu ke-4 berganti dari "Tugas terlambat" menjadi Streak bila ada kebiasaan aktif).

**Proyek.** Status: Perencanaan, Berjalan, Selesai, Ditunda (diatur manual). Progres = tugas selesai ÷ tugas proyek (dibatalkan tidak dihitung);
tanpa tugas → "Belum memiliki aktivitas". Tugas ditautkan dari form tugas ("Tautkan ke proyek") atau dari detail proyek.
Menghapus proyek **tidak menghapus tugas** (dilepas dari proyek).

**Kalender.** Tampilan Bulan (panel hari terpilih) dan Minggu (blok waktu 06:00–22:00). Sumber: tugas bertenggat, tenggat target, tenggat proyek.
"Tambah aktivitas" = membuat tugas dengan tanggal terpilih; isi **Waktu** + **Waktu selesai** pada form tugas untuk membuat blok waktu.
Batasan: tugas **selesai** hanya tampil untuk 45 hari terakhir; blok waktu yang saling tumpang-tindih belum ditata berdampingan.

**Catat waktu.** Setelah menyelesaikan tugas, toast menawarkan "Catat waktu" (pilihan cepat 15–120 menit) agar statistik waktu di Ringkasan terisi.

Batasan & kuota (jujur):
- Log kebiasaan dimuat untuk **180 hari terakhir**; streak yang menyentuh awal jendela itu ditandai "N+" (mis. "180+ hari").
- Tambahan listener realtime: log kebiasaan (180 hari), tugas terhubung proyek, kebiasaan, dan proyek. Perkiraan kasar: lima kebiasaan harian yang selalu dicentang ≈ 900 baca
  untuk log saja setiap kali aplikasi dibuka (kuota Spark: 50.000 baca/hari). Jika mendekati batas, kecilkan `HISTORY_DAYS` di `js/services/habit-service.js` (mis. 90).
  Pantau di Firebase Console → Firestore → Usage.

### Checklist uji Phase 6 (Firebase asli)
- [ ] Rules terbaru di-Publish tanpa error
- [ ] Kebiasaan: buat harian, "hari tertentu", dan "3× per minggu"; coba "hari tertentu" tanpa hari → ditolak
- [ ] Centang di Check-in hari ini → dokumen `habitLogs/{habitId}_{tanggal}` muncul; klik lagi → dokumen hilang
- [ ] Centang beberapa hari berturut-turut → streak naik; lewatkan satu hari terjadwal → streak putus; hari libur terjadwal tidak memutus
- [ ] Kalender konsistensi: hari terlewat berwarna abu, klik untuk mencentang mundur; hari depan terkunci; ringkasan mingguan menampilkan "–" untuk hari yang belum tiba
- [ ] Jeda kebiasaan (hilangkan centang "Aktif") dan hapus kebiasaan (log ikut terhapus)
- [ ] Proyek: buat (tenggat sebelum mulai → ditolak), tautkan 2 tugas, selesaikan 1 → "1 / 2 tugas 50%"; Mulai proyek → Berjalan; hapus → tugas tetap ada
- [ ] Kalender: "Tambah aktivitas" dengan waktu 10:00–11:30 → chip di sel hari itu, blok di tampilan Minggu; navigasi bulan, tombol Hari ini; tenggat target/proyek tampil
- [ ] Selesaikan tugas → toast "Catat waktu" → pilih 45 → Ringkasan menambah waktu tercatat
- [ ] Ringkasan: widget Kebiasaan hari ini dan kartu Streak; mobile: kalender bulan memakai titik penanda
- [ ] Skenario T37–T54 di `docs/test-isolation.md` sesuai hasil yang diharapkan

## Phase 7 — Laporan, Cetak A4, Panel Aturan, Animasi
**Langkah wajib:** publish ulang `firestore.rules` (menambah `appRules` pada dokumen profil).
Uji unit opsional (butuh Node): `node tests/report-stats.test.mjs` (36), `node tests/rules.test.mjs` (27), plus uji sebelumnya.

### Laporan (menu Laporan)
Jenis: **Harian, Mingguan, Bulanan, Tahunan, Kustom** (maks. 366 hari), dengan navigasi periode dan perbandingan ke periode sebelumnya.
Isi: Tugas selesai, Tingkat penyelesaian, Waktu tercatat, Konsistensi kebiasaan; grafik per hari/bulan/pekan (Tugas atau Jam); wawasan hari paling produktif;
tabel ringkasan periode; rincian per kategori; ringkasan pencapaian; daftar tugas yang diselesaikan.
Definisi: **Tugas selesai** = completedAt pada periode. **Belum selesai** = tugas aktif yang tenggatnya jatuh di periode. **Tingkat penyelesaian** = selesai ÷ (selesai + belum selesai).
**Target bergerak** = jumlah target berbeda yang mendapat tugas selesai di periode; **tercapai** = target berstatus Tercapai yang tanggal akhirnya jatuh di periode
(target tidak menyimpan waktu "tercapai"). Kebiasaan: jadwal terpenuhi ÷ jadwal pada periode (tidak menghitung masa depan, sebelum kebiasaan dibuat, atau di luar jendela data).
Persen perubahan tidak ditampilkan bila periode pembanding bernilai 0. Wawasan tidak dikarang: hanya muncul bila ada satu hari yang jelas paling produktif.

### Cetak A4 (tombol "Pratinjau A4")
Membuka **modal pratinjau di dalam aplikasi** (tanpa tab baru); tombol **Cetak** memanggil `window.print()` dengan `@media print` + `@page A4`:
sidebar, topbar, tombol, dan judul modal disembunyikan; warna dan grafik ikut tercetak (`print-color-adjust: exact`); bagian tidak terpotong di tengah. Tersimpan sebagai PDF lewat dialog cetak browser (Pilih "Save as PDF").

### Panel "Aturan Aplikasi" (menu Aturan)
Mengatur **28 aturan perilaku** tanpa mengubah kode: tampilan & animasi, awal pekan, tugas, perhitungan progres (bobot tugas "Berjalan", batas "hampir tercapai", dll.),
nilai bawaan target/proyek/kebiasaan, jangkauan Ringkasan, jam & durasi kalender, dan isi laporan. Fitur: pencarian, tombol reset per aturan, **Kembalikan semua ke bawaan**,
**Ekspor/Impor JSON**, validasi dengan pesan jelas (nilai tidak valid tidak disimpan; data rusak diabaikan, bukan merusak aplikasi). Disimpan di `users/{uid}.appRules`.
**Batasnya (jujur):** aturan ini berlaku untuk **akun Anda** (bukan admin multi-pengguna — itu butuh backend). Batas keamanan data di `firestore.rules`
(panjang teks, siapa boleh membaca) **tidak bisa** diubah dari panel; itu tetap diatur dengan mengedit dan mem-publish `firestore.rules`.

**Menambah aturan baru** (untuk pengembang): (1) tambah satu entri di `js/config/rules-schema.js`; (2) pakai `getRule('kunci')` di kode yang perlu mengikutinya;
(3) jalankan `node scripts/gen-rules.mjs` (membangun ulang validasi di `firestore.rules`) lalu publish ulang rules. Panel muncul otomatis dari skema.

### Animasi
Transisi masuk halaman bertahap, angka KPI hitung-naik, grafik dan bar progres tumbuh, kartu terangkat saat disorot, sakelar dan tombol berefek tekan,
toast memantul, dan **percikan perayaan** saat menyelesaikan tugas/mencentang kebiasaan. Tingkat animasi diatur di Aturan: **Penuh / Ringan (hanya fade) / Mati**,
dan selalu menghormati pengaturan sistem "kurangi gerakan".

Batasan: laporan memuat paling banyak 2.000 tugas selesai per periode (+ periode pembanding), dicache 60 detik — laporan tahunan dengan banyak tugas dapat memakai
sampai ± 4.000 baca; pantau di Firebase Console → Usage. Cetak diuji di Chromium (PDF A4); Safari/iOS belum diuji.

### Checklist uji Phase 7 (Firebase asli)
- [ ] Rules terbaru di-Publish tanpa error
- [ ] Laporan: pindah Harian → Mingguan → Bulanan → Tahunan → Kustom; angka cocok dengan halaman Tugas/Target/Kebiasaan
- [ ] Periode tanpa aktivitas menampilkan pesan kosong (bukan 0%); persen perubahan kosong bila periode sebelumnya 0
- [ ] "Pratinjau A4" membuka modal (bukan tab baru); "Cetak" → dialog cetak: hanya lembar laporan, ukuran A4, grafik berwarna; simpan sebagai PDF dan periksa
- [ ] Aturan: ubah "Batas hampir tercapai" → Ringkasan/Target mengikuti; masukkan nilai di luar rentang → pesan error, tidak tersimpan
- [ ] Aturan: "Tingkat animasi" Penuh/Ringan/Mati bekerja; matikan "Efek perayaan" → tak ada percikan; "Lama notifikasi" 2 detik → toast lebih cepat hilang
- [ ] Aturan: Ekspor JSON, ubah satu nilai di file, Impor → hanya nilai valid diterapkan; "Kembalikan semua ke bawaan" bekerja
- [ ] Aturan tersimpan setelah refresh/login ulang (cek `users/{uid}.appRules` di Firestore)
- [ ] Mobile: menu Lainnya memuat Aturan; panel dan laporan rapi
- [ ] Skenario T55–T63 di `docs/test-isolation.md` sesuai hasil yang diharapkan

## Phase 8 — PWA & Offline
**Tidak ada perubahan Security Rules** — tidak perlu publish ulang. Panduan uji lengkap: `docs/pwa-offline.md`.

**Yang ditambahkan**
- **PWA yang dapat dipasang:** `manifest.json` (nama, ikon 192/512 + maskable, shortcut), ikon, dan `service-worker.js`. Kartu "Aplikasi & penyimpanan offline" di Pengaturan menyediakan tombol Pasang (bila browser mendukung) dan petunjuk iOS/desktop.
- **Service Worker:** tampilan aplikasi (HTML/CSS/JS/font/ikon, 77 berkas) di-precache sehingga aplikasi terbuka tanpa internet, termasuk tautan dalam (`#/goals`) dan semua halaman. Berkas aplikasi: dilayani dari cache lalu diperbarui diam-diam;
  jika ada yang berubah, muncul toast **"Versi baru tersedia — Muat ulang"**. Pustaka CDN versi-terkunci (modul Firebase, Lucide) di-cache saat pertama dimuat. **Permintaan Auth/Firestore (googleapis.com) tidak pernah dicegat atau disimpan.**
- **Firestore offline:** cache persisten (IndexedDB, multi-tab) pada perangkat pribadi. Penulisan saat offline **tidak menggantung**: tersimpan lokal, tampil langsung, dan disinkronkan otomatis saat online.
- **Status sinkronisasi:** banner "Anda sedang offline… (N menunggu)", "Menyinkronkan N perubahan…", indikator Online/Offline/Menyinkronkan di sidebar, toast "Semua perubahan tersinkron". Penolakan Security Rules yang datang terlambat muncul sebagai toast kesalahan.
- **Perangkat bersama:** masuk **tanpa "Ingat saya"** = cache memori (tanpa penyimpanan offline di perangkat). Halaman dimuat ulang sekali saat mode berubah.
- **Keluar yang aman:** jika ada perubahan belum tersinkron, dialog memperingatkan ("Tetap keluar"); aplikasi memberi waktu ≤ 5 detik untuk sinkron, lalu keluar, menghapus cache lokal (`terminate()` → `clearIndexedDbPersistence()`), dan memuat ulang. Tombol **"Hapus data offline"** di Pengaturan melakukan hal yang sama tanpa keluar akun.
- **Tanpa build:** Tailwind dihapus (tidak lagi dipakai) dan Google Fonts diganti font Inter lokal. Satu-satunya CDN tersisa: modul Firebase dan ikon Lucide.

**Mengubah file? Jalankan** `node scripts/gen-sw.mjs` (membangkitkan VERSION + daftar precache). Tanpa Node: ubah `VERSION` di `service-worker.js` secara manual. Jika VERSION tidak berubah, pengguna tetap menerima berkas baru lewat pembaruan latar belakang, tetapi
daftar precache bisa tidak mencakup berkas baru sehingga halaman baru itu belum tersedia offline.

**Batasan (jujur)**
- Masuk/daftar **memerlukan internet**. Setelah masuk, aplikasi dapat dibuka offline selama sesi Firebase Auth masih tersimpan.
- Ikon Lucide dimuat dari CDN dan baru tersimpan setelah dimuat sekali saat online; kunjungan PERTAMA yang langsung offline tidak memiliki ikon (aplikasi tetap berfungsi).
- Saat offline: `getCountFromServer` (jumlah "Selesai") tidak tersedia → memakai jumlah yang termuat; laporan memakai data tersimpan dan diberi catatan.
- Penghitung "menunggu" menghitung penulisan sesi ini; perubahan sisa sesi sebelumnya ditandai lewat banner "tersimpan di perangkat" tanpa jumlah.
- Dokumentasi Firebase menegaskan `clearIndexedDbPersistence` **tidak menimpa data secara aman** dan menyarankan tidak memakai cache persisten di perangkat tidak tepercaya — karena itu mode perangkat bersama memakai cache memori.
- Konflik dua perangkat saat offline: **last-write-wins** (sesuai keputusan MVP).

### Checklist uji Phase 8 (browser asli, Firebase asli)
- [ ] Buka lewat HTTPS/localhost → DevTools → Application → Manifest tanpa error; Service Workers: status "activated"
- [ ] Pasang aplikasi (ikon pasang di bilah alamat / Settings → Pasang aplikasi); buka dari ikon; ikon dan nama benar
- [ ] DevTools → Network → **Offline** → muat ulang: aplikasi terbuka; pindah ke semua halaman; banner offline tampil
- [ ] Saat offline: buat tugas, selesaikan tugas, centang kebiasaan → langsung tampil; banner "(N menunggu)"
- [ ] Online kembali → banner hilang, toast "Semua perubahan tersinkron"; periksa data muncul di Firebase Console → Firestore
- [ ] Tutup tab saat ada perubahan menunggu, buka lagi online → perubahan tersinkron
- [ ] Dua tab terbuka bersamaan: ubah di tab A → tampil di tab B; tidak ada error "multiple tabs"
- [ ] Masuk **tanpa "Ingat saya"** → Pengaturan menampilkan "Nonaktif (perangkat bersama)"; DevTools → Application → IndexedDB tidak berisi `firestore/...`
- [ ] Keluar → DevTools → Application → IndexedDB: database `firestore/...` terhapus; ganti akun → data akun lama tidak terlihat
- [ ] Keluar saat offline dengan perubahan menunggu → dialog peringatan "Tetap keluar"
- [ ] Ubah satu file (mis. teks), jalankan `node scripts/gen-sw.mjs`, deploy → buka aplikasi: muncul "Versi baru tersedia"; klik Muat ulang
- [ ] Lighthouse (Chrome DevTools) → kategori PWA/Installable: tanpa kegagalan

## Phase 9 — Penyempurnaan UI/UX, logo baru, urutan kebiasaan & pengujian mutu
**Tidak ada perubahan Security Rules.** Dokumen rinci: `docs/phase9-quality.md` (hasil uji, keamanan, aksesibilitas, performa) dan `tests/e2e/README.md`.

**Permintaan tambahan Anda**
- **Logo baru** dari `zap.svg` Anda: favicon, ikon PWA (192/512/maskable/Apple), logo di sidebar dan halaman masuk (SVG inline, tidak bergantung CDN).
- **Centang kebiasaan turun ke bawah:** di halaman Kebiasaan dan widget Dashboard, yang belum dicentang selalu di atas; yang sudah dicentang pindah ke bawah dengan animasi perpindahan baris dan pemisah "Selesai hari ini".
- **UI/UX:** palet perintah **Ctrl/⌘ + K** (cari tugas/target/proyek/kebiasaan, pindah halaman, buat sesuatu, ganti tema; dioperasikan penuh dengan keyboard), menu **Buat** di topbar, **tambah tugas cepat** (ketik + Enter) di halaman Tugas, ilustrasi state kosong, cincin progres (Fokus harian & North Star), chip ikon pada kartu KPI, tooltip grafik, toast dengan hitung mundur yang berhenti saat disorot, aksen prioritas/terlambat pada baris tugas, kartu hero bergradien, topbar kaca (blur), bayangan berlapis, dan penyempurnaan mode gelap.

**Hasil pengujian Phase 9 (Chromium + Firebase tiruan)** — lihat tabel lengkap di `docs/phase9-quality.md`.
Temuan nyata yang diperbaiki: gulir horizontal di Laporan/Ringkasan (tooltip dan tabel melebarkan kolom), topbar meluap di tablet, tombol header terjepit 22px di layar 320px, target sentuh kecil (kotak centang 22px, judul tugas 21px, input/tautan), kontras nama kategori 3,1:1, token warna muted/peringatan/bahaya di bawah AA,
**palet terbuka saat kolom pencarian sekadar difokuskan (melanggar WCAG 3.2.1)**, navigasi utama tanpa label landmark, bobot precache 561 KB → 233 KB gzip.

### Checklist uji Phase 9 (perangkat asli)
- [ ] Ikon di kartu KPI, menu Buat, palet, dan navigasi tampil (ikon Lucide dimuat dari CDN — tidak dapat saya uji tanpa internet)
- [ ] Ctrl/⌘ + K membuka palet; ketik "lap" → Enter membuka Laporan; ↑↓ memilih; Esc menutup dan fokus kembali
- [ ] Tab dari awal halaman: tautan "Lewati ke konten" muncul; kolom pencarian **tidak** membuka palet saat hanya difokuskan (Enter/Spasi/klik/mengetik membukanya)
- [ ] Kebiasaan: centang satu → turun ke bawah dengan animasi; batal centang → naik lagi; widget Dashboard sama
- [ ] Tambah tugas cepat: ketik judul + Enter; di tab "Hari ini" tenggat otomatis hari ini; tombol Urungkan menghapusnya
- [ ] Logo: ikon aplikasi terpasang (layar utama), favicon tab, logo di sidebar dan halaman masuk tampil petir
- [ ] Mode gelap di semua halaman terbaca jelas; coba juga zoom 200% dan layar < 360px
- [ ] Pembaca layar (VoiceOver/TalkBack/NVDA): palet, dialog, dan daftar tugas diumumkan dengan benar
- [ ] Tes isolasi data dua akun (T1–T63 di `docs/test-isolation.md`) dengan Firebase asli

## Struktur
    index.html            shell (sidebar, topbar, bottom nav, root toast/modal)
    css/style.css         design tokens + komponen   | css/print.css  dasar cetak A4
    js/app.js             boot: tema, shell, router
    js/router.js          router hash (#/tasks?q=..), lazy-load modul, guard untuk Auth (Phase 2)
    js/nav.js             tabel rute tunggal (menu sidebar & bottom nav dibuat dari sini)
    js/store.js           state minimal (user, prefs, online, badges)
    js/i18n/id.js         semua teks UI Bahasa Indonesia
    js/components/        ui.js, toast.js, modal.js, popover.js
    js/modules/           satu file per halaman (sebagian masih placeholder)
    js/utils/             helpers.js, date.js (zona waktu), theme.js

## Cara menambah halaman
1. Buat `js/modules/xxx.js` yang meng-export `render(container, ctx)` (boleh mengembalikan fungsi cleanup).
2. Daftarkan di `js/nav.js` (`sidebar`/`bottom`/`more` menentukan posisi menu).

## Checklist uji Phase 1
- [ ] Buka `#/overview`; semua 8 menu sidebar berpindah halaman, menu aktif ter-highlight
- [ ] Refresh di `#/goals` tetap membuka Target (tidak 404)
- [ ] `#/rute-ngawur` kembali ke Ringkasan
- [ ] Ctrl/⌘+K memfokuskan pencarian; Enter membuka `#/tasks?q=...`
- [ ] Ikon Lucide tampil di sidebar, bell, dan bottom nav (jika tidak, cek koneksi/CDN)
- [ ] Pengaturan → Terang / Gelap / Ikuti perangkat bekerja dan bertahan setelah refresh (tanpa kedipan)
- [ ] Tombol "Ciutkan sidebar" bekerja dan diingat setelah refresh
- [ ] Lebar < 768px: sidebar hilang, bottom nav 5 item; "Lainnya" membuka menu Proyek/Kebiasaan/Laporan/Pengaturan
- [ ] Lebar 768–1023px: sidebar otomatis menjadi rail ikon
- [ ] `#/design-system`: toast (+Urungkan), modal (bottom sheet di mobile), dialog hapus, dialog keluar tanpa simpan; Esc menutup; Tab terkunci di dalam dialog
- [ ] Matikan jaringan: indikator sidebar berubah "Offline" dan muncul toast

## Catatan
- Inter di-host sendiri (`assets/fonts`, subset Latin, lisensi OFL). Tailwind **tidak dipakai lagi** (seluruh gaya ada di `css/style.css`), jadi tidak ada langkah build maupun kompilasi.
- Menu Learning/Expenses sengaja belum ada (v1.1, keputusan D4).
