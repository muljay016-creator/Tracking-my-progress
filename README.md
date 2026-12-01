# Learning Tracker — Phase 1 (Foundation)

Isi fase ini: struktur proyek, design system (token Figma, light/dark), layout, sidebar desktop,
navigasi bawah mobile, router hash, dan komponen dasar (toast, modal/sheet, dialog konfirmasi, skeleton,
empty/error state). Firebase, data, dan fitur bisnis dimulai di Phase 2 dan seterusnya.

## Menjalankan (lokal)
ES Modules **tidak jalan lewat `file://`**, jadi gunakan server lokal (butuh internet untuk Tailwind, Lucide, dan font Inter via CDN):

    cd learning-tracker
    python3 -m http.server 8080      # atau: VS Code → "Live Server"

Buka http://localhost:8080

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
- Inter dimuat dari Google Fonts; di-host sendiri pada Phase 8 (agar offline).
- Tailwind lewat CDN selama pengembangan; dikompilasi ke CSS statis pada Phase 8 (keputusan D12).
- Menu Learning/Expenses sengaja belum ada (v1.1, keputusan D4).
