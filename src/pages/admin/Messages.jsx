import { useCallback, useEffect, useState } from "react";
import { Check, Mail, RotateCcw, Trash2 } from "lucide-react";
import { admin } from "../../core/api.js";
import { useApp } from "../../store.jsx";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";

/* what came in through "Feedback & Contact": newest first, unread ones marked, read / delete per message */
export default function Messages({ a, say, guard, ask, onCount }) {
  const { t } = useApp();
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [only, setOnly] = useState("all");
  const load = useCallback(() => {
    setErr("");
    return admin("feedback").then((j) => { setList(j.messages); onCount?.(j.messages.filter((m) => !m.read).length); })
      .catch((e) => { setErr(e.message); guard(e); });
  }, [guard, onCount]);
  useEffect(() => { load(); }, [load]);

  const read = async (m, v) => { try { await admin("feedback.read", { id: m.id, read: v }); await load(); } catch (e) { guard(e); } };
  const del = async (m) => {
    if (!(await ask({ title: a.msg.delQ, lead: a.msg.delLead, ok: a.msg.del, cancel: a.cancel, danger: true }))) return;
    try { await admin("feedback.delete", { id: m.id }); say(a.msg.deleted); await load(); } catch (e) { guard(e); }
  };
  const link = (c) => (/^\S+@\S+\.\S+$/.test(c) ? `mailto:${c}` : /^https?:\/\/[^\s]+$/i.test(c) ? c : /linkedin\.com\//i.test(c) ? `https://${c.replace(/^\/+/, "")}` : "");
  const shown = (list || []).filter((m) => only === "all" || !m.read);
  const fmt = (s) => new Date(s).toLocaleString("az-AZ", { timeZone: "Asia/Baku", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  if (err && !list) return <div className="mt-8"><ErrorBlock text={`${a.loadErr} ${err}`} retry={load} retryLabel={a.retry} /></div>;
  if (!list) return <Spinner />;
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={a.msg.filter} className="inline-flex rounded-md border border-line p-0.5">
          {[["all", a.msg.all(list.length)], ["unread", a.msg.unread(list.filter((m) => !m.read).length)]].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)}
              className={`min-h-9 rounded px-3.5 text-[13.5px] font-medium ${only === k ? "bg-seal text-white" : "text-muted hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        <button type="button" onClick={load} className="text-[13.5px] text-seal hover:underline">{a.msg.refresh}</button>
      </div>
      {shown.length === 0 ? (
        <div className="mt-5 rounded-xl border border-line bg-raised p-10 text-center text-[15px] text-muted">{a.msg.empty}</div>
      ) : (
        <ul className="mt-5 space-y-3">
          {shown.map((m) => {
            const href = link(m.contact);
            return (
              <li key={m.id} className={`rounded-xl border bg-raised p-5 ${m.read ? "border-line" : "border-seal/40 shadow-[inset_3px_0_0_var(--color-seal)]"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!m.read && <span className="rounded bg-seal px-1.5 py-0.5 text-[11px] font-semibold text-white">{a.msg.new}</span>}
                      <span className="rounded-full border border-line px-2.5 py-0.5 text-[12px] text-muted">{t.fb.cats[m.category] || m.category}</span>
                      <span className="font-mono text-[12px] text-faint">{fmt(m.at)}</span>
                    </div>
                    <div className="mt-2 text-[15px] font-semibold">{m.name || a.msg.noName}</div>
                    <div className="text-[13.5px]">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="link-u text-seal">{m.contact}</a> : <span className="text-muted">{m.contact || "—"}</span>}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {href && /^mailto:/.test(href) && <a href={href} className="grid h-9 w-9 place-items-center rounded text-muted hover:bg-sunk hover:text-ink" aria-label={a.msg.reply} title={a.msg.reply}><Mail size={16} aria-hidden /></a>}
                    <button type="button" onClick={() => read(m, !m.read)} aria-label={m.read ? a.msg.markUnread : a.msg.markRead} title={m.read ? a.msg.markUnread : a.msg.markRead}
                      className="grid h-9 w-9 place-items-center rounded text-muted hover:bg-sunk hover:text-ink">{m.read ? <RotateCcw size={16} aria-hidden /> : <Check size={16} aria-hidden />}</button>
                    <button type="button" onClick={() => del(m)} aria-label={a.msg.del} title={a.msg.del} className="grid h-9 w-9 place-items-center rounded text-muted hover:bg-bad-tint hover:text-bad"><Trash2 size={16} aria-hidden /></button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-ink">{m.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
