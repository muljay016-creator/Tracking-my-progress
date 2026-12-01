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
  user: null,                 // diisi oleh Auth (Phase 2)
  prefs: { timezone: 'Asia/Jakarta' },
  online: navigator.onLine,
  badges: {}                  // contoh: { tasks: 12 } -> diisi dari data nyata (Phase 3)
});
