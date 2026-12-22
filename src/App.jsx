import { lazy, Suspense } from "react";
import { AppProvider, useApp } from "./store.jsx";
import Home from "./pages/Home.jsx";
import ChapterHome from "./pages/chapter/ChapterHome.jsx";
import { Spinner } from "./components/StateBlock.jsx";

/* the credential page and the admin are loaded only when visited */
const Credential = lazy(() => import("./pages/Credential.jsx"));
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));
const Lost = lazy(() => import("./pages/Lost.jsx"));
const Museum = lazy(() => import("./pages/museum/Museum.jsx"));
const About = lazy(() => import("./pages/chapter/ChapterPages.jsx").then((m) => ({ default: m.About })));
const EventsPage = lazy(() => import("./pages/chapter/ChapterPages.jsx").then((m) => ({ default: m.EventsPage })));
const EventDetail = lazy(() => import("./pages/chapter/ChapterPages.jsx").then((m) => ({ default: m.EventDetail })));
const Board = lazy(() => import("./pages/chapter/ChapterPages.jsx").then((m) => ({ default: m.Board })));

function Routes() {
  const { path } = useApp();
  const m = path.match(/^\/c\/([^/]+)\/?$/);
  const ev = path.match(/^\/events\/([a-z0-9-]+)\/?$/);
  const page = m ? <Credential id={decodeURIComponent(m[1])} />
    : /^\/admin\/?$/.test(path) ? <Admin />
    : /^\/museum\/?$/.test(path) ? <Museum />
    : /^\/verify\/?$/.test(path) ? <Home />
    : /^\/about\/?$/.test(path) ? <About />
    : /^\/events\/?$/.test(path) ? <EventsPage />
    : ev ? <EventDetail id={ev[1]} />
    : /^\/board\/?$/.test(path) ? <Board />
    : path === "/" || path === "/index.html" ? <ChapterHome />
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
