import { useEffect, useState } from "react";
import { ShieldCheck, Copy, Check, HardDrive } from "lucide-react";
import { admin } from "../../core/api.js";
import { Button } from "../../ui.jsx";
import QR from "../../components/QR.jsx";

/* recovery codes, shown once */
function Codes({ a, codes, onDone }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(codes.join("\n")); setCopied(true); } catch { /* the user can select them */ } };
  return (
    <div role="alert" className="mt-4 rounded-lg border border-gold/40 bg-sunk p-4">
      <p className="text-[13px] text-muted">{a.mfa.saved}</p>
      <ol className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-[14px]">{codes.map((c) => <li key={c}>{c}</li>)}</ol>
      <div className="mt-4 flex gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={copy}>{copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? a.mfa.copied : a.mfa.copy}</Button>
        <Button type="button" size="sm" onClick={onDone}>{a.mfa.done}</Button>
      </div>
    </div>
  );
}

function Mfa({ a, say, guard }) {
  const [on, setOn] = useState(null), [setup, setSetup] = useState(null), [codes, setCodes] = useState(null);
  const [code, setCode] = useState(""), [pw, setPw] = useState(""), [busy, setBusy] = useState(false), [mode, setMode] = useState("");
  useEffect(() => { admin("status").then((s) => setOn(!!s.mfa)).catch(() => setOn(false)); }, []);
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { guard(e); } finally { setBusy(false); } };
  const reset = () => { setCode(""); setPw(""); setMode(""); setSetup(null); };
  const begin = () => run(async () => { setSetup(await admin("mfa.begin")); setMode("enable"); });
  const enable = (e) => { e.preventDefault(); run(async () => { const j = await admin("mfa.enable", { code, password: pw }); setCodes(j.recovery); setOn(true); reset(); say(a.mfa.enabled); }); };
  const change = (e) => { e.preventDefault(); run(async () => {
    const j = await admin(mode === "disable" ? "mfa.disable" : "mfa.recovery", { code, password: pw });
    if (mode === "disable") { setOn(false); say(a.mfa.disabled); } else setCodes(j.recovery);
    reset();
  }); };
  return (
    <section className="mt-8 max-w-[520px] rounded-xl border border-line bg-raised p-6" aria-labelledby="mfa-t">
      <div className="flex items-center justify-between gap-3">
        <h2 id="mfa-t" className="display flex items-center gap-2 text-[24px]"><ShieldCheck size={20} className="text-seal" aria-hidden />{a.mfa.title}</h2>
        {on != null && <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${on ? "bg-ok/15 text-ok" : "bg-sunk text-muted"}`}>{on ? a.mfa.on : a.mfa.off}</span>}
      </div>
      <p className="mt-2 text-[13.5px] text-muted">{a.mfa.lead}</p>
      {codes && <Codes a={a} codes={codes} onDone={() => setCodes(null)} />}
      {on === false && !mode && <Button className="mt-4" onClick={begin} disabled={busy}>{a.mfa.start}</Button>}
      {on && !mode && <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => setMode("recovery")}>{a.mfa.newCodes}</Button>
        <Button variant="ghost" onClick={() => setMode("disable")}>{a.mfa.disable}</Button>
      </div>}
      {mode && (
        <form onSubmit={mode === "enable" ? enable : change} className="mt-4">
          {mode === "enable" && setup && <>
            <p className="text-[13px] text-muted">{a.mfa.scan}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="rounded-lg bg-white p-3"><QR text={setup.uri} className="h-40 w-40" label={a.mfa.title} /></div>
              <code className="break-all rounded bg-sunk px-2 py-1 font-mono text-[13px]">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</code>
            </div>
          </>}
          <label className="mt-4 block text-[13px] font-medium" htmlFor="mfa-code">{a.mfa.code}</label>
          <input id="mfa-code" className="field mt-1.5 font-mono tracking-[0.2em]" value={code} onChange={(e) => setCode(e.target.value.slice(0, 16))} autoComplete="one-time-code" inputMode="text" />
          <label className="mt-4 block text-[13px] font-medium" htmlFor="mfa-pw">{a.mfa.password}</label>
          <input id="mfa-pw" type="password" className="field mt-1.5" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          <div className="mt-4 flex gap-2">
            <Button disabled={busy || code.replace(/\s/g, "").length < 6 || !pw}>{mode === "enable" ? a.mfa.enable : mode === "disable" ? a.mfa.disable : a.mfa.newCodes}</Button>
            <Button type="button" variant="ghost" onClick={reset}>{a.mfa.cancel}</Button>
          </div>
        </form>
      )}
    </section>
  );
}

/* where files live, whether uploads are scanned, and moving the older public files into the private store */
function Storage({ a, say, guard }) {
  const [st, setSt] = useState(null), [left, setLeft] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { admin("status").then(setSt).catch(() => {}); }, []);
  const move = async () => {
    setBusy(true); let moved = 0, failed = 0;
    try {
      for (let k = 0; k < 200; k++) {
        const j = await admin("files.privatize"); moved += j.moved; failed += j.failed; setLeft(j.left);
        if (!j.left || !j.moved) break;
      }
      say(a.store.moved(moved, failed));
    } catch (e) { guard(e); } finally { setBusy(false); setLeft(null); }
  };
  if (!st) return null;
  return (
    <section className="mt-8 max-w-[520px] rounded-xl border border-line bg-raised p-6" aria-labelledby="st-t">
      <h2 id="st-t" className="display flex items-center gap-2 text-[24px]"><HardDrive size={20} className="text-seal" aria-hidden />{a.store.title}</h2>
      <p className={`mt-2 text-[13.5px] ${st.filesPrivate ? "text-muted" : "text-gold"}`}>{st.filesPrivate ? a.store.private : a.store.public}</p>
      <p className={`mt-1 text-[13.5px] ${st.scanning ? "text-muted" : "text-gold"}`}>{st.scanning ? a.store.scanOn : a.store.scanOff}</p>
      {st.filesPrivate && <Button className="mt-4" variant="ghost" onClick={move} disabled={busy}>{busy && left != null ? a.store.moving(left) : a.store.move}</Button>}
    </section>
  );
}

export default function Account({ a, say, guard }) {
  const [cur, setCur] = useState(""), [next, setNext] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await admin("password", { password: cur, next }); setCur(""); setNext(""); say(a.changed); }
    catch (er) { guard(er); } finally { setBusy(false); }
  };
  return (
    <>
      <form onSubmit={submit} className="mt-8 max-w-[420px] rounded-xl border border-line bg-raised p-6">
        <h2 className="display text-[24px]">{a.changePw}</h2>
        <label className="mt-5 block text-[13px] font-medium" htmlFor="pa">{a.current}</label>
        <input id="pa" type="password" className="field mt-1.5" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
        <label className="mt-4 block text-[13px] font-medium" htmlFor="pb">{a.next}</label>
        <input id="pb" type="password" className="field mt-1.5" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={10} />
        <Button className="mt-5" disabled={busy || !cur || next.length < 10}>{a.change}</Button>
      </form>
      <Mfa a={a} say={say} guard={guard} />
      <Storage a={a} say={say} guard={guard} />
    </>
  );
}
