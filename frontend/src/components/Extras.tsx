import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { animate, stagger } from "animejs";
import { prefersReducedMotion } from "../motion/hooks";
import Reveal from "./Reveal";
import Badge from "../character/Badge";
import { ACCENTS, SAMPLE } from "../character/avatar";
import { FRIENDS } from "./HussHome";

const REACTIONS = ["HUSS back", "Haha", "Seen", "Fire", "Bruh"];
const KEY = "huss-accent";

/** Applies one of the app's eight accent colours to this whole page. */
export function useStoredAccent(): [number, (i: number) => void] {
  const [i, setI] = useState(() => {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 && n < ACCENTS.length ? n : 0;
  });
  useEffect(() => {
    document.documentElement.style.setProperty("--color-accent", ACCENTS[i].color);
    document.documentElement.style.setProperty("--color-focus", ACCENTS[i].color);
    localStorage.setItem(KEY, String(i));
  }, [i]);
  return [i, setI];
}

export default function Extras() {
  const [accent, setAccent] = useStoredAccent();
  const reduce = useReducedMotion();
  const swatches = useRef<HTMLDivElement>(null);
  const [reaction, setReaction] = useState<string | null>(null);
  const [widget, setWidget] = useState<"idle" | "sending" | "sent">("idle");
  const sendFromWidget = () => {
    if (widget !== "idle") return;
    setWidget("sending");
    setTimeout(() => setWidget("sent"), 600);
    setTimeout(() => setWidget("idle"), 2400);
  };
  const pickAccent = (i: number) => {
    setAccent(i);
    if (prefersReducedMotion() || !swatches.current) return;
    // Anime.js: a wave of pops spreads out from the swatch you chose.
    animate(swatches.current.children, { scale: [1, 1.28, 1], delay: stagger(55, { from: i }), duration: 520, ease: "outBack" });
  };
  const tile = (n: number) => ({
    initial: reduce ? false : { opacity: 0, y: 32 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -8% 0px" },
    whileHover: reduce ? undefined : { y: -4 },
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const, delay: n * 0.07 },
  });
  return (
    <section className="section" id="extras" aria-labelledby="extras-h">
      <div className="container">
        <Reveal className="head"><h2 id="extras-h">Little things that add up</h2></Reveal>
        <div className="bento">
          <motion.article className="tile tile--7" {...tile(0)}>
            <h3>See who is around</h3>
            <ul className="friends" aria-label="Sample friends">
              {FRIENDS.map((f) => (
                <li key={f.id}>
                  <Badge config={f.cfg} size={48} ring={f.status === "Online"} label={`${f.name}'s avatar`} />
                  <span className="friends__name">{f.name}</span>
                  <span className="friends__status">{f.status}</span>
                </li>
              ))}
            </ul>
          </motion.article>
          <motion.article className="tile tile--5" {...tile(1)}>
            <h3>Eight accent colours</h3>
            <p>Pick one. This page takes it too.</p>
            <div className="swatches" role="radiogroup" aria-label="Accent colour" ref={swatches}>
              {ACCENTS.map((a, i) => (
                <button key={a.name} type="button" role="radio" aria-checked={i === accent} aria-label={a.name} title={a.name}
                  className="swatch" style={{ ["--c" as string]: a.color }} onClick={() => pickAccent(i)} />
              ))}
            </div>
          </motion.article>
          <motion.article className="tile tile--4" {...tile(2)}>
            <p className="tile__statement">Ten in a day counts once.</p>
            <p>Streaks reward showing up, not spamming.</p>
          </motion.article>
          <motion.article className="tile tile--4" {...tile(3)}>
            <h3>Answer without typing</h3>
            <div className="incoming"><Badge config={SAMPLE.sam} size={44} ring label="Sam's avatar" /><span><b>HUSS from Sam</b><small>Tap an answer</small></span></div>
            <div className="pills" role="radiogroup" aria-label="Answer Sam">
              {REACTIONS.map((r) => (
                <motion.button key={r} type="button" role="radio" aria-checked={reaction === r} className="pill-btn"
                  whileTap={reduce ? undefined : { scale: 0.9 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  onClick={() => setReaction(r)}>{r}</motion.button>
              ))}
            </div>
            <p className="tile__answer" role="status">{reaction ? `Sam sees “${reaction}”.` : "One reaction for each HUSS."}</p>
          </motion.article>
          <motion.article className="tile tile--4" {...tile(4)}>
            <h3>A home-screen widget</h3>
            <div className="widget">
              <Badge config={SAMPLE.sam} size={56} ring label="Sam's avatar" />
              <span className="widget__who"><b>Sam</b><small>Online</small></span>
              <motion.button type="button" className="widget__btn" onClick={sendFromWidget} aria-label="HUSS Sam from the widget"
                whileTap={reduce ? undefined : { scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>HUSS</motion.button>
            </div>
            <p className="tile__answer" role="status">{widget === "sending" ? "Sending…" : widget === "sent" ? "Sent!" : "Tap it without opening the app. The app also tells you when a newer version is out."}</p>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
