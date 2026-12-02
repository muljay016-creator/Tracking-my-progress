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
| T5 | `run('tulis subkoleksi belum dibuka', () => f.setDoc(f.doc(f.db,'users','UID_A','goals','g1'),{title:'x'}))` | **DITOLAK** (goals baru dibuka di Phase 4) |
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

## Phase 3 — tugas & kategori (login sebagai User A; rules terbaru HARUS sudah di-Publish)

    const base = () => ({ title:'Uji', description:'', categoryId:null, goalId:null, projectId:null, priority:'medium', status:'todo',
      dueAt:null, dueDateKey:null, hasDueTime:false, estimatedMinutes:null, actualMinutes:null, notes:'',
      createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp() });
    const col = u => f.collection(f.db,'users',u,'tasks');

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T12 | `run('tugas sah (sendiri)', () => f.addDoc(col('UID_A'), base()))` | **DIIZINKAN** |
| T13 | `run('tugas di akun B', () => f.addDoc(col('UID_B'), base()))` | **DITOLAK** |
| T14 | `run('baca tugas B', () => f.getDocs(col('UID_B')))` | **DITOLAK** |
| T15 | `run('judul kosong', () => f.addDoc(col('UID_A'), {...base(), title:''}))` | **DITOLAK** |
| T16 | `run('status ngawur', () => f.addDoc(col('UID_A'), {...base(), status:'bebas'}))` | **DITOLAK** |
| T17 | `run('prioritas ngawur', () => f.addDoc(col('UID_A'), {...base(), priority:'urgent'}))` | **DITOLAK** |
| T18 | `run('selesai tanpa completedAt', () => f.addDoc(col('UID_A'), {...base(), status:'completed'}))` | **DITOLAK** |
| T19 | `run('completedAt pada todo', () => f.addDoc(col('UID_A'), {...base(), completedAt:f.serverTimestamp()}))` | **DITOLAK** |
| T20 | `run('selesai + completedAt', () => f.addDoc(col('UID_A'), {...base(), status:'completed', completedAt:f.serverTimestamp()}))` | **DIIZINKAN** |
| T21 | `run('field asing', () => f.addDoc(col('UID_A'), {...base(), admin:true}))` | **DITOLAK** |
| T22 | `run('estimasi negatif', () => f.addDoc(col('UID_A'), {...base(), estimatedMinutes:-5}))` | **DITOLAK** |
| T23 | `run('judul 201 karakter', () => f.addDoc(col('UID_A'), {...base(), title:'x'.repeat(201)}))` | **DITOLAK** |
| T24 | `run('kategori warna salah', () => f.addDoc(f.collection(f.db,'users','UID_A','categories'), {name:'X', color:'merah', createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp()}))` | **DITOLAK** |
| T25 | `run('kategori di akun B', () => f.addDoc(f.collection(f.db,'users','UID_B','categories'), {name:'X', color:'#112233', createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp()}))` | **DITOLAK** |

(Bersihkan dokumen uji T12/T20 lewat aplikasi — hapus tugas "Uji".)

## Phase 4 — target/goal (login sebagai User A; rules terbaru HARUS sudah di-Publish)

    const gb = () => ({ title:'Uji', description:'', periodType:'monthly', parentGoalId:null, startKey:'2026-12-01', endKey:'2026-12-31',
      status:'active', mode:'tasks', target:null, current:null, unit:'', pinned:false,
      createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp() });
    const gcol = u => f.collection(f.db,'users',u,'goals');

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T26 | `run('goal sah (sendiri)', () => f.addDoc(gcol('UID_A'), gb()))` | **DIIZINKAN** |
| T27 | `run('goal di akun B', () => f.addDoc(gcol('UID_B'), gb()))` | **DITOLAK** |
| T28 | `run('baca goal B', () => f.getDocs(gcol('UID_B')))` | **DITOLAK** |
| T29 | `run('periode ngawur', () => f.addDoc(gcol('UID_A'), {...gb(), periodType:'abadi'}))` | **DITOLAK** |
| T30 | `run('selesai < mulai', () => f.addDoc(gcol('UID_A'), {...gb(), endKey:'2026-11-01'}))` | **DITOLAK** |
| T31 | `run('manual tanpa target', () => f.addDoc(gcol('UID_A'), {...gb(), mode:'manual'}))` | **DITOLAK** |
| T32 | `run('manual sah', () => f.addDoc(gcol('UID_A'), {...gb(), mode:'manual', target:12, current:3, unit:'buku'}))` | **DIIZINKAN** |
| T33 | `run('North Star non-tahunan', () => f.addDoc(gcol('UID_A'), {...gb(), pinned:true}))` | **DITOLAK** |
| T34 | `run('status ngawur', () => f.addDoc(gcol('UID_A'), {...gb(), status:'selesai'}))` | **DITOLAK** |
| T35 | `run('field asing', () => f.addDoc(gcol('UID_A'), {...gb(), admin:true}))` | **DITOLAK** |
| T36 | `run('startKey salah panjang', () => f.addDoc(gcol('UID_A'), {...gb(), startKey:'2026-1-1'}))` | **DITOLAK** |

(Hapus target "Uji" hasil T26/T32 lewat aplikasi setelah selesai.)

## Metode 2 — Rules Playground (tanpa kode)
Firebase Console → Firestore → Rules → **Rules Playground**:
- Simulation type: `get`, Location: `/users/UID_B`, Authenticated: **on**, Provider: custom, UID: `UID_A` → **Denied**.
- Sama, tetapi UID `UID_B` → **Allowed**. Authenticated **off** → **Denied**.

## Catatan kejujuran
Rules ini belum saya jalankan terhadap Firebase asli dari lingkungan pengembangan saya (tanpa akses
jaringan/emulator). Hasil tabel di atas adalah yang DIHARAPKAN; mohon catat hasil aktual Anda.
Jika ada baris yang hasilnya berbeda, kirimkan baris dan pesan error-nya.
