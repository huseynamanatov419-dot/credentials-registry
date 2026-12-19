import { Sparkles } from "lucide-react";
import { useApp } from "../../store.jsx";
import { PASS } from "../../core/id.js";
import { BRAND } from "../../core/brand.js";
import { fmtDate } from "../../content/i18n.js";
import { Kicker, TierBadge, CountUp } from "../../ui.jsx";
import QR from "../../components/QR.jsx";

/* the registry record beside the certificate: holder, score against the line, program facts, QR */
export default function Record({ c, p, views, url }) {
  const { t, lang } = useApp();
  const ex = c.tier === "excellence";
  const rows = [
    [t.program, <span key="p" className="font-medium">{p?.title || c.program}</span>],
    [t.issuer, [p?.org || BRAND.issuer, p?.team].filter(Boolean).join(" · ") || "—"],
    [t.period, p ? `${fmtDate(p.start, lang)} – ${fmtDate(p.end, lang)}` : "—"],
    [t.load, p && (p.sessions || p.hours) ? [p.sessions && `${p.sessions} ${t.sessions}`, p.hours && `${p.hours} ${t.hours}`].filter(Boolean).join(" · ") : "—"],
    [t.instructor, p?.instructor || "—"],
    [t.issued, fmtDate(c.issued, lang)],
    [t.views, <span key="v" className="num">{views}</span>],
  ];
  return (
    <aside className="flex min-w-0 flex-col gap-6" aria-label={t.holder}>
      <div className="rounded-xl border border-line bg-raised p-6 lg:p-7">
        <Kicker>{t.holder}</Kicker>
        <div className="display mt-2 break-words text-[clamp(28px,3vw,38px)] leading-[1.05]">{c.name}</div>
        <div className="mt-4"><TierBadge tier={c.tier} t={t} size="lg" /></div>
        <div className="mt-7">
          <div className="flex items-end justify-between">
            <Kicker>{t.result}</Kicker>
            <span className={`display num text-[44px] leading-none ${ex ? "text-gold" : "text-seal"}`}><CountUp value={c.score} format={(v) => `${Math.round(v)}`} /><span className="text-[22px]">%</span></span>
          </div>
          <div className="relative mt-3 h-3 rounded-full bg-sunk" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.score} aria-label={t.result}>
            <div className={`fill h-full rounded-full ${ex ? "bg-[linear-gradient(90deg,#d9a441,#a97a22)]" : "bg-[linear-gradient(90deg,#7c8c99,#10324a)]"}`} style={{ width: `${c.score}%` }} />
            <div className="absolute -top-1.5 bottom-[-6px] w-[2px] bg-gold" style={{ left: `${PASS}%` }} aria-hidden />
          </div>
          <div className="relative mt-1.5 flex justify-between text-[12.5px] text-muted">
            <span>0</span><span className="font-semibold text-gold">{PASS}% · {t.threshold}</span>
          </div>
        </div>
      </div>

      <dl className="rounded-xl border border-line bg-raised text-[14px]">
        {rows.map(([k, v], i) => (
          <div key={k} className={`flex flex-wrap justify-between gap-x-6 gap-y-1 px-6 py-3.5 ${i ? "border-t border-line-soft" : ""}`}>
            <dt className="text-muted">{k}</dt><dd className="min-w-0 text-right">{v}</dd>
          </div>
        ))}
      </dl>

      {p?.skills?.length > 0 && (
        <div className="rounded-xl border border-line bg-raised p-6">
          <Kicker className="flex items-center gap-2"><Sparkles size={14} aria-hidden />{t.skills}</Kicker>
          <ul className="mt-3 flex flex-wrap gap-2">{p.skills.map((s) => <li key={s} className="rounded-full border border-line bg-surface px-3 py-1 text-[13px]">{s}</li>)}</ul>
        </div>
      )}

      <div className="flex items-center gap-5 rounded-xl border border-line bg-raised p-5">
        <QR text={url} className="h-24 w-24 shrink-0" label={`QR · ${c.id}`} />
        <div className="min-w-0">
          <Kicker>{t.actions.qr}</Kicker>
          <p className="mt-1.5 text-[14px] text-muted">{t.scan}</p>
          <div className="mt-1.5 break-all font-mono text-[12px] text-seal">{url.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    </aside>
  );
}
