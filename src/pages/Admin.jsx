import { useEffect, useMemo, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { KeyRound, LogOut, Plus, Upload, FileDown, QrCode, FileStack, Search, ExternalLink, Ban, RotateCcw, Trash2, Pencil, Check, X, Loader2, AlertTriangle, Database, Paperclip } from "lucide-react";
import { go } from "../store.jsx";
import { admin } from "../core/api.js";
import { tierOf, PASS } from "../core/id.js";
import { parseTable, toPeople, toCsv, save, canvaCsv, qrZip, splitByIds } from "../core/files.js";
import { verifyUrl } from "../core/brand.js";
import { Logo, Button, Kicker, TierBadge } from "../ui.jsx";
import { T } from "../content/i18n.js";

const t = T.en;
const getTok = () => { try { return localStorage.getItem("cv-token") || ""; } catch { return ""; } };
const setTok = (v) => { try { v ? localStorage.setItem("cv-token", v) : localStorage.removeItem("cv-token"); } catch {} };

export default function Admin() {
  const [st, setSt] = useState(null);
  const [signed, setSigned] = useState(!!getTok());
  useEffect(() => { admin("status").then(setSt).catch((e) => setSt({ error: e.message })); }, []);
  useEffect(() => { document.title = "Admin · Credentials"; }, []);
  return (
    <div className="min-h-screen bg-paper" lang="en">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4"><Logo /><span className="rounded bg-seal px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white">Admin</span></div>
          {signed && <Button variant="ghost" size="sm" onClick={() => { setTok(""); setSigned(false); }}><LogOut size={15} />Sign out</Button>}
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8">
        {!st && <Spin />}
        {st && !st.store && <NoStore />}
        {st?.store && !signed && <Gate claimed={st.claimed} onIn={() => setSigned(true)} />}
        {st?.store && signed && <Panel files={st.files} onOut={() => { setTok(""); setSigned(false); }} />}
      </main>
    </div>
  );
}

const Spin = () => <div className="grid min-h-[40vh] place-items-center"><Loader2 className="spin text-muted" /></div>;

function NoStore() {
  return (
    <div className="mx-auto max-w-[620px] rounded-xl border border-line bg-raised p-8">
      <Database className="text-seal" />
      <h1 className="display mt-4 text-[30px] leading-tight">Connect the registry store</h1>
      <p className="mt-3 text-[15px] text-muted">The site is showing sample records. To issue real certificates, open this project in Vercel → <b>Storage</b> → connect the Upstash (Redis) store and the Blob store, then redeploy. Come back here after that.</p>
    </div>
  );
}

function Gate({ claimed, onIn }) {
  const [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    if (!claimed && pw !== pw2) return setErr("The two passwords are not the same.");
    setBusy(true);
    try { const j = await admin(claimed ? "login" : "setup", { password: pw }); setTok(j.token); onIn(); }
    catch (er) { setErr(er.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-[440px] rounded-xl border border-line bg-raised p-8 shadow-[0_30px_60px_-40px_rgba(16,50,74,.5)]">
      <KeyRound className="text-seal" />
      <h1 className="display mt-4 text-[30px] leading-tight">{claimed ? "Sign in" : "Set the admin password"}</h1>
      <p className="mt-2 text-[14px] text-muted">{claimed ? "Only the registry owner can issue or revoke certificates." : "This happens once. Choose a password of at least 10 characters; it is stored only as a hash."}</p>
      <label className="mt-6 block text-[13px] font-medium" htmlFor="pw">Password</label>
      <input id="pw" type="password" className="field mt-1.5" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={claimed ? "current-password" : "new-password"} autoFocus />
      {!claimed && <>
        <label className="mt-4 block text-[13px] font-medium" htmlFor="pw2">Same password again</label>
        <input id="pw2" type="password" className="field mt-1.5" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
      </>}
      {err && <div className="mt-4 text-[13.5px] text-bad">{err}</div>}
      <Button className="mt-6 w-full" disabled={busy || pw.length < (claimed ? 1 : 10)}>{busy ? <Loader2 size={16} className="spin" /> : null}{claimed ? "Sign in" : "Set password"}</Button>
    </form>
  );
}

/* ───────────────────────── signed in ───────────────────────── */
function Panel({ files, onOut }) {
  const [tab, setTab] = useState("creds");
  const [progs, setProgs] = useState(null);
  const [prog, setProg] = useState("");
  const [toast, setToast] = useState("");
  const say = (m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(""), 3200); };
  const guard = (e) => { if (e.status === 401) onOut(); else say(e.message); };
  const loadProgs = () => admin("programs").then((j) => { setProgs(j.programs); setProg((p) => p || j.programs[0]?.id || ""); }).catch(guard);
  useEffect(() => { loadProgs(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
        {[["creds", "Credentials"], ["programs", "Programs"], ["account", "Password"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-md px-4 py-2 text-[14px] font-medium transition-colors ${tab === k ? "bg-seal text-white" : "text-muted hover:bg-sunk hover:text-ink"}`}>{l}</button>
        ))}
        {!files && <span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] text-gold"><AlertTriangle size={14} />No Blob store yet: certificate files can't be uploaded.</span>}
      </div>
      {!progs ? <Spin /> : tab === "programs" ? <Programs progs={progs} reload={loadProgs} say={say} guard={guard} />
        : tab === "account" ? <Account say={say} guard={guard} />
        : progs.length === 0 ? <Empty onGo={() => setTab("programs")} />
        : <Creds progs={progs} prog={prog} setProg={setProg} files={files} say={say} guard={guard} />}
      {toast && <div className="fadein fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2.5 text-[14px] text-white shadow-xl">{toast}</div>}
    </div>
  );
}

const Empty = ({ onGo }) => (
  <div className="mx-auto mt-14 max-w-[520px] text-center">
    <h2 className="display text-[30px]">Add the first program</h2>
    <p className="mt-2 text-[15px] text-muted">Every credential belongs to a program (a course, bootcamp or workshop). Its short code starts every ID.</p>
    <Button className="mt-6" onClick={onGo}><Plus size={16} />New program</Button>
  </div>
);

/* ───── programs ───── */
const BLANK = { id: "", title: "", org: "IEEE ASOIU Student Branch", team: "", instructor: "", start: "", end: "", sessions: "", hours: "", quiz: "", summary: "", skills: "" };
function Programs({ progs, reload, say, guard }) {
  const [edit, setEdit] = useState(progs.length ? null : { ...BLANK });
  const saveP = async (e) => {
    e.preventDefault();
    try { await admin("program.save", { program: edit }); say("Program saved."); setEdit(null); reload(); } catch (er) { guard(er); }
  };
  const del = async (id) => { if (!window.confirm?.(`Delete program ${id}?`)) return; try { await admin("program.delete", { id }); say("Deleted."); reload(); } catch (er) { guard(er); } };
  const F = ({ k, label, type = "text", wide, area, ph }) => (
    <label className={`block ${wide ? "md:col-span-2" : ""}`}>
      <span className="text-[13px] font-medium">{label}</span>
      {area ? <textarea rows={3} className="field mt-1.5" value={edit[k] ?? ""} placeholder={ph} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
        : <input type={type} className="field mt-1.5" value={edit[k] ?? ""} placeholder={ph} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />}
    </label>
  );
  return (
    <div className="mt-8">
      {!edit && <Button onClick={() => setEdit({ ...BLANK })}><Plus size={16} />New program</Button>}
      {edit && (
        <form onSubmit={saveP} className="rounded-xl border border-line bg-raised p-6 lg:p-8">
          <h2 className="display text-[26px]">{progs.some((p) => p.id === edit.id) ? "Edit program" : "New program"}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {F({ k: "id", label: "Short code (starts every ID)", ph: "ETAP26" })}
            {F({ k: "title", label: "Title", ph: "ETAP Power System Analysis & Simulation" })}
            {F({ k: "org", label: "Issued by" })}
            {F({ k: "team", label: "Team (optional)", ph: "Energy Electronics" })}
            {F({ k: "instructor", label: "Instructor" })}
            {F({ k: "quiz", label: "Final quiz (one line)", ph: "40 questions · 60 minutes" })}
            {F({ k: "start", label: "Start date", type: "date" })}
            {F({ k: "end", label: "End date", type: "date" })}
            {F({ k: "sessions", label: "Sessions", type: "number" })}
            {F({ k: "hours", label: "Hours", type: "number" })}
            {F({ k: "summary", label: "What the program covers", wide: true, area: true })}
            {F({ k: "skills", label: "Skills (comma separated)", wide: true, ph: "Load flow, Short-circuit, Protection coordination" })}
          </div>
          <div className="mt-6 flex gap-3"><Button>Save program</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button></div>
        </form>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {progs.map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-raised p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded bg-seal px-2 py-0.5 font-mono text-[12px] text-white">{p.id}</span>
              <div className="flex gap-1">
                <button className="rounded p-2 text-muted hover:bg-sunk hover:text-ink" title="Edit" onClick={() => setEdit({ ...p, skills: (p.skills || []).join(", ") })}><Pencil size={15} /></button>
                <button className="rounded p-2 text-muted hover:bg-bad-tint hover:text-bad" title="Delete" onClick={() => del(p.id)}><Trash2 size={15} /></button>
              </div>
            </div>
            <div className="display mt-3 text-[22px] leading-tight">{p.title}</div>
            <div className="mt-2 text-[13px] text-muted">{p.org}{p.team ? ` · ${p.team}` : ""} · {p.start || "?"} → {p.end || "?"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───── credentials ───── */
function Creds({ progs, prog, setProg, files, say, guard }) {
  const P = progs.find((p) => p.id === prog);
  const [creds, setCreds] = useState(null);
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState("");
  const [busy, setBusy] = useState("");
  const load = () => admin("creds", { program: prog }).then((j) => setCreds(j.creds)).catch(guard);
  useEffect(() => { setCreds(null); if (prog) load(); }, [prog]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => (creds || []).filter((c) => !q || `${c.name} ${c.id} ${c.email}`.toLowerCase().includes(q.toLowerCase())), [creds, q]);
  const live = (creds || []).filter((c) => !c.revoked);
  const stats = [["Credentials", live.length], ["Excellence", live.filter((c) => c.tier === "excellence").length], ["Completion", live.filter((c) => c.tier === "completion").length], ["With file", live.filter((c) => c.file).length], ["Verifications", (creds || []).reduce((s, c) => s + (c.views || 0), 0)]];

  const act = async (action, data, msg) => { try { await admin(action, data); say(msg); load(); } catch (e) { guard(e); } };

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block">
          <span className="kicker">Program</span>
          <select className="field mt-1.5 min-w-[280px]" value={prog} onChange={(e) => setProg(e.target.value)}>
            {progs.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.title}</option>)}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setPanel(panel === "import" ? "" : "import")}><Plus size={15} />Add people</Button>
          <Button size="sm" variant="ghost" disabled={!live.length} onClick={() => save(`${prog}-canva.csv`, canvaCsv(live, P))}><FileDown size={15} />Canva CSV</Button>
          <Button size="sm" variant="ghost" disabled={!live.length || busy === "qr"} onClick={async () => { setBusy("qr"); try { save(`${prog}-qr-codes.zip`, await qrZip(live)); } finally { setBusy(""); } }}>{busy === "qr" ? <Loader2 size={15} className="spin" /> : <QrCode size={15} />}QR codes (ZIP)</Button>
          <Button size="sm" variant="ghost" disabled={!live.length || !files} onClick={() => setPanel(panel === "pdf" ? "" : "pdf")}><FileStack size={15} />Attach Canva PDF</Button>
          <Button size="sm" variant="ghost" disabled={!creds?.length} onClick={() => save(`${prog}-registry.csv`, toCsv([["CredentialID", "Name", "Email", "Score", "Type", "Issued", "Revoked", "Reason", "File", "Verifications", "VerifyURL"], ...creds.map((c) => [c.id, c.name, c.email, c.score, c.tier, c.issued, c.revoked ? "yes" : "", c.reason || "", c.file || "", c.views || 0, verifyUrl(c.id)])]))}><FileDown size={15} />Full registry</Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5">
        {stats.map(([k, v]) => <div key={k} className="bg-raised px-5 py-4"><div className="display num text-[30px] leading-none">{creds ? v : "—"}</div><div className="mt-1.5 text-[12.5px] text-muted">{k}</div></div>)}
      </div>

      {panel === "import" && <Import prog={P} onDone={(n) => { say(`${n} credentials created.`); setPanel(""); load(); }} guard={guard} />}
      {panel === "pdf" && <AttachPdf prog={P} creds={live} onDone={(n) => { say(`${n} certificates attached.`); setPanel(""); load(); }} guard={guard} />}

      <div className="mt-6 flex items-center gap-3">
        <div className="relative max-w-[380px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="field !pl-10" placeholder="Search name, ID or e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-[13px] text-muted">{shown.length} shown</span>
      </div>

      <div className="thin-scroll mt-4 overflow-x-auto rounded-xl border border-line bg-raised">
        {!creds ? <Spin /> : creds.length === 0 ? (
          <div className="p-10 text-center text-[15px] text-muted">No credentials yet. Press <b>Add people</b> and paste the quiz results.</div>
        ) : (
          <table className="tbl min-w-[900px]">
            <thead><tr><th>Credential ID</th><th>Name</th><th className="text-right">Score</th><th>Type</th><th>Issued</th><th>File</th><th className="text-right">Views</th><th /></tr></thead>
            <tbody>{shown.map((c) => <Row key={c.id} c={c} files={files} act={act} guard={guard} reload={load} />)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Row({ c, files, act, guard, reload }) {
  const [ed, setEd] = useState(null);
  const [up, setUp] = useState(false);
  const inp = useRef(null);
  const attach = async (f) => {
    if (!f) return; setUp(true);
    try {
      const ext = (f.name.split(".").pop() || "pdf").toLowerCase();
      const b = await upload(`certs/${c.program}/${c.id}.${ext}`, f, { access: "public", handleUploadUrl: "/api/upload", clientPayload: JSON.stringify({ token: getTok() }) });
      await admin("cred.update", { id: c.id, patch: { file: b.url } }); reload();
    } catch (e) { guard(e); } finally { setUp(false); }
  };
  if (ed) return (
    <tr className="bg-gold-soft/30">
      <td className="font-mono text-[12.5px]">{c.id}</td>
      <td><input className="field !py-1.5" value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} /></td>
      <td><input className="field !w-20 !py-1.5 text-right" type="number" min="0" max="100" step="0.1" value={ed.score} onChange={(e) => setEd({ ...ed, score: e.target.value })} /></td>
      <td><TierBadge tier={tierOf(ed.score)} t={t} /></td>
      <td><input className="field !py-1.5" type="date" value={ed.issued} onChange={(e) => setEd({ ...ed, issued: e.target.value })} /></td>
      <td colSpan={2}><input className="field !py-1.5" placeholder="e-mail" value={ed.email} onChange={(e) => setEd({ ...ed, email: e.target.value })} /></td>
      <td className="whitespace-nowrap text-right">
        <button className="rounded p-2 text-ok hover:bg-ok-tint" title="Save" onClick={async () => { await act("cred.update", { id: c.id, patch: ed }, "Saved."); setEd(null); }}><Check size={16} /></button>
        <button className="rounded p-2 text-muted hover:bg-sunk" title="Cancel" onClick={() => setEd(null)}><X size={16} /></button>
      </td>
    </tr>
  );
  return (
    <tr className={c.revoked ? "opacity-60" : ""}>
      <td className="whitespace-nowrap font-mono text-[12.5px]">{c.id}{c.revoked && <span className="ml-2 rounded bg-bad-tint px-1.5 py-0.5 font-sans text-[11px] text-bad">revoked</span>}</td>
      <td><div className="font-medium">{c.name}</div>{c.email && <div className="text-[12px] text-muted">{c.email}</div>}</td>
      <td className="num text-right font-medium">{c.score}%</td>
      <td><TierBadge tier={c.tier} t={t} /></td>
      <td className="whitespace-nowrap text-[13px] text-muted">{c.issued}</td>
      <td className="whitespace-nowrap">
        {c.file ? <a href={c.file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-ok hover:underline"><Paperclip size={13} />file</a>
          : files ? <><input ref={inp} type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => attach(e.target.files[0])} />
            <button onClick={() => inp.current.click()} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-seal">{up ? <Loader2 size={13} className="spin" /> : <Upload size={13} />}attach</button></>
          : <span className="text-[13px] text-faint">—</span>}
      </td>
      <td className="num text-right text-[13px]">{c.views || 0}</td>
      <td className="whitespace-nowrap text-right">
        <a className="inline-flex rounded p-2 text-muted hover:bg-sunk hover:text-ink" title="Open public page" href={`/c/${c.id}`} target="_blank" rel="noreferrer"><ExternalLink size={15} /></a>
        <button className="rounded p-2 text-muted hover:bg-sunk hover:text-ink" title="Edit" onClick={() => setEd({ name: c.name, score: c.score, issued: c.issued, email: c.email || "" })}><Pencil size={15} /></button>
        {c.revoked ? <button className="rounded p-2 text-muted hover:bg-ok-tint hover:text-ok" title="Restore" onClick={() => act("cred.restore", { id: c.id }, "Restored.")}><RotateCcw size={15} /></button>
          : <button className="rounded p-2 text-muted hover:bg-bad-tint hover:text-bad" title="Revoke" onClick={() => { const r = window.prompt?.("Why is this certificate revoked? (shown on its page)"); if (r) act("cred.revoke", { id: c.id, reason: r }, "Revoked."); }}><Ban size={15} /></button>}
        <button className="rounded p-2 text-muted hover:bg-bad-tint hover:text-bad" title="Delete for good" onClick={() => { if (window.confirm?.(`Delete ${c.id} for good? Its link will stop working. Revoking keeps the record.`)) act("cred.delete", { id: c.id }, "Deleted."); }}><Trash2 size={15} /></button>
      </td>
    </tr>
  );
}

function Import({ prog, onDone, guard }) {
  const [text, setText] = useState("");
  const [issued, setIssued] = useState(() => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const people = useMemo(() => toPeople(parseTable(text)), [text]);
  const ex = people.filter((p) => p.score >= PASS).length;
  const go2 = async () => {
    setBusy(true);
    try { const j = await admin("creds.import", { program: prog.id, rows: people, issued }); onDone(j.created.length); }
    catch (e) { guard(e); } finally { setBusy(false); }
  };
  return (
    <div className="fadein mt-6 rounded-xl border border-line bg-raised p-6 lg:p-8">
      <h3 className="display text-[24px]">Add people to {prog.id}</h3>
      <p className="mt-1.5 max-w-[720px] text-[14px] text-muted">Paste the quiz results straight from Google Sheets or Excel (columns: name, e-mail, score), or drop a CSV file. Each person gets a new Credential ID; {PASS}% and above becomes Excellence.</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <textarea rows={10} className="field font-mono !text-[13px]" placeholder={"Name\tE-mail\tScore\nLeyla Məmmədova\tleyla@mail.com\t96\nMurad Əliyev\tmurad@mail.com\t84"} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-[13px] hover:border-seal-2"><Upload size={14} />CSV file
              <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={async (e) => { const f = e.target.files[0]; if (f) setText(await f.text()); }} />
            </label>
            <label className="inline-flex items-center gap-2 text-[13px]">Issue date <input type="date" className="field !w-auto !py-1.5" value={issued} onChange={(e) => setIssued(e.target.value)} /></label>
          </div>
        </div>
        <div>
          <Kicker>Preview · {people.length} people · {ex} Excellence · {people.length - ex} Completion</Kicker>
          <div className="thin-scroll mt-2 max-h-[260px] overflow-auto rounded-lg border border-line-soft">
            <table className="tbl"><tbody>{people.map((p, i) => <tr key={i}><td>{p.name}</td><td className="text-[12px] text-muted">{p.email}</td><td className="num text-right">{p.score}%</td><td><TierBadge tier={tierOf(p.score)} t={t} /></td></tr>)}</tbody></table>
            {!people.length && <div className="p-6 text-center text-[13px] text-faint">Nothing recognised yet.</div>}
          </div>
          <Button className="mt-4" disabled={!people.length || busy} onClick={go2}>{busy && <Loader2 size={15} className="spin" />}Create {people.length || ""} credentials</Button>
        </div>
      </div>
    </div>
  );
}

function AttachPdf({ prog, creds, onDone, guard }) {
  const [rows, setRows] = useState(null);
  const [step, setStep] = useState("");
  const [busy, setBusy] = useState(false);
  const byId = useMemo(() => Object.fromEntries(creds.map((c) => [c.id, c])), [creds]);
  const read = async (f) => {
    if (!f) return; setBusy(true); setRows(null);
    try { setRows(await splitByIds(f, creds.map((c) => c.id), (n, all) => setStep(`Reading page ${n} of ${all}…`))); }
    catch (e) { guard({ message: "Couldn't read that PDF: " + e.message }); } finally { setBusy(false); setStep(""); }
  };
  const matched = (rows || []).filter((r) => r.id && byId[r.id]);
  const send = async () => {
    setBusy(true);
    try {
      const pairs = [];
      for (const [i, r] of matched.entries()) {
        setStep(`Uploading ${i + 1} of ${matched.length}…`);
        const b = await upload(`certs/${prog.id}/${r.id}.pdf`, new Blob([r.bytes], { type: "application/pdf" }), { access: "public", handleUploadUrl: "/api/upload", clientPayload: JSON.stringify({ token: getTok() }), contentType: "application/pdf" });
        pairs.push({ id: r.id, file: b.url });
      }
      const j = await admin("files.attach", { pairs }); onDone(j.attached);
    } catch (e) { guard(e); } finally { setBusy(false); setStep(""); }
  };
  return (
    <div className="fadein mt-6 rounded-xl border border-line bg-raised p-6 lg:p-8">
      <h3 className="display text-[24px]">Attach the certificates from Canva</h3>
      <p className="mt-1.5 max-w-[760px] text-[14px] text-muted">In Canva use <b>Bulk create</b> with the Canva CSV, then download everything as <b>one PDF</b>. Drop it here: every page is read, the Credential ID printed on it is found, and each page is saved as that person's certificate. Pages without a readable ID are listed so nothing is attached to the wrong person.</p>
      <label className={`mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center transition-colors hover:border-seal-2 ${busy ? "pointer-events-none opacity-60" : ""}`}>
        <FileStack className="text-seal" /><span className="text-[15px] font-medium">Choose the Canva PDF</span><span className="text-[13px] text-muted">{step || "PDF, any number of pages"}</span>
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => read(e.target.files[0])} />
      </label>
      {rows && (
        <div className="mt-5">
          <Kicker>{rows.length} pages · {matched.length} matched · {rows.length - matched.length} not matched</Kicker>
          <div className="thin-scroll mt-2 max-h-[280px] overflow-auto rounded-lg border border-line-soft">
            <table className="tbl"><thead><tr><th>Page</th><th>ID found</th><th>Person</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.page}><td className="num">{r.page}</td><td className="font-mono text-[12.5px]">{r.id || "—"}</td><td>{r.id && byId[r.id] ? byId[r.id].name : <span className="text-bad">no match</span>}</td></tr>)}</tbody></table>
          </div>
          <Button className="mt-4" disabled={!matched.length || busy} onClick={send}>{busy && <Loader2 size={15} className="spin" />}{step || `Attach ${matched.length} certificates`}</Button>
        </div>
      )}
    </div>
  );
}

function Account({ say, guard }) {
  const [a, setA] = useState(""), [b, setB] = useState("");
  const sub = async (e) => { e.preventDefault(); try { const j = await admin("password", { password: a, next: b }); setTok(j.token); setA(""); setB(""); say("Password changed. Other sessions are signed out."); } catch (er) { guard(er); } };
  return (
    <form onSubmit={sub} className="mt-8 max-w-[420px] rounded-xl border border-line bg-raised p-6">
      <h2 className="display text-[24px]">Change password</h2>
      <label className="mt-5 block text-[13px] font-medium" htmlFor="pa">Current password</label>
      <input id="pa" type="password" className="field mt-1.5" value={a} onChange={(e) => setA(e.target.value)} autoComplete="current-password" />
      <label className="mt-4 block text-[13px] font-medium" htmlFor="pb">New password (10+ characters)</label>
      <input id="pb" type="password" className="field mt-1.5" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" />
      <Button className="mt-5" disabled={!a || b.length < 10}>Change</Button>
    </form>
  );
}

export { go };
