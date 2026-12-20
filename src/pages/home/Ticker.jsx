import { useApp } from "../../store.jsx";
import { fmtDate } from "../../content/i18n.js";

/* a running line of programs; shown only once there are enough of them to run */
export default function Ticker({ programs }) {
  const { lang, t } = useApp();
  if (!programs || programs.length < 3) return null;
  const items = programs.map((p) => (
    <span key={p.id} className="mx-8 inline-flex items-center gap-3 whitespace-nowrap">
      <span className="font-mono text-[12.5px] text-gold-bright">{p.id}</span>
      <span className="text-[14px] text-white/90">{p.title}</span>
      {p.end && <span className="text-[13px] text-white/70">{fmtDate(p.end, lang)}</span>}
      <span className="text-[13px] text-white/70">{p.issued} {t.issuedN}</span>
      <span className="text-white/30">/</span>
    </span>
  ));
  return <div className="overflow-hidden bg-seal py-3.5" aria-hidden><div className="marquee flex w-max">{items}{items}</div></div>;
}
