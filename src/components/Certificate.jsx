import { useId } from "react";
import { BRAND, verifyUrl } from "../core/brand.js";
import { fmtDate } from "../content/i18n.js";
import QR from "./QR.jsx";

/* A digital certificate drawn from the registry record. Always in English, like the certificates themselves. */
export default function Certificate({ cred, program, t, className = "", compact = false }) {
  const ex = cred.tier === "excellence";
  const sealPath = `seal${useId().replace(/:/g, "")}`;  /* unique even when one page draws the same certificate twice */
  const gold = ex ? "#a97a22" : "#52606c";
  return (
    <div lang="en" className={`cert-paper relative aspect-[1.414/1] w-full overflow-hidden rounded-[3px] shadow-[0_40px_80px_-40px_rgba(16,50,74,.45)] ${className}`} style={{ containerType: "inline-size" }}>
      <div className={`cert-frame ${ex ? "" : "steel"} absolute inset-[2.2cqw] rounded-[2px]`} />
      <div className="guilloche pointer-events-none absolute inset-0 opacity-60" />
      {/* corner ornaments */}
      {["left-[3.4cqw] top-[3.4cqw]", "right-[3.4cqw] top-[3.4cqw] rotate-90", "right-[3.4cqw] bottom-[3.4cqw] rotate-180", "left-[3.4cqw] bottom-[3.4cqw] -rotate-90"].map((p) => (
        <svg key={p} viewBox="0 0 40 40" className={`absolute h-[5cqw] w-[5cqw] ${p}`} aria-hidden><path d="M2 38V2h36M8 38V8h30" fill="none" stroke={gold} strokeWidth="1.4" opacity=".7" /></svg>
      ))}
      <div className="relative flex h-full flex-col items-center px-[9cqw] pt-[7cqw] text-center">
        <div className="flex items-center gap-[1.4cqw]">
          <svg viewBox="0 0 48 48" className="h-[4.4cqw] w-[4.4cqw]" aria-hidden><rect x="2" y="2" width="44" height="44" rx="13" fill="#10324A" /><circle cx="24" cy="21" r="10" fill="none" stroke="#fff" strokeWidth="3.4" /><path d="M19.5 21.2l3.2 3.2 6-6.4" fill="none" stroke="#D9A441" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="font-mono text-[1.65cqw] uppercase tracking-[0.2em] text-muted">{program?.org || BRAND.issuer || "Certificate registry"}</span>
        </div>
        <div className="display mt-[3.6cqw] text-[5.2cqw] leading-none" style={{ color: ex ? "#7a5612" : "#10324A" }}>{t.certOf[cred.tier]}</div>
        <div className="mt-[2.6cqw] font-mono text-[1.65cqw] uppercase tracking-[0.22em] text-muted">{t.awarded}</div>
        <div className="display mt-[1.4cqw] text-[6.4cqw] italic leading-[1.05] text-ink">{cred.name}</div>
        <div className="mx-auto mt-[1.6cqw] h-px w-[46cqw]" style={{ background: `linear-gradient(90deg,transparent,${gold},transparent)` }} />
        <div className="mt-[2cqw] text-[1.9cqw] text-muted">{t.forDone}</div>
        <div className="display mt-[0.6cqw] max-w-[64cqw] text-[2.6cqw] leading-tight text-ink">{program?.title || cred.program}</div>
        {!compact && <div className="mt-[1.2cqw] text-[1.9cqw] text-muted">{t.withScore} <b className="num font-semibold text-ink">{cred.score}%</b></div>}
        <div className="mt-auto flex w-full items-end justify-between pb-[6.4cqw] text-left">
          <div className="w-[24cqw]">
            <div className="display border-b pb-[0.6cqw] text-[2.1cqw] italic text-ink" style={{ borderColor: gold }}>{program?.instructor || "—"}</div>
            <div className="mt-[0.7cqw] font-mono text-[1.65cqw] uppercase tracking-[0.14em] text-muted">Instructor</div>
          </div>
          {/* seal */}
          <div className="relative grid h-[13cqw] w-[13cqw] place-items-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
              <defs><path id={sealPath} d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" /></defs>
              <circle cx="50" cy="50" r="47" fill={ex ? "#8a6418" : "#52606c"} />  {/* white on these is 4.7:1 and 5.7:1 */}
              <circle cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" />
              <circle cx="50" cy="50" r="29" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" />
              <text fontSize="10" fontWeight="600" fill="#fff" fontFamily="Onest Variable, sans-serif" letterSpacing="1.6"><textPath href={`#${sealPath}`} textLength="228" lengthAdjust="spacing">{`${ex ? "EXCELLENCE" : "COMPLETION"} · VERIFIED · ${ex ? "EXCELLENCE" : "COMPLETION"} ·`}</textPath></text>
            </svg>
            <span className="display relative text-[3.4cqw] text-white">{cred.score}<span className="text-[1.8cqw]">%</span></span>
          </div>
          <div className="flex w-[32cqw] items-end justify-end gap-[1.4cqw] whitespace-nowrap">
            <div className="text-right">
              <div className="font-mono text-[1.65cqw] uppercase tracking-[0.14em] text-muted">Credential ID</div>
              <div className="mt-[0.4cqw] font-mono text-[1.9cqw] font-medium text-ink">{cred.id}</div>
              <div className="mt-[0.4cqw] font-mono text-[1.65cqw] text-muted">{fmtDate(cred.issued, "en")}</div>
            </div>
            <QR text={verifyUrl(cred.id)} className="h-[8cqw] w-[8cqw] shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
