# Panduan PWA & Offline (Phase 8)

## Cara kerjanya
| Lapisan | Apa yang disimpan | Di mana | Dihapus kapan |
|---|---|---|---|
| Service Worker | Tampilan aplikasi (HTML/CSS/JS/font/ikon) + pustaka CDN (Firebase SDK, Lucide) | Cache Storage (`lt-shell-<versi>`, `lt-runtime-v1`) | Versi baru aktif (cache lama dihapus) |
| Firestore persistence | Salinan data Anda + antrean penulisan | IndexedDB (`firestore/...`) | Keluar / "Hapus data offline" |
| Firebase Auth | Sesi login | IndexedDB (`firebaseLocalStorage`) atau sesi (jika "Ingat saya" mati) | Keluar |

**Tidak pernah di-cache oleh Service Worker:** semua permintaan ke `*.googleapis.com` (Auth, Firestore, token). Itu aturan dalam kode (`RUNTIME_HOSTS` hanya berisi `www.gstatic.com` dan `cdn.jsdelivr.net`).

## Mode perangkat
- **Pribadi** (masuk dengan "Ingat saya"): cache persisten multi-tab → bisa dipakai offline, perubahan offline tersimpan walau tab ditutup.
- **Bersama** (masuk tanpa "Ingat saya"): cache memori → tidak ada data tersisa di IndexedDB, tetapi perubahan offline hilang bila tab ditutup sebelum online.
Mode ditentukan saat masuk dan disimpan di `localStorage['lt.persist']` (1/0). Mengubahnya memuat ulang halaman sekali (Firestore harus diinisialisasi ulang).

## Alur penulisan
`write()` (di `js/firebase/firestore.js`) membungkus setiap penulisan: offline → dianggap tersimpan lokal segera; online → menunggu konfirmasi server maksimal 4 detik
(penolakan cepat oleh Security Rules tampil sebagai error di form); lewat dari itu UI melanjutkan dan kegagalan susulan muncul sebagai toast "Perubahan gagal disimpan di server".
Pembuatan dokumen memakai ID yang dibuat di klien (`doc(collection)`), jadi tidak menunggu server untuk mengetahui ID.

## Pengujian manual di Chrome
1. Jalankan `python3 -m http.server 8080` → http://localhost:8080 (SW aktif di localhost & HTTPS).
2. DevTools → Application: periksa **Manifest**, **Service Workers**, **Cache Storage**, **IndexedDB**.
3. Network → centang **Offline**, muat ulang (Ctrl+R): aplikasi harus terbuka. Buat/selesaikan tugas → banner "(N menunggu)". Hapus centang Offline → banner hilang.
4. Simulasi pembaruan: ubah teks di satu file, `node scripts/gen-sw.mjs`, muat ulang → toast "Versi baru tersedia". (DevTools → Service Workers → "Update on reload" mempermudah.)
5. Lighthouse → centang Progressive Web App/Installable → Analyze.

## Pemecahan masalah
| Gejala | Penyebab/solusi |
|---|---|
| Halaman tidak terbuka offline pertama kali | SW belum aktif. Buka sekali saat online lalu muat ulang (butuh HTTPS atau localhost). |
| Perubahan kode tidak muncul | SW menyajikan cache dulu. Tunggu toast "Versi baru tersedia" atau DevTools → Application → Service Workers → Unregister + hapus Cache Storage. |
| Ikon (Lucide) tidak tampil offline | Belum pernah dimuat saat online (CDN). Buka sekali saat online. |
| "Data lokal belum dapat dihapus karena tab lain masih terbuka" | Tutup semua tab aplikasi lalu muat ulang, atau hapus manual: DevTools → Application → Storage → Clear site data. |
| Jumlah "Selesai" kosong/berubah saat offline | `getCountFromServer` butuh server; aplikasi memakai jumlah yang termuat. |
| Perubahan ditolak setelah online | Lihat toast kesalahan; biasanya Security Rules belum di-publish ulang (`firestore.rules` terbaru). |
