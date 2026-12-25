import { useEffect, useState, useSyncExternalStore } from "react";
import { getVersion, subscribe } from "@/data/store";

/** Loads a value in the browser, and again after each refresh. Keeps the last value if loading fails. */
export function useData<T, I>(load: () => Promise<T>, initial: I): T | I {
  const [value, setValue] = useState<T | I>(initial);
  const version = useSyncExternalStore(subscribe, getVersion, () => 0);
  useEffect(() => {
    let current = true;
    load().then((v) => { if (current) setValue(() => v); }, (e) => console.error("[readroom] could not load", e));
    return () => { current = false; };
  }, [load, version]);
  return value;
}
