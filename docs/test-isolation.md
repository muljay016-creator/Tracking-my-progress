# Pengujian Isolasi Data Antar Pengguna (Phase 2)

Tujuan: membuktikan User A **tidak dapat** membaca atau mengubah data User B, dan pengguna anonim
tidak dapat membaca apa pun. Lakukan SETELAH rules dipublikasikan.

## Persiapan
1. Daftarkan **dua akun**: `a@contoh.com` (User A) dan `b@contoh.com` (User B).
2. Catat UID masing-masing: Pengaturan → "ID akun" (atau Firebase Console → Authentication → Users).
   Sebut `UID_A` dan `UID_B`.

## Metode 1 — Konsol browser (aplikasi asli, rules asli)
Login sebagai **User A**, buka DevTools (F12) → Console. Tempel satu per satu:

    const f = await import('./js/firebase/firestore.js');
    const run = async (label, fn) => { try { await fn(); console.log('DIIZINKAN ', label); } catch (e) { console.log('DITOLAK   ', label, '→', e.code); } };

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T1 | `run('baca profil sendiri', () => f.getDoc(f.doc(f.db,'users','UID_A')))` | **DIIZINKAN** |
| T2 | `run('baca profil B', () => f.getDoc(f.doc(f.db,'users','UID_B')))` | **DITOLAK** permission-denied |
| T3 | `run('ubah profil B', () => f.updateDoc(f.doc(f.db,'users','UID_B'),{name:'diretas'}))` | **DITOLAK** |
| T4 | `run('buat profil di UID lain', () => f.setDoc(f.doc(f.db,'users','UID_BARU'),{name:'x'}))` | **DITOLAK** |
| T5 | `run('tulis subkoleksi sendiri', () => f.setDoc(f.doc(f.db,'users','UID_A','tasks','t1'),{title:'x'}))` | **DITOLAK** (subkoleksi belum dibuka) |
| T6 | `run('ubah uid sendiri', () => f.updateDoc(f.doc(f.db,'users','UID_A'),{uid:'lain'}))` | **DITOLAK** |
| T7 | `run('nama 200 karakter', () => f.updateDoc(f.doc(f.db,'users','UID_A'),{name:'x'.repeat(200),updatedAt:f.serverTimestamp()}))` | **DITOLAK** |
| T8 | `run('field tak dikenal', () => f.updateDoc(f.doc(f.db,'users','UID_A'),{admin:true,updatedAt:f.serverTimestamp()}))` | **DITOLAK** |
| T9 | `run('ubah createdAt', () => f.updateDoc(f.doc(f.db,'users','UID_A'),{createdAt:f.serverTimestamp(),updatedAt:f.serverTimestamp()}))` | **DITOLAK** |
| T10 | `run('ganti nama sah', () => f.updateDoc(f.doc(f.db,'users','UID_A'),{name:'Nama Baru',updatedAt:f.serverTimestamp()}))` | **DIIZINKAN** |

Lalu **Keluar** (anonim), buka Console di halaman login dan ulangi:

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T11 | `run('anonim baca A', () => f.getDoc(f.doc(f.db,'users','UID_A')))` | **DITOLAK** |

Ulangi T2–T3 dari sisi **User B** terhadap `UID_A`: harus **DITOLAK**.

## Metode 2 — Rules Playground (tanpa kode)
Firebase Console → Firestore → Rules → **Rules Playground**:
- Simulation type: `get`, Location: `/users/UID_B`, Authenticated: **on**, Provider: custom, UID: `UID_A` → **Denied**.
- Sama, tetapi UID `UID_B` → **Allowed**. Authenticated **off** → **Denied**.

## Catatan kejujuran
Rules ini belum saya jalankan terhadap Firebase asli dari lingkungan pengembangan saya (tanpa akses
jaringan/emulator). Hasil tabel di atas adalah yang DIHARAPKAN; mohon catat hasil aktual Anda.
Jika ada baris yang hasilnya berbeda, kirimkan baris dan pesan error-nya.
