import { useCallback, useEffect, useRef, useState } from "react";
import { admin } from "../core/api.js";

/* the credentials of one program for the admin table; act() runs an action and reloads */
export function useCredentials(program, onError) {
  const [creds, setCreds] = useState(null);
  const [error, setError] = useState("");
  const seq = useRef(0);
  const err = useRef(onError); err.current = onError;
  const load = useCallback(async () => {
    if (!program) return;
    const n = ++seq.current;
    setError("");
    try { const j = await admin("creds", { program }); if (n === seq.current) setCreds(j.creds); }
    catch (e) { if (n === seq.current) { setError(e.message); err.current?.(e); } }
  }, [program]);
  useEffect(() => { setCreds(null); load(); }, [load]);
  const act = useCallback(async (action, data) => { await admin(action, data); await load(); }, [load]);
  return { creds, error, load, act };
}
