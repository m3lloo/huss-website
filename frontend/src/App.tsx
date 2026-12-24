import { useRelease } from "./useRelease";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Moments from "./components/Moments";
import World from "./components/World";
import Space from "./components/Space";
import Extras from "./components/Extras";
import Builder from "./components/Builder";
import Needs from "./components/Needs";
import Close from "./components/Close";
import Footer from "./components/Footer";

export default function App() {
  const release = useRelease();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav release={release} />
      <main id="main">
        <Hero release={release} />
        <Moments />
        <Builder />
        <World />
        <Space />
        <Extras />
        <Needs />
        <Close release={release} />
      </main>
      <Footer release={release} />
    </>
  );
}
