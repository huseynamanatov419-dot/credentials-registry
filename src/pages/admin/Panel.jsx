import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { admin } from "../../core/api.js";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import { useAsk } from "../../components/Modal.jsx";
import Programs from "./Programs.jsx";
import Creds from "./Creds.jsx";
import Account from "./Account.jsx";
import Messages from "./Messages.jsx";
import AuditLog from "./AuditLog.jsx";
import { CATALOGUE, ORG } from "../../content/programs.js";

/* signed-in shell: tabs, program list, toast, the shared confirm dialog */
export default function Panel({ a, files, onOut }) {
  const [tab, setTab] = useState("creds");
  const [progs, setProgs] = useState(null);
  const [progErr, setProgErr] = useState("");
  const [prog, setProg] = useState("");
  const [toast, setToast] = useState("");
  const [unread, setUnread] = useState(0);
  const [ask, dialog] = useAsk();
  const timer = useRef(0);
  const say = useCallback((m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 3600); }, []);
  const guard = useCallback((e) => { if (e.status === 401) onOut(); else say(e.message); }, [onOut, say]);
  const loadProgs = useCallback(() => {
    setProgErr("");
    return admin("programs").then((j) => { setProgs(j.programs); setProg((p) => (!p || j.programs.some((x) => x.id === p) ? p : "")); })
      .catch((e) => { setProgErr(e.message); guard(e); });
  }, [guard]);
  /* programs from the season list that the registry doesn't have yet are added before anyone is issued one */
  const ensure = useCallback(async (codes) => {
    const have = new Set((progs || []).map((p) => p.id));
    const missing = codes.filter((c) => c && !have.has(c)).map((c) => CATALOGUE.find((x) => x.id === c)).filter(Boolean);
    for (const c of missing) await admin("program.save", { program: { id: c.id, title: c.title, org: ORG, summary: c.summary } });
    if (missing.length) await loadProgs();
  }, [progs, loadProgs]);
  useEffect(() => { loadProgs(); admin("feedback").then((j) => setUnread(j.messages.filter((m) => !m.read).length)).catch(() => {}); }, [loadProgs]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tabs = Object.entries(a.tabs);
  return (
    <div>
      <div role="tablist" aria-label={a.badge} className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} id={`tab-${k}`} aria-controls="tabpanel" onClick={() => setTab(k)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-[14px] font-medium transition-colors ${tab === k ? "bg-seal text-white" : "text-muted hover:bg-sunk hover:text-ink"}`}>
            {l}{k === "messages" && unread > 0 && <span className={`rounded-full px-1.5 text-[11.5px] font-semibold leading-5 ${tab === k ? "bg-white text-seal" : "bg-bad text-white"}`} aria-label={`${unread}`}>{unread}</span>}</button>
        ))}
        {!files && <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-gold"><AlertTriangle size={14} aria-hidden />{a.noBlob}</span>}
      </div>
      <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {progErr && !progs ? <div className="mt-8"><ErrorBlock text={progErr} retry={loadProgs} retryLabel={a.retry} /></div>
          : !progs ? <Spinner />
          : tab === "programs" ? <Programs a={a} progs={progs} reload={loadProgs} say={say} guard={guard} ask={ask} />
          : tab === "messages" ? <Messages a={a} say={say} guard={guard} ask={ask} onCount={setUnread} />
          : tab === "audit" ? <AuditLog a={a} guard={guard} />
          : tab === "account" ? <Account a={a} say={say} guard={guard} />
          : <Creds a={a} progs={progs} prog={prog} setProg={setProg} ensure={ensure} files={files} say={say} guard={guard} ask={ask} />}
      </div>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && <div className="fadein pointer-events-auto rounded-lg bg-ink px-4 py-2.5 text-[14px] text-white shadow-xl">{toast}</div>}
      </div>
      {dialog}
    </div>
  );
}
