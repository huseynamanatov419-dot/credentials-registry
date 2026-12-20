import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { admin } from "../../core/api.js";
import { Button } from "../../ui.jsx";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import { useAsk } from "../../components/Modal.jsx";
import Programs from "./Programs.jsx";
import Creds from "./Creds.jsx";
import Account from "./Account.jsx";

/* signed-in shell: tabs, program list, toast, the shared confirm dialog */
export default function Panel({ a, files, onOut }) {
  const [tab, setTab] = useState("creds");
  const [progs, setProgs] = useState(null);
  const [progErr, setProgErr] = useState("");
  const [prog, setProg] = useState("");
  const [toast, setToast] = useState("");
  const [ask, dialog] = useAsk();
  const timer = useRef(0);
  const say = useCallback((m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 3600); }, []);
  const guard = useCallback((e) => { if (e.status === 401) onOut(); else say(e.message); }, [onOut, say]);
  const loadProgs = useCallback(() => {
    setProgErr("");
    return admin("programs").then((j) => { setProgs(j.programs); if (!j.programs.length) setTab("programs"); setProg((p) => (j.programs.some((x) => x.id === p) ? p : j.programs[0]?.id || "")); })
      .catch((e) => { setProgErr(e.message); guard(e); });
  }, [guard]);
  useEffect(() => { loadProgs(); }, [loadProgs]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tabs = Object.entries(a.tabs);
  return (
    <div>
      <div role="tablist" aria-label={a.badge} className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} id={`tab-${k}`} aria-controls="tabpanel" onClick={() => setTab(k)}
            className={`min-h-11 rounded-md px-4 text-[14px] font-medium transition-colors ${tab === k ? "bg-ink text-white" : "text-muted hover:bg-sunk hover:text-ink"}`}>{l}</button>
        ))}
        {!files && <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-accent-ink"><AlertTriangle size={14} aria-hidden />{a.noBlob}</span>}
      </div>
      <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {progErr && !progs ? <div className="mt-8"><ErrorBlock text={progErr} retry={loadProgs} retryLabel={a.retry} /></div>
          : !progs ? <Spinner />
          : tab === "programs" ? <Programs a={a} progs={progs} reload={loadProgs} say={say} guard={guard} ask={ask} />
          : tab === "account" ? <Account a={a} say={say} guard={guard} />
          : progs.length === 0 ? (
            <div className="mx-auto mt-14 max-w-[520px] text-center">
              <h2 className="display text-[30px]">{a.firstProgTitle}</h2>
              <p className="mt-2 text-[15px] text-muted">{a.firstProg}</p>
              <Button className="mt-6" onClick={() => setTab("programs")}><Plus size={16} aria-hidden />{a.newProg}</Button>
            </div>
          ) : <Creds a={a} progs={progs} prog={prog} setProg={setProg} files={files} say={say} guard={guard} ask={ask} />}
      </div>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && <div className="fadein pointer-events-auto rounded-lg bg-ink px-4 py-2.5 text-[14px] text-white shadow-xl">{toast}</div>}
      </div>
      {dialog}
    </div>
  );
}
