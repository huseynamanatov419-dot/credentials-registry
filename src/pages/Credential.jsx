import { useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, Download, Printer, ShieldCheck, ShieldX, SearchX, FileText, Sparkles } from "lucide-react";
import { useApp, go } from "../store.jsx";
import { verify } from "../core/api.js";
import { normalize, validate, PASS } from "../core/id.js";
import { BRAND, SITE_TITLE, verifyUrl } from "../core/brand.js";
import { fmtDate } from "../content/i18n.js";
import { TopNav, Footer, Kicker, TierBadge, Button, CountUp } from "../ui.jsx";
import Certificate from "../components/Certificate.jsx";
import VerifyForm from "../components/VerifyForm.jsx";
import QR from "../components/QR.jsx";
import { isSpecimen } from "../core/specimen.js";

export default function Credential({ id: raw }) {
  const { t } = useApp();
  const specimen = isSpecimen(raw);
  const id = specimen ? "SPECIMEN" : normalize(raw);
  const [res, setRes] = useState(null);
  useEffect(() => {
    if (specimen) return;
    if (id !== raw) history.replaceState(null, "", `/c/${id}`);
    setRes(null);
    verify(id).then(setRes).catch(() => setRes({ status: 500, error: "server" }));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (res?.credential) document.title = `${res.credential.name} · ${res.credential.id} · ${BRAND.short || BRAND.unit}`;
    return () => { document.title = SITE_TITLE; };
  }, [res]);

  return (
    <div className="grain">
      <TopNav sections={false} />
      <main className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 sm:px-8 lg:pt-12">
        <button onClick={() => go("/verify")} className="no-print link-u inline-flex items-center gap-2 text-[14px] text-muted hover:text-ink"><ArrowLeft size={15} />{t.back}</button>
        {specimen ? <Specimen /> : <>
          {!res && <Loading id={id} t={t} />}
          {res?.credential && <Found res={res} />}
          {res && !res.credential && <NotFound res={res} id={id} />}
        </>}
      </main>
      <Footer />
    </div>
  );
}

function Loading({ id, t }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <span className="spin h-8 w-8 rounded-full border-2 border-line border-t-seal" />
      <div className="font-mono text-[13px] text-muted">{t.loading}</div>
      <div className="font-mono text-[15px] tracking-[0.06em]">{id}</div>
    </div>
  );
}

/* /c/SPECIMEN is where the QR code on every museum template leads */
function Specimen() {
  const { t } = useApp();
  const s = t.specimen;
  return (
    <div className="mx-auto max-w-[680px] py-14">
      <section role="alert" className="rounded-[14px] border border-[#e8c46a] bg-[#fdf6e3] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fde2e3] text-[#c0050f]"><ShieldX size={24} aria-hidden /></div>
          <div>
            <h1 className="display text-[clamp(26px,3.6vw,38px)] leading-tight text-[#141413]">{s.title}</h1>
            <div className="mt-2 font-mono text-[14px] tracking-[0.06em] text-[#a8040d]">SPECIMEN-SAMPLE</div>
          </div>
        </div>
        <p className="mt-5 text-[16.5px] leading-relaxed text-[#2a2a28]">{s.body}</p>
        <p className="mt-3 text-[14.5px] text-[#4a4a48]">{s.hint}</p>
        <a href="/museum" onClick={(e) => { e.preventDefault(); go("/museum"); }} className="link-u mt-5 inline-block text-[14px] text-[#141413]">{s.museum}</a>
      </section>
      <div className="mt-10"><VerifyForm big={false} autoFocus /></div>
    </div>
  );
}

function NotFound({ res, id }) {
  const { t } = useApp();
  const msg = res.error === "typo" ? t.errTypo : res.error === "format" ? t.errFormat : res.error === "notfound" ? t.errNotFound : t.errServer;
  return (
    <div className="mx-auto max-w-[640px] py-16 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-bad-tint text-bad"><SearchX size={28} /></div>
      <h1 className="display mt-6 text-[clamp(30px,4vw,46px)] leading-tight">{t.notFoundTitle}</h1>
      <div className="mt-3 font-mono text-[15px] tracking-[0.06em] text-muted">{id}</div>
      <p className="mx-auto mt-4 max-w-[480px] text-[15.5px] text-muted">{msg}</p>
      <div className="mt-10 text-left"><VerifyForm big={false} initial={id} autoFocus /></div>
    </div>
  );
}

