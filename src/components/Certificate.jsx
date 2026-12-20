import { BRAND, verifyUrl } from "../core/brand.js";
import { fmtDate } from "../content/i18n.js";
import { Mark } from "../ui.jsx";
import QR from "./QR.jsx";

/* The certificate, drawn from the registry record (DESIGN.md §8). One drawing for screen, PDF and print:
   every size is in container units, so it scales as a whole. Always in English, like the certificates. */
export default function Certificate({ cred, program, t, className = "" }) {
  const ex = cred.tier === "excellence";
  return (
    <div lang="en" className={`relative aspect-[1.414/1] w-full overflow-hidden rounded-[2px] bg-white ${className}`} style={{ containerType: "inline-size" }}>
      <div className="absolute inset-x-0 top-0 h-[0.9cqw] bg-accent" />
      <div className="absolute inset-[3.2cqw] border border-line" />
      <div className="relative flex h-full flex-col px-[7.5cqw] pb-[7cqw] pt-[7.2cqw]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-[1.4cqw]">
            <Mark className="h-[4.2cqw] w-[4.2cqw]" />
            <span className="text-[1.9cqw] font-semibold text-ink">{program?.org || BRAND.issuer || "Credentials Registry"}</span>
          </div>
          <span className="font-mono text-[1.9cqw] text-muted">{cred.id}</span>
        </div>

        <div className="mt-[6cqw] text-[2cqw] font-semibold" style={{ color: ex ? "#B8050F" : "#475569" }}>{t.certOf[cred.tier]}</div>
        <div className="mt-[1.2cqw] text-[1.8cqw] text-muted">{t.awarded}</div>
        <div className="mt-[0.6cqw] text-[6cqw] font-bold leading-[1.02] tracking-[-0.035em] text-ink">{cred.name}</div>
        <div className="mt-[2.4cqw] max-w-[62cqw] text-[1.9cqw] leading-snug text-muted">
          {t.forDone} <span className="font-semibold text-ink">{program?.title || cred.program}</span>
        </div>

        <div className="mt-auto grid grid-cols-[1fr_auto_auto] items-end gap-[5cqw] whitespace-nowrap border-t border-line pt-[2.4cqw]">
          <div>
            <div className="text-[1.9cqw] text-muted">Instructor</div>
            <div className="mt-[0.4cqw] text-[1.9cqw] font-semibold text-ink">{program?.instructor || "—"}</div>
          </div>
          <div className="flex items-end gap-[3cqw]">
            <div>
              <div className="text-[1.9cqw] text-muted">Final quiz</div>
              <div className="mt-[0.2cqw] font-mono text-[3.4cqw] font-medium leading-none" style={{ color: ex ? "#E30613" : "#0F172A" }}>{cred.score}%</div>
            </div>
            <div>
              <div className="text-[1.9cqw] text-muted">Issued</div>
              <div className="mt-[0.4cqw] text-[1.9cqw] font-semibold text-ink">{fmtDate(cred.issued, "en")}</div>
            </div>
          </div>
          <div className="flex items-end">
            <QR text={verifyUrl(cred.id)} className="h-[9cqw] w-[9cqw]" label={`QR · ${cred.id}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
