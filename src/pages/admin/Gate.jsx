import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "../../ui.jsx";

export default function Gate({ a, first, setupOpen, signIn }) {
  const [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);
  const [secret, setSecret] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    if (first && pw !== pw2) return setErr(a.mismatch);
    setBusy(true);
    try { await signIn(pw, first, remember, secret); } catch (er) { setErr(er.message); } finally { setBusy(false); }
  };
  if (first && !setupOpen) return (
    <div role="alert" className="mx-auto mt-6 max-w-[440px] rounded-xl border border-line bg-raised p-8">
      <KeyRound className="text-seal" aria-hidden />
      <h1 className="display mt-4 text-[30px] leading-tight">{a.setTitle}</h1>
      <p className="mt-3 text-[14.5px] text-muted">{a.setupClosed}</p>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="mx-auto mt-6 max-w-[440px] rounded-xl border border-line bg-raised p-8 shadow-[0_30px_60px_-40px_rgba(27,37,64,.5)]">
      <KeyRound className="text-seal" aria-hidden />
      <h1 className="display mt-4 text-[30px] leading-tight">{first ? a.setTitle : a.enter}</h1>
      <p className="mt-2 text-[14px] text-muted">{first ? a.setLead : a.signInLead}</p>
      <label className="mt-6 block text-[13px] font-medium" htmlFor="pw">{a.password}</label>
      <input id="pw" type="password" className="field mt-1.5" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={first ? "new-password" : "current-password"} autoFocus aria-invalid={!!err} aria-describedby={err ? "pw-err" : undefined} />
      {first && <>
        <label className="mt-4 block text-[13px] font-medium" htmlFor="setup-secret">{a.setupSecret}</label>
        <input id="setup-secret" type="password" className="field mt-1.5" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" aria-describedby="setup-hint" />
        <span id="setup-hint" className="mt-1.5 block text-[12.5px] text-muted">{a.setupSecretHint}</span>
        <label className="mt-4 block text-[13px] font-medium" htmlFor="pw2">{a.again}</label>
        <input id="pw2" type="password" className="field mt-1.5" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" aria-invalid={!!err} />
      </>}
      <label className="mt-5 flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-seal)]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        <span><span className="block text-[14px] font-medium">{a.remember}</span><span className="block text-[12.5px] text-muted">{a.rememberHint}</span></span>
      </label>
      {err && <div id="pw-err" role="alert" className="mt-4 text-[13.5px] text-bad">{err}</div>}
      <Button className="mt-6 w-full" disabled={busy || pw.length < (first ? 10 : 1) || (first && !secret)}>{busy && <Loader2 size={16} className="spin" aria-hidden />}{first ? a.setBtn : a.signIn}</Button>
    </form>
  );
}
