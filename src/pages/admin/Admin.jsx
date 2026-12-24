import { useEffect } from "react";
import { Database, LogOut } from "lucide-react";
import { useApp } from "../../store.jsx";
import { A } from "../../content/admin.js";
import { useAdminAuth } from "../../hooks/useAdminAuth.js";
import { Logo, Button, LangSwitch } from "../../ui.jsx";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import Gate from "./Gate.jsx";
import Panel from "./Panel.jsx";

export default function Admin() {
  const { lang } = useApp();
  const a = A[lang];
  const auth = useAdminAuth();
  const st = auth.status;
  useEffect(() => { document.title = `${a.badge} · Credentials`; }, [a.badge]);
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex items-center gap-4"><Logo /><span className="hidden rounded bg-seal px-2 py-0.5 text-[12px] font-medium text-white sm:inline">{a.badge}</span></div>
          <div className="flex items-center gap-3">
            <LangSwitch />
            {auth.signed && st?.store && <Button variant="ghost" size="sm" onClick={auth.signOut}><LogOut size={15} aria-hidden />{a.signOut}</Button>}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8">
        {!st && <Spinner />}
        {st?.error && <ErrorBlock text={`${a.statusError} ${st.error}`} retry={auth.reload} retryLabel={a.retry} />}
        {st && !st.error && !st.store && (
          <div className="mx-auto max-w-[620px] rounded-xl border border-line bg-raised p-8">
            <Database className="text-seal" aria-hidden />
            <h1 className="display mt-4 text-[30px] leading-tight">{a.noStoreTitle}</h1>
            <p className="mt-3 text-[15px] text-muted">{a.noStore}</p>
          </div>
        )}
        {st?.store && !auth.signed && <Gate a={a} first={!st.claimed} setupOpen={!!st.setupOpen} signIn={auth.signIn} verifyCode={auth.verifyCode} />}
        {st?.store && auth.signed && <Panel a={a} files={st.files} onOut={auth.signOut} />}
      </main>
    </div>
  );
}
