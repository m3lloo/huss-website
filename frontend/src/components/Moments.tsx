import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { animate, stagger } from "animejs";
import { prefersReducedMotion } from "../motion/hooks";
import Reveal from "./Reveal";
import Character from "../character/Character";
import Badge from "../character/Badge";
import { SAMPLE } from "../character/avatar";

function AddScreen() {
  return (
    <div className="screen">
      <p className="screen__title">Add someone</p>
      <p className="screen__label">Enter their HUSS code</p>
      <div className="screen__field num">HX7K-29QP</div>
      <div className="screen__row"><span className="chip">Paste</span><span className="chip">Scan QR</span></div>
      <div className="screen__person">
        <Badge config={SAMPLE.sam} size={56} label="Sam's avatar" />
        <span><b>Sam</b><br /><small>Online</small></span>
      </div>
      <span className="screen__cta">Send request</span>
    </div>
  );
}

function ReceivedScreen() {
  return (
    <div className="screen screen--center screen--shout">
      <div className="shake"><Character config={SAMPLE.sam} height={230} shadow label="Sam's character, startled" /></div>
      <p className="screen__shout">HUSS HUSS HUSS</p>
      <p className="screen__from">Sam HUSSed you</p>
      <p className="screen__said">lunch? i am outside</p>
      <span className="screen__cta screen__cta--key">HUSS back</span>
      <div className="screen__row screen__row--wrap"><span className="chip">Haha</span><span className="chip">Seen</span><span className="chip">Fire</span><span className="chip">Bruh</span></div>
    </div>
  );
}

function DoubleScreen() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion() || !root.current) return;
    // Anime.js: two sound waves expand out one after the other, then the two characters hop in turn.
    const waves = animate(root.current.querySelectorAll(".waves span"), { scale: [0.5, 3.2], opacity: [0.9, 0], delay: stagger(240), duration: 1200, ease: "outCubic" });
    const hop = animate(root.current.querySelectorAll(".duo canvas"), { translateY: [0, -22, 0], delay: stagger(160, { start: 250 }), duration: 520, ease: "outQuad" });
    return () => { waves.cancel(); hop.cancel(); };
  }, []);
  return (
    <div className="screen screen--center screen--flash" ref={root}>
      <div className="waves" aria-hidden="true"><span /><span /></div>
      <p className="screen__big">Double HUSS</p>
      <div className="duo">
        <Character config={SAMPLE.you} height={220} shadow={false} yaw={0.35} label="You" />
        <Character config={SAMPLE.sam} height={220} shadow={false} yaw={-0.35} label="Sam" />
      </div>
    </div>
  );
}

interface Moment { id: string; tab: string; title: string; line: string; screen: ReactNode }
const MOMENTS: Moment[] = [
  { id: "add", tab: "Add a friend", title: "Swap codes, or scan one.",
    line: "Everyone has a HUSS code and a QR. Paste theirs, see who it is, send a request.", screen: <AddScreen /> },
  { id: "get", tab: "Get a HUSS", title: "Their character jumps.",
    line: "A HUSS fills the whole screen, with a short note if they wrote one. HUSS back, or answer with a reaction.", screen: <ReceivedScreen /> },
  { id: "double", tab: "Double HUSS", title: "Both press within 30 seconds.",
    line: "HUSS someone, they HUSS you back, and both characters get a green flash and two sound waves.", screen: <DoubleScreen /> },
];

export default function Moments() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + MOMENTS.length) % MOMENTS.length;
    setActive(next);
    tabs.current[next]?.focus();
  }
  const m = MOMENTS[active];
  return (
    <section className="section" id="moments" aria-labelledby="moments-h">
      <div className="container">
        <Reveal className="head"><h2 id="moments-h">Three moments inside HUSS</h2></Reveal>
        <LayoutGroup id="moments">
          <div className="seg" role="tablist" aria-label="Moments" onKeyDown={onKey}>
            {MOMENTS.map((x, i) => (
              <button key={x.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${x.id}`}
                aria-selected={i === active} aria-controls="moment-panel" tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}>
                {i === active && <motion.span className="seg__pill" layoutId="seg-pill" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="seg__label">{x.tab}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <div role="tabpanel" id="moment-panel" aria-labelledby={`tab-${m.id}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div className="moment" key={m.id}
              initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              <div className="moment__text">
                <h3>{m.title}</h3>
                <p className="lead">{m.line}</p>
              </div>
              <div className="moment__stage" data-slot="moment" data-kind="product" data-alt="A screen of the HUSS app for this moment">
                {m.screen}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