/* what was checked to reach the verdict above, in plain words: the visitor can see why this page says what it says */
function Checks({ c, t }) {
  const k = t.checks, ok = !c.revoked, legacy = validate(c.id) !== "ok";
  const rows = [
    [k.id, legacy ? k.idLegacy : k.idOk, true],
    [k.registry, k.registryOk, true],
    [k.status, ok ? k.statusOk : k.statusRevoked, ok],
    [k.doc, c.file ? k.docFile : k.docRecord, true],
  ];
  return (
    <section aria-labelledby="checks-t" className="mt-6 rounded-2xl border border-line bg-raised/80 p-5 sm:p-6">
      <h2 id="checks-t" className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-faint">{k.title}</h2>
      <ol className="mt-3 divide-y divide-line-soft">
        {rows.map(([label, text, pass], i) => (
          <li key={label} className="flex items-start gap-3 py-3 first:pt-1 last:pb-0">
            <span aria-hidden className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${pass ? "bg-ok-tint text-ok" : "bg-[#fde7e8] text-[#e30613]"}`}>
              {pass ? <Check size={14} strokeWidth={2.6} /> : <ShieldX size={14} strokeWidth={2.4} />}
            </span>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-ink"><span className="num mr-1.5 text-faint">{i + 1}.</span>{label}</div>
              <div className={`text-[13.5px] ${pass ? "text-muted" : "font-medium text-[#a8040d]"}`}>{text}</div>
            </div>
            <span className="sr-only">{pass ? "✓" : "✗"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Found({ res }) {
  const { t, lang } = useApp();
  const { credential: c, program: p, views, sample } = res;
  const ok = !c.revoked;
  const ex = c.tier === "excellence";
  const [copied, setCopied] = useState(false);
  const url = verifyUrl(c.id);
  const issued = String(c.issued || "").split("-");
  const li = new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: `${t.certOf[c.tier]} · ${p?.title || c.program}`, organizationName: p?.org || BRAND.issuer || "",
    issueYear: issued[0] || "", issueMonth: String(+issued[1] || ""), certUrl: url, certId: c.id,
  });
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };

  return (
    <div className="fadein">
      {/* status banner */}
      <section className={`relative mt-6 overflow-hidden rounded-2xl border ${ok ? "border-ok/30 bg-[linear-gradient(120deg,#e3f2e9,#f5faf6_60%)]" : "border-bad/30 bg-[linear-gradient(120deg,#f8e0db,#fcf3f1_60%)]"}`}>
        <div className="flex flex-wrap items-center gap-5 p-6 lg:p-8">
          <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${ok ? "pulse-ring bg-ok text-white" : "bg-bad text-white"}`}>{ok ? <ShieldCheck size={28} /> : <ShieldX size={28} />}</div>
          <div className="min-w-[220px] flex-1">
            <div className={`kicker ${ok ? "!text-ok" : "!text-bad"}`}>{ok ? t.verified : t.revoked}{sample ? ` · ${t.sampleTag}` : ""}</div>
            <div className="display mt-1 text-[clamp(22px,2.6vw,30px)] leading-tight">{ok ? t.verifiedLine : t.revokedLine}</div>
            {!ok && c.reason && <div className="mt-2 text-[14px] text-bad"><b>{t.reason}:</b> {c.reason}</div>}
          </div>
          <div className="text-right">
            <div className="kicker" lang="en">{t.credId}</div>
            <div className="mt-1 font-mono text-[clamp(16px,1.8vw,20px)] font-medium tracking-[0.04em]">{c.id}</div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:gap-10">
        {/* certificate */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <Kicker>{t.certificate} · {c.file ? t.original : t.digital}</Kicker>
          </div>
          <div className={`relative ${ok ? "" : "grayscale-[.7]"}`}>
            {c.file && /\.pdf($|\?)/i.test(c.file) ? (
              <div className="overflow-hidden rounded-[3px] border border-line bg-raised shadow-[0_40px_80px_-40px_rgba(16,50,74,.45)]">
                <iframe title="Certificate" src={`${c.file}#toolbar=0&navpanes=0&view=FitH`} className="aspect-[1.414/1] w-full" />
              </div>
            ) : c.file ? (
              <img src={c.file} alt={`${t.certificate} ${c.id}`} className="w-full rounded-[3px] shadow-[0_40px_80px_-40px_rgba(16,50,74,.45)]" />
            ) : (
              <Certificate cred={c} program={p} t={t} />
            )}
            <div className={`stamp pointer-events-none absolute -right-2 -top-6 grid h-20 w-20 place-items-center rounded-full border-[3px] bg-white/85 text-center font-mono text-[8.5px] sm:h-[104px] sm:w-[104px] sm:text-[10.5px] font-semibold uppercase leading-tight tracking-[0.12em] shadow-lg ${ok ? "border-ok text-ok" : "border-bad text-bad"}`}>
              <span>{ok ? <ShieldCheck size={24} className="mx-auto mb-1" /> : <ShieldX size={24} className="mx-auto mb-1" />}{ok ? t.verified : t.revoked}</span>
            </div>
          </div>
          {!c.file && <p className="mt-4 flex items-start gap-2 text-[13px] text-muted"><FileText size={15} className="mt-0.5 shrink-0" />{t.noFile}</p>}
          <Checks c={c} t={t} />

          <div className="no-print mt-6 flex flex-wrap gap-2.5">
            <Button variant="ghost" size="sm" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? t.actions.copied : t.actions.copy}</Button>
            {ok && <a href={`https://www.linkedin.com/profile/add?${li}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md bg-[#0a66c2] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#004182]"><svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="currentColor" aria-hidden><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>{t.actions.linkedin}</a>}
            {c.file && <a href={c.file} target="_blank" rel="noreferrer" download className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-raised/70 px-3.5 text-[13px] font-medium hover:border-seal-2"><Download size={15} />{t.actions.download}</a>}
            <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer size={15} />{t.actions.print}</Button>
          </div>
          {p?.summary && (
            <div className="mt-8 hidden border-t border-line pt-6 lg:block">
              <Kicker>{t.program} · {p.id}</Kicker>
              <div className="display mt-2 text-[24px] leading-tight">{p.title}</div>
              <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-muted">{p.summary}</p>
              {p.quiz && <p className="mt-2 text-[13.5px] text-muted">{p.quiz}</p>}
            </div>
          )}
        </section>

        {/* the record */}
        <aside className="flex flex-col gap-6">
          <div className="rounded-xl border border-line bg-raised p-6 lg:p-7">
            <Kicker>{t.holder}</Kicker>
            <div className="display mt-2 text-[clamp(28px,3vw,38px)] leading-[1.05]">{c.name}</div>
            <div className="mt-4"><TierBadge tier={c.tier} t={t} size="lg" /></div>

            {c.score != null && <div className="mt-7">
              <div className="flex items-end justify-between">
                <Kicker>{t.result}</Kicker>
                <span className="display num text-[44px] leading-none" style={{ color: ex ? "#a97a22" : "#10324A" }}><CountUp value={c.score} format={(v) => `${Math.round(v)}`} /><span className="text-[22px]">%</span></span>
              </div>
              <div className="relative mt-3 h-3 rounded-full bg-sunk">
                <div className={`fill h-full rounded-full ${ex ? "bg-[linear-gradient(90deg,#d9a441,#a97a22)]" : "bg-[linear-gradient(90deg,#7c8c99,#10324a)]"}`} style={{ width: `${c.score}%` }} />
                <div className="absolute -top-1.5 bottom-[-6px] w-[2px] bg-gold" style={{ left: `${PASS}%` }} />
              </div>
              <div className="relative mt-1.5 h-4 font-mono text-[10.5px] text-muted">
                <span className="absolute left-0">0</span>
                <span className="absolute right-0 whitespace-nowrap font-semibold text-gold">{PASS}% · {t.threshold}</span>
              </div>
            </div>}
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 rounded-xl border border-line bg-raised text-[14px]">
            {[
              [t.program, <span key="p" className="font-medium">{p?.title || c.program}</span>],
              [t.issuer, [p?.org || BRAND.issuer, p?.team].filter(Boolean).join(" · ") || "—"],
              [t.period, p ? `${fmtDate(p.start, lang)} – ${fmtDate(p.end, lang)}` : "—"],
              [t.load, p && (p.sessions || p.hours) ? [p.sessions && `${p.sessions} ${t.sessions}`, p.hours && `${p.hours} ${t.hours}`].filter(Boolean).join(" · ") : "—"],
              [t.instructor, p?.instructor || "—"],
              [t.issued, fmtDate(c.issued, lang)],
              [t.views, <span key="v" className="num">{views}</span>],
            ].map(([k, v], i) => (
              <div key={k} className={`col-span-2 grid grid-cols-subgrid px-6 py-3.5 ${i ? "border-t border-line-soft" : ""}`}>
                <dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>

          {p?.skills?.length > 0 && (
            <div className="rounded-xl border border-line bg-raised p-6">
              <Kicker className="flex items-center gap-2"><Sparkles size={13} />{t.skills}</Kicker>
              <div className="mt-3 flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="rounded-full border border-line bg-surface px-3 py-1 text-[13px]">{s}</span>)}</div>
            </div>
          )}

          <div className="flex items-center gap-5 rounded-xl border border-line bg-raised p-5">
            <QR text={url} className="h-24 w-24 shrink-0" />
            <div>
              <Kicker>{t.actions.qr}</Kicker>
              <p className="mt-1.5 text-[13.5px] text-muted">{t.scan}</p>
              <div className="mt-1.5 break-all font-mono text-[11.5px] text-seal">{url.replace(/^https?:\/\//, "")}</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
