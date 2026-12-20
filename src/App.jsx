import { lazy, Suspense } from "react";
import { AppProvider, useApp } from "./store.jsx";
import Home from "./pages/home/Home.jsx";
import { Spinner } from "./components/StateBlock.jsx";

/* the credential page and the admin are loaded only when visited */
const Credential = lazy(() => import("./pages/credential/Credential.jsx"));
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));
const Lost = lazy(() => import("./pages/Lost.jsx"));
const Museum = lazy(() => import("./pages/museum/Museum.jsx"));

function Routes() {
  const { path } = useApp();
  const m = path.match(/^\/c\/([^/]+)\/?$/);
  const page = m ? <Credential id={decodeURIComponent(m[1])} />
    : /^\/admin\/?$/.test(path) ? <Admin />
    : /^\/museum\/?$/.test(path) ? <Museum />
    : path === "/" || path === "/index.html" ? <Home />
    : <Lost />;
  return <Suspense fallback={<Spinner />}>{page}</Suspense>;
}

export default function App() {
  return (
    <AppProvider>
      <a href="#main" className="fixed left-4 top-4 z-[70] -translate-y-24 rounded bg-ink px-4 py-2 text-white transition-transform focus:translate-y-0">Skip to content</a>
      <Routes />
    </AppProvider>
  );
}
