# Panduan Konfigurasi Firebase (Phase 2)

Semua langkah memakai paket gratis (Spark). Tidak perlu kartu kredit atau Node.js.

## 1. Buat proyek
1. Buka https://console.firebase.google.com → **Add project** → beri nama (mis. `learning-tracker`).
2. Google Analytics boleh dimatikan (tidak dipakai).

## 2. Daftarkan aplikasi web
1. Di halaman proyek klik ikon **Web (`</>`)** → beri nama aplikasi → **Register app**.
   Tidak perlu mencentang "Firebase Hosting" (kita memakai GitHub Pages).
2. Salin objek `firebaseConfig`. Isi **empat** nilai ini ke `js/firebase/config.js`:
   `apiKey`, `authDomain`, `projectId`, `appId`.
   > `apiKey` web bukan rahasia; keamanan data ada di Security Rules (langkah 5).

## 3. Aktifkan Authentication
Build → **Authentication** → Get started → tab **Sign-in method** → **Email/Password** → Enable → Save.
(Biarkan "Email link/passwordless" mati.)

## 4. Buat database Firestore
Build → **Firestore Database** → Create database →
- Lokasi: `asia-southeast2 (Jakarta)` (tidak bisa diubah nanti).
- Mode: **Production mode** (jangan test mode).

## 5. Publikasikan Security Rules
Firestore → tab **Rules** → hapus isi bawaan → tempel seluruh isi `firestore.rules` → **Publish**.
Pastikan tidak ada pesan error merah di editor.

## 6. Authorized domains
Authentication → Settings → **Authorized domains**. `localhost` sudah ada. Untuk produksi (Phase 10)
tambahkan `USERNAME.github.io`.

## 7. (Disarankan) Batasi API key
Google Cloud Console → APIs & Services → Credentials → pilih "Browser key" proyek Anda →
**Application restrictions: Websites** → tambahkan `http://localhost:8080/*` dan (nanti) `https://USERNAME.github.io/*`.

## 8. Jalankan
    python3 -m http.server 8080   # di folder learning-tracker
Buka http://localhost:8080 → daftar akun → Anda diarahkan ke Ringkasan.
Di Firebase Console → Firestore → data harus muncul di `users/{uid}`.

## Pemecahan masalah
| Gejala | Penyebab umum |
|---|---|
| Banner "Firebase belum dikonfigurasi" | `config.js` masih berisi `ISI_...` |
| "Login email/password belum diaktifkan" | Langkah 3 belum dilakukan |
| "Firestore belum dibuat" / "Akses ditolak" setelah daftar | Langkah 4/5 belum dilakukan atau rules belum di-Publish |
| `auth/unauthorized-domain` | Domain belum ada di Authorized domains |
| Daftar berhasil tetapi nama kosong | Lihat console browser (F12); kirimkan error-nya |

## Setiap kali `firestore.rules` berubah (Phase 3 menambah aturan tugas & kategori)
Firestore → Rules → ganti seluruh isi dengan `firestore.rules` terbaru → **Publish**.
Tanpa ini, halaman Tugas menampilkan "Akses ditolak oleh Security Rules".

## Indeks
Phase 3 hanya memakai query satu-field, jadi tidak perlu indeks komposit. Jika suatu saat console
browser menampilkan error "The query requires an index" beserta tautan, buka tautannya, klik **Create**,
lalu kirimkan pesan error tersebut kepada saya.

## Phase 7: yang perlu diperhatikan
- **Publish ulang `firestore.rules`** — profil kini boleh memuat `appRules` (divalidasi per-aturan).
- Laporan memakai query rentang pada satu field (`completedAt >= … <= …`) sehingga tidak perlu indeks komposit. Jika console menampilkan
  "The query requires an index" beserta tautan, buka tautannya, klik **Create**, lalu kirimkan pesannya kepada saya.
- Jika Anda menambah aturan baru di `js/config/rules-schema.js`, jalankan `node scripts/gen-rules.mjs` lalu publish ulang rules.
