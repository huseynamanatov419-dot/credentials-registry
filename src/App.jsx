import { AppProvider, useApp } from "./store.jsx";
import Home from "./pages/Home.jsx";
import Credential from "./pages/Credential.jsx";
import { lazy, Suspense } from "react";
const Admin = lazy(() => import("./pages/Admin.jsx"));

function Routes() {
  const { path } = useApp();
  const m = path.match(/^\/c\/([^/]+)\/?$/);
  if (m) return <Credential id={decodeURIComponent(m[1])} />;
  if (path.startsWith("/admin")) return <Suspense fallback={null}><Admin /></Suspense>;
  return <Home />;
}
export default function App() {
  return <AppProvider><Routes /></AppProvider>;
}
