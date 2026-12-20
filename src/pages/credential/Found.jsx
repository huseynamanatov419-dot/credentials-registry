import { useState } from "react";
import { Check, Copy, Download, FileText, Printer, ShieldCheck, ShieldX } from "lucide-react";
import { useApp } from "../../store.jsx";
import { BRAND, verifyUrl } from "../../core/brand.js";
import { Kicker, Button } from "../../ui.jsx";
import Certificate from "../../components/Certificate.jsx";
import Record from "./Record.jsx";
import { useTilt } from "../../hooks/useTilt.js";

function TiltSheet({ children }) {
  const tilt = useTilt(5);
  return <div {...tilt} className="tilt lift relative overflow-hidden rounded-[2px] border border-line">{children}<span className="glare" aria-hidden /></div>;
}

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="currentColor" aria-hidden><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" /></svg>
);

export default function Found({ res }) {
  const { t } = useApp();
  const { credential: c, program: p, views, sample } = res;
  const ok = !c.revoked;
  const [copied, setCopied] = useState(false);
  const url = verifyUrl(c.id);
  const [y, m] = String(c.issued || "").split("-");
  const li = new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: `${t.certOf[c.tier]} · ${p?.title || c.program}`, organizationName: p?.org || BRAND.issuer || "", issueYear: y || "", issueMonth: String(+m || ""), certUrl: url, certId: c.id });
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked: the link is shown under the QR code */ } };
  const isPdf = c.file && /\.pdf($|\?)/i.test(c.file);
  return (
    <div className="fadein">
      <section aria-live="polite" className={`mt-6 rounded-[10px] border ${ok ? "border-ok/30 bg-ok-tint" : "border-bad/30 bg-bad-tint"}`}>
        <div className="flex flex-wrap items-center gap-4 p-5 lg:p-6">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white ${ok ? "bg-ok" : "bg-bad"}`}>{ok ? <ShieldCheck size={22} aria-hidden /> : <ShieldX size={22} aria-hidden />}</div>
          <div className="min-w-[200px] flex-1">
            <div className={`text-[14px] font-semibold ${ok ? "text-ok" : "text-bad"}`}>{ok ? t.verified : t.revoked}{sample ? " · sample" : ""}</div>
            <h1 className="mt-0.5 text-[clamp(20px,2.2vw,26px)] font-bold leading-tight tracking-[-0.02em]">{ok ? t.verifiedLine : t.revokedLine}</h1>
            {!ok && c.reason && <p className="mt-2 text-[14px] text-bad"><b>{t.reason}:</b> {c.reason}</p>}
          </div>
          <div className="sm:text-right">
            <div className="text-[13px] font-medium text-muted" lang="en">{t.credId}</div>
            <div className="mt-0.5 font-mono text-[clamp(16px,1.8vw,19px)] font-medium tracking-[0.02em]">{c.id}</div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:gap-10">
        <section aria-label={t.certificate}>
          <Kicker className="mb-3">{t.certificate} · {c.file ? t.original : t.digital}</Kicker>
          <div className={`relative ${ok ? "" : "opacity-60"}`}>
            {isPdf ? (
              <div className="float overflow-hidden rounded-[2px] border border-line bg-white">
                <iframe title={`${t.certificate} ${c.id}`} src={`${c.file}#toolbar=0&navpanes=0&view=FitH`} className="aspect-[1.414/1] w-full" loading="lazy" />
              </div>
            ) : c.file ? (
              <img src={c.file} alt={`${t.certificate} · ${c.name} · ${c.id}`} className="float w-full rounded-[2px] border border-line" />
            ) : (
              <TiltSheet><Certificate cred={c} program={p} t={t} className="print-cert" /></TiltSheet>
            )}
          </div>
          {c.file && <div className="print-only"><Certificate cred={c} program={p} t={t} className="print-cert" /></div>}
          {!c.file && <p className="mt-4 flex items-start gap-2 text-[13.5px] text-muted"><FileText size={15} className="mt-0.5 shrink-0" aria-hidden />{t.noFile}</p>}

          <div className="no-print mt-6 flex flex-wrap gap-2.5">
            <Button variant="ghost" size="sm" onClick={copy} aria-live="polite">{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copied ? t.actions.copied : t.actions.copy}</Button>
            {ok && <a href={`https://www.linkedin.com/profile/add?${li}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md bg-[#0a66c2] px-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#004182]"><LinkedInIcon />{t.actions.linkedin}</a>}
            {c.file && <a href={c.file} target="_blank" rel="noreferrer" download className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-white px-3 text-[14px] font-semibold hover:border-faint"><Download size={15} aria-hidden />{t.actions.download}</a>}
            <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer size={15} aria-hidden />{t.actions.print}</Button>
          </div>
          {p?.summary && (
            <div className="mt-8 hidden border-t border-line pt-6 lg:block">
              <Kicker>{t.program} · {p.id}</Kicker>
              <h2 className="mt-2 text-[22px] font-bold leading-tight tracking-[-0.02em]">{p.title}</h2>
              <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-muted">{p.summary}</p>
              {p.quiz && <p className="mt-2 text-[14px] text-muted">{p.quiz}</p>}
            </div>
          )}
        </section>
        <Record c={c} p={p} views={views} url={url} />
      </div>
    </div>
  );
}
