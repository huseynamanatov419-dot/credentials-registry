import { useCallback, useEffect, useState } from "react";
import { admin, dropLegacyToken } from "../core/api.js";

/* { status, signed, signIn(password, first, remember, setupSecret) -> "ok" | "mfa", verifyCode(code), signOut() }
   The session is an HttpOnly cookie set by the server; whether it is valid comes back with "status".
   With two-step sign-in on, the password returns "mfa" and verifyCode() finishes the sign-in. */
export function useAdminAuth() {
  const [status, setStatus] = useState(null);
  const [signed, setSigned] = useState(false);
  const [note, setNote] = useState("");
  const load = useCallback(() => {
    setStatus(null);
    admin("status").then((s) => { setStatus(s); setSigned(!!s.signed); }).catch((e) => setStatus({ error: e.message }));
  }, []);
  useEffect(() => { dropLegacyToken(); load(); }, [load]);
  const signIn = useCallback(async (password, first, remember = true, setupSecret = "") => {
    const j = await admin(first ? "setup" : "login", first ? { password, setupSecret, remember } : { password, remember });
    if (j.mfa) return "mfa";
    setSigned(true); return "ok";
  }, []);
  const verifyCode = useCallback(async (code) => {
    const j = await admin("mfa.verify", { code });
    if (j.recoveryLeft != null) setNote(String(j.recoveryLeft));
    setSigned(true);
  }, []);
  const signOut = useCallback(() => { admin("logout").catch(() => {}); setSigned(false); }, []);
  return { status, signed, signIn, verifyCode, signOut, reload: load, note };
}
