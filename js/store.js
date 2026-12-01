// State aplikasi minimal (pub/sub). Data bisnis akan masuk lewat services di fase berikutnya.
export function createStore(initial) {
  let state = { ...initial };
  const subs = new Set();
  return {
    get: () => state,
    set(patch) { state = { ...state, ...patch }; subs.forEach(fn => fn(state)); },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
  };
}

export const appStore = createStore({
  user: null,                 // { uid, name, email } — diisi oleh Auth
  profile: null,              // dokumen users/{uid}
  authReady: false, configMissing: false, profileError: false,
  prefs: { timezone: 'Asia/Jakarta' },
  online: navigator.onLine,
  badges: {}                  // contoh: { tasks: 12 } -> diisi dari data nyata (Phase 3)
});
