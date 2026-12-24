import { useCallback, useEffect, useState } from "react";
import { admin, dropLegacyToken } from "../core/api.js";

/* { status: null | {store, files, claimed, signed} | {error}, signed, signIn(password, first), signOut() }
   The session is an HttpOnly cookie set by the server; whether it is valid comes back with "status". */
export function useAdminAuth() {
  const [status, setStatus] = useState(null);
  const [signed, setSigned] = useState(false);
  const load = useCallback(() => {
    setStatus(null);
    admin("status").then((s) => { setStatus(s); setSigned(!!s.signed); }).catch((e) => setStatus({ error: e.message }));
  }, []);
  useEffect(() => { dropLegacyToken(); load(); }, [load]);
  const signIn = useCallback(async (password, first, remember = true, setupSecret = "") => {
    await admin(first ? "setup" : "login", first ? { password, setupSecret, remember } : { password, remember });
    setSigned(true);
  }, []);
  const signOut = useCallback(() => { admin("logout").catch(() => {}); setSigned(false); }, []);
  return { status, signed, signIn, signOut, reload: load };
}
