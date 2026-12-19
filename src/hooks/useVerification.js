import { useCallback, useEffect, useState } from "react";
import { verify } from "../core/api.js";

/* state: { phase: "loading" | "found" | "missing" | "error", data } ; a newer id cancels the older request */
export function useVerification(id) {
  const [state, setState] = useState({ phase: "loading", data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    setState({ phase: "loading", data: null });
    verify(id, ctl.signal).then((r) => {
      if (ctl.signal.aborted) return;
      if (r.credential) setState({ phase: "found", data: r });
      else if (["format", "typo", "notfound"].includes(r.error)) setState({ phase: "missing", data: r });
      else setState({ phase: "error", data: r });
    }).catch(() => {});
    return () => ctl.abort();
  }, [id, tick]);
  const retry = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, retry };
}
