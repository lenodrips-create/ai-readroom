// Shared state for the running page: a counter that tells views to load again, and a way for actions to navigate.
type Listener = () => void;
const listeners = new Set<Listener>();
const caches = new Set<Listener>();
let version = 0;
let navigate: (path: string) => void = () => {};

export const inBrowser = typeof window !== "undefined";
export const subscribe = (fn: Listener) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getVersion = () => version;
/** Forgets remembered results without reloading what is on screen. Use before moving to another page. */
export const forget = () => caches.forEach((clear) => clear());
/** Forgets remembered results and loads everything on screen again. */
export const refresh = () => { forget(); version++; listeners.forEach((fn) => fn()); };
export const setNavigate = (fn: typeof navigate) => { navigate = fn; };
export const go = (path: string) => navigate(path);

/** Remembers one result until the next refresh, in the browser only. Failures are not remembered. */
export function remember<T>(load: () => Promise<T>) {
  let kept: Promise<T> | null = null;
  caches.add(() => { kept = null; });
  return () => {
    if (!inBrowser) return load();
    return kept ??= load().catch((e) => { kept = null; throw e; });
  };
}
