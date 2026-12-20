import { useState } from "react";
import { admin, tokenStore } from "../../core/api.js";
import { Button } from "../../ui.jsx";

export default function Account({ a, say, guard }) {
  const [cur, setCur] = useState(""), [next, setNext] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const j = await admin("password", { password: cur, next }); tokenStore.set(j.token, tokenStore.remembered()); setCur(""); setNext(""); say(a.changed); }
    catch (er) { guard(er); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mt-8 max-w-[420px] rounded-xl border border-line bg-raised p-6">
      <h2 className="display text-[24px]">{a.changePw}</h2>
      <label className="mt-5 block text-[13px] font-medium" htmlFor="pa">{a.current}</label>
      <input id="pa" type="password" className="field mt-1.5" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
      <label className="mt-4 block text-[13px] font-medium" htmlFor="pb">{a.next}</label>
      <input id="pb" type="password" className="field mt-1.5" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={10} />
      <Button className="mt-5" disabled={busy || !cur || next.length < 10}>{a.change}</Button>
    </form>
  );
}
