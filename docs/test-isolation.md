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

## Phase 6 — kebiasaan, proyek, jadwal tugas (login sebagai User A; rules terbaru HARUS sudah di-Publish)

    const hb = () => ({ title:'Uji', description:'', categoryId:null, frequency:'daily', days:[], targetCount:null, isActive:true,
      startKey:'2026-12-01', createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp() });
    const hcol = u => f.collection(f.db,'users',u,'habits');
    const lg = () => ({ habitId:'H1', dateKey:'2026-12-01', completed:true, notes:'', createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp() });
    const ldoc = (u,id) => f.doc(f.db,'users',u,'habitLogs',id);
    const pb = () => ({ title:'Uji', description:'', categoryId:null, status:'planning', startKey:'2026-12-01', deadlineKey:'2026-12-31',
      createdAt:f.serverTimestamp(), updatedAt:f.serverTimestamp() });
    const pcol = u => f.collection(f.db,'users',u,'projects');

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T37 | `run('habit sah', () => f.addDoc(hcol('UID_A'), hb()))` | **DIIZINKAN** |
| T38 | `run('habit di akun B', () => f.addDoc(hcol('UID_B'), hb()))` | **DITOLAK** |
| T39 | `run('frekuensi ngawur', () => f.addDoc(hcol('UID_A'), {...hb(), frequency:'tiap-jam'}))` | **DITOLAK** |
| T40 | `run('hari tertentu tanpa hari', () => f.addDoc(hcol('UID_A'), {...hb(), frequency:'weekdays', days:[]}))` | **DITOLAK** |
| T41 | `run('hari di luar 0-6', () => f.addDoc(hcol('UID_A'), {...hb(), frequency:'weekdays', days:[9]}))` | **DITOLAK** |
| T42 | `run('N×/minggu tanpa targetCount', () => f.addDoc(hcol('UID_A'), {...hb(), frequency:'weekly'}))` | **DITOLAK** |
| T43 | `run('targetCount 8', () => f.addDoc(hcol('UID_A'), {...hb(), frequency:'weekly', targetCount:8}))` | **DITOLAK** |
| T44 | `run('log ber-ID benar', () => f.setDoc(ldoc('UID_A','H1_2026-12-01'), lg()))` | **DIIZINKAN** |
| T45 | `run('log ber-ID salah (bisa duplikat)', () => f.setDoc(ldoc('UID_A','sembarang'), lg()))` | **DITOLAK** |
| T46 | `run('log di akun B', () => f.setDoc(ldoc('UID_B','H1_2026-12-01'), lg()))` | **DITOLAK** |
| T47 | `run('dateKey salah format', () => f.setDoc(ldoc('UID_A','H1_2026-1-1'), {...lg(), dateKey:'2026-1-1'}))` | **DITOLAK** |
| T48 | `run('proyek sah', () => f.addDoc(pcol('UID_A'), pb()))` | **DIIZINKAN** |
| T49 | `run('proyek di akun B', () => f.addDoc(pcol('UID_B'), pb()))` | **DITOLAK** |
| T50 | `run('status proyek ngawur', () => f.addDoc(pcol('UID_A'), {...pb(), status:'selesai-banget'}))` | **DITOLAK** |
| T51 | `run('tenggat < mulai', () => f.addDoc(pcol('UID_A'), {...pb(), deadlineKey:'2026-11-01'}))` | **DITOLAK** |
| T52 | `run('field asing', () => f.addDoc(pcol('UID_A'), {...pb(), admin:true}))` | **DITOLAK** |
| T53 | `run('jadwal bukan timestamp', () => f.addDoc(col('UID_A'), {...base(), scheduledStart:'10:00'}))` | **DITOLAK** (`base`/`col` dari bagian Phase 3) |
| T54 | `run('jadwal sah', () => f.addDoc(col('UID_A'), {...base(), scheduledStart:f.serverTimestamp(), scheduledEnd:f.serverTimestamp()}))` | **DIIZINKAN** |

(Hapus data uji — habit/proyek/tugas "Uji" — lewat aplikasi setelah selesai.)

## Phase 7 — aturan aplikasi (appRules) & laporan (login sebagai User A; rules terbaru HARUS sudah di-Publish)

    const uref = u => f.doc(f.db,'users',u);
    const T = () => f.serverTimestamp();

| # | Perintah | Hasil yang BENAR |
|---|---|---|
| T55 | `run('aturan sah', () => f.updateDoc(uref('UID_A'), {'appRules.nearThreshold':80, updatedAt:T()}))` | **DIIZINKAN** |
| T56 | `run('di luar rentang', () => f.updateDoc(uref('UID_A'), {'appRules.nearThreshold':100, updatedAt:T()}))` | **DITOLAK** |
| T57 | `run('aturan tak dikenal', () => f.updateDoc(uref('UID_A'), {'appRules.sembarang':1, updatedAt:T()}))` | **DITOLAK** |
| T58 | `run('tipe salah', () => f.updateDoc(uref('UID_A'), {'appRules.celebrate':'ya', updatedAt:T()}))` | **DITOLAK** |
| T59 | `run('pilihan tak dikenal', () => f.updateDoc(uref('UID_A'), {'appRules.motion':'ngebut', updatedAt:T()}))` | **DITOLAK** |
| T60 | `run('aturan akun B', () => f.updateDoc(uref('UID_B'), {'appRules.nearThreshold':80, updatedAt:T()}))` | **DITOLAK** |
| T61 | `run('hapus aturan (kembali bawaan)', () => f.updateDoc(uref('UID_A'), {'appRules.nearThreshold':f.deleteField(), updatedAt:T()}))` | **DIIZINKAN** |
| T62 | `run('laporan: tugas selesai pada rentang (sendiri)', () => f.getDocs(f.query(f.collection(f.db,'users','UID_A','tasks'), f.where('completedAt','>=',f.Timestamp.fromDate(new Date('2026-01-01'))), f.where('completedAt','<=',f.Timestamp.fromDate(new Date('2026-12-31'))), f.limit(5))))` | **DIIZINKAN** (jika console meminta indeks, kirimkan tautannya) |
| T63 | sama seperti T62 tetapi `'UID_B'` | **DITOLAK** |

## Metode 2 — Rules Playground (tanpa kode)
Firebase Console → Firestore → Rules → **Rules Playground**:
- Simulation type: `get`, Location: `/users/UID_B`, Authenticated: **on**, Provider: custom, UID: `UID_A` → **Denied**.
- Sama, tetapi UID `UID_B` → **Allowed**. Authenticated **off** → **Denied**.

## Catatan kejujuran
Rules ini belum saya jalankan terhadap Firebase asli dari lingkungan pengembangan saya (tanpa akses
jaringan/emulator). Hasil tabel di atas adalah yang DIHARAPKAN; mohon catat hasil aktual Anda.
Jika ada baris yang hasilnya berbeda, kirimkan baris dan pesan error-nya.
