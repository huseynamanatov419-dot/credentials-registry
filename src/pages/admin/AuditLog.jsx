import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { admin } from "../../core/api.js";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import { Button } from "../../ui.jsx";

/* Baku time as 21.12.2026 · 00:39 (browsers lack Azerbaijani month names, so digits for both languages) */
const when = (iso) => {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baku", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
    return `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}`;
  } catch { return iso; }
};
const tone = (k) => (/delete|revoke/.test(k) ? "text-bad" : /restore|create|import|attach/.test(k) ? "text-ok" : "text-ink");

/* the chronology of every change made here (written by the API, read-only in the panel) */
export default function AuditLog({ a, guard }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState("");
  const load = useCallback(() => { setErr(""); setRows(null); admin("audit").then((j) => setRows(j.entries)).catch((e) => { setErr(e.message); guard(e); }); }, [guard]);
  useEffect(load, [load]);
  const L = a.log;
  return (
    <section className="mt-8" aria-labelledby="log-t">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="log-t" className="text-[18px] font-semibold">{L.title}</h2>
          <p className="mt-1 max-w-[680px] text-[13.5px] text-muted">{L.lead}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={load}><RefreshCw size={15} aria-hidden />{L.refresh}</Button>
      </div>
      {err && !rows ? <div className="mt-6"><ErrorBlock text={err} retry={load} retryLabel={a.retry} /></div>
        : !rows ? <Spinner />
        : !rows.length ? <p className="mt-6 rounded-xl border border-line bg-raised p-6 text-[14px] text-muted">{L.empty}</p>
        : (
          <div className="thin-scroll mt-5 overflow-x-auto rounded-xl border border-line bg-raised">
            <table className="tbl min-w-[720px]">
              <thead><tr><th scope="col">{L.when}</th><th scope="col">{L.what}</th><th scope="col">{L.target}</th><th scope="col">{L.detail}</th></tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={`${r.at}-${i}`}>
                  <td className="whitespace-nowrap text-[13px] text-muted"><time dateTime={r.at}>{when(r.at)}</time></td>
                  <td className={`whitespace-nowrap text-[13.5px] font-medium ${tone(r.action)}`}>{L.names[r.action] || r.action}</td>
                  <td className="whitespace-nowrap font-mono text-[12.5px]">{r.target}</td>
                  <td className="text-[13px] text-muted">{r.detail}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
    </section>
  );
}
