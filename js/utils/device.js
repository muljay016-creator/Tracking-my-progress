// Mode perangkat: pribadi (cache offline persisten) vs bersama (cache memori). Ditentukan oleh "Ingat saya" saat login.
import { setPersistenceWanted, persistenceWanted, cacheMode } from '../firebase/firestore.js';
export { persistenceWanted, cacheMode };
// true → pemanggil harus memuat ulang halaman agar Firestore dibuat ulang dengan cache yang sesuai.
export const applyDeviceMode = personal => setPersistenceWanted(personal);
