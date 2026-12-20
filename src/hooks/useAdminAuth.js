import { useCallback, useEffect, useState } from "react";
import { admin, tokenStore } from "../core/api.js";

/* { status: null | {store, files, claimed} | {error}, signed, signIn(password, first), signOut() } */
export function useAdminAuth() {
  const [status, setStatus] = useState(null);
  const [signed, setSigned] = useState(() => !!tokenStore.get());
  const load = useCallback(() => { setStatus(null); admin("status").then(setStatus).catch((e) => setStatus({ error: e.message })); }, []);
  useEffect(load, [load]);
  const signIn = useCallback(async (password, first, remember = true, setupSecret = "") => {
    const j = await admin(first ? "setup" : "login", first ? { password, setupSecret } : { password });
    tokenStore.set(j.token, remember); setSigned(true);
  }, []);
  const signOut = useCallback(() => { tokenStore.set(""); setSigned(false); }, []);
  return { status, signed, signIn, signOut, reload: load };
}
