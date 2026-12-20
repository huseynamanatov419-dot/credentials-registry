import { usePrograms } from "../../hooks/usePrograms.js";
import { TopNav, Footer } from "../../ui.jsx";
import Hero from "./Hero.jsx";
import How from "./How.jsx";
import Tiers from "./Tiers.jsx";
import Programs from "./Programs.jsx";
import Trust from "./Trust.jsx";
import Faq from "./Faq.jsx";
import Again from "./Again.jsx";
import MuseumTeaser from "./MuseumTeaser.jsx";

export default function Home() {
  const { phase, reg, retry } = usePrograms();
  return (
    <>
      <TopNav />
      <main id="main">
        <Hero reg={reg} />
        <How />
        <Tiers />
        <MuseumTeaser />
        <Programs reg={reg} phase={phase} retry={retry} />
        <Trust />
        <Faq />
        <Again reg={reg} />
      </main>
      <Footer />
    </>
  );
}
