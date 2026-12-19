import { createContext, useContext, useEffect, useState } from "react";
import { T } from "./content/i18n.js";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

/* tiny path router: "/", "/c/ID", "/admin" */
export function go(path) {
  if (path === location.pathname) return;
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0 });
}

export function AppProvider({ children }) {
  const [lang, setLangS] = useState(() => { try { return localStorage.getItem("cv-lang") || "az"; } catch { return "az"; } });
  const [path, setPath] = useState(location.pathname);
  useEffect(() => { const f = () => setPath(location.pathname); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l) => { setLangS(l); try { localStorage.setItem("cv-lang", l); } catch {} };
  return <Ctx.Provider value={{ lang, setLang, t: T[lang], path }}>{children}</Ctx.Provider>;
}
