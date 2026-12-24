import { motion, useReducedMotion } from "motion/react";
import type { Release } from "../api";
import Badge from "../character/Badge";
import { SAMPLE } from "../character/avatar";

const EXPLORE = [["moments", "Moments"], ["character", "Character"], ["world", "World"], ["space", "Our space"], ["extras", "Extras"], ["needs", "Needs"]] as const;

export default function Footer({ release }: { release: Release }) {
  const reduce = useReducedMotion();
  const toTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    (document.getElementById("top") as HTMLElement | null)?.focus?.({ preventScroll: true });
  };
  return (
    <footer className="footer">
      <motion.div
        className="container footer__grid"
        initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="footer__brand">
          <p className="footer__mark">HUSS</p>
          <p className="footer__small">A little notification. A lot of HUSS.</p>
          <ul className="footer__cast" aria-label="Sample characters">
            <li><Badge config={SAMPLE.sam} size={44} label="Sam" /></li>
            <li><Badge config={SAMPLE.ines} size={44} label="Ines" /></li>
            <li><Badge config={SAMPLE.theo} size={44} label="Theo" /></li>
          </ul>
        </div>
        <nav className="footer__col" aria-label="On this page">
          <h2>Explore</h2>
          <ul>{EXPLORE.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
        </nav>
        <nav className="footer__col" aria-label="The app">
          <h2>The app</h2>
          <ul>
            <li><a href={release.apk_url}>Download APK</a></li>
            <li><a href={release.notes_url}>Release notes</a></li>
            <li><a href="https://github.com/m3lloo/huss">GitHub</a></li>
          </ul>
        </nav>
        <div className="footer__get">
          <h2>Get HUSS</h2>
          <p className="footer__small num">{`Android, version ${release.version}`}</p>
          <a className="btn btn--primary" href={release.apk_url}>Download the APK</a>
        </div>
        <div className="footer__bar">
          <p className="footer__small">HUSS is not affiliated with Roblox.</p>
          <a className="footer__top" href="#top" onClick={toTop}>Back to top</a>
        </div>
      </motion.div>
    </footer>
  );
}
