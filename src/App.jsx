import { lazy, Suspense } from "react";
import { AppProvider, useApp } from "./store.jsx";
import Home from "./pages/home/Home.jsx";
import { Spinner } from "./components/StateBlock.jsx";

/* the credential page and the admin are loaded only when visited */
const Credential = lazy(() => import("./pages/credential/Credential.jsx"));
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));
const Lost = lazy(() => import("./pages/Lost.jsx"));

function Routes() {
  const { path } = useApp();
  const m = path.match(/^\/c\/([^/]+)\/?$/);
  const page = m ? <Credential id={decodeURIComponent(m[1])} />
    : /^\/admin\/?$/.test(path) ? <Admin />
    : path === "/" || path === "/index.html" ? <Home />
    : <Lost />;
  return <Suspense fallback={<Spinner />}>{page}</Suspense>;
}

export default function App() {
  return (
    <AppProvider>
      <a href="#main" className="sr-only z-[70] rounded bg-seal px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Routes />
    </AppProvider>
  );
}
