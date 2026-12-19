import { useCallback, useEffect, useState } from "react";
import { programs } from "../core/api.js";

/* the public program list and totals for the home page: { phase: "loading" | "ready" | "error", reg, retry } */
export function usePrograms() {
  const [s, setS] = useState({ phase: "loading", reg: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    setS((o) => ({ ...o, phase: "loading" }));
    programs(ctl.signal).then((r) => { if (!ctl.signal.aborted) setS(r.ok ? { phase: "ready", reg: r } : { phase: "error", reg: null }); }).catch(() => {});
    return () => ctl.abort();
  }, [tick]);
  return { ...s, retry: useCallback(() => setTick((n) => n + 1), []) };
}
