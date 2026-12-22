import { useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Character, { newLive } from "../character/Character";
import Badge from "../character/Badge";
import Icon from "./Icon";
import { SAMPLE } from "../character/avatar";
import { playHuss } from "../sound";
import { runBurst } from "../burst";
import { prefersReducedMotion } from "../motion/hooks";

export const FRIENDS = [
  { id: "sam", name: "Sam", cfg: SAMPLE.sam, status: "Online", streak: 12 },
  { id: "ines", name: "Ines", cfg: SAMPLE.ines, status: "Offline for 5m", streak: 48 },
  { id: "theo", name: "Theo", cfg: SAMPLE.theo, status: "Online", streak: 3 },
];

/** The app's Home screen: the friend you picked in their scene, everyone else in a strip, and the big HUSS key. */
export default function HussHome() {
  const [who, setWho] = useState(0);
  const [sent, setSent] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const live = useRef(newLive());
  const friend = FRIENDS[who];
  const reduce = useReducedMotion();
  const pops = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);

  function press() {
    playHuss();
    runBurst(live.current);
    const text = note.trim();
    setSent(text ? `${friend.name}’s phone goes HUSS HUSS HUSS, with your note: “${text}”` : `${friend.name}’s phone goes HUSS HUSS HUSS.`);
    setNote(""); setWriting(false);
    if (prefersReducedMotion()) return;
    // Anime.js: three HUSSes float up from the button, one after the other, and a ring ripples out of it.
    if (pops.current) {
      animate(pops.current.children, {
        opacity: [0, 1, 0], translateY: [0, -120], scale: [0.6, 1.15],
        delay: stagger(170), duration: 1000, ease: "outCubic",
      });
    }
    if (ripple.current) animate(ripple.current, { scale: [1, 1.35], opacity: [0.7, 0], duration: 750, ease: "outExpo" });
  }

  return (
    <div className="home">
      <div className="scene home__scene">
        <div className="home__head">
          <div>
            <p className="home__name">{friend.name}</p>
            <p className="home__status"><span className={`presence${friend.status === "Online" ? " presence--on" : ""}`} aria-hidden="true" />{friend.status}</p>
          </div>
          <p className="home__streak"><b className="num"><Icon name="fire" size={20} />{friend.streak}</b>day streak</p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div className="home__stage" key={friend.id} style={{ originY: 1 }}
            initial={reduce ? false : { opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 26, opacity: { duration: 0.15 } }}>
            <Character config={friend.cfg} height={270} animate interactive live={live} label={`${friend.name}'s character`} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="home__people" role="radiogroup" aria-label="Who gets the HUSS">
        {FRIENDS.map((f, i) => (
          <button key={f.id} type="button" role="radio" aria-checked={i === who} className="person" onClick={() => { setWho(i); setSent(null); }}>
            <Badge config={f.cfg} size={56} label={`${f.name}'s avatar`} />
            {f.name}
          </button>
        ))}
      </div>
      {writing && (
        <input className="home__noteinput" autoFocus maxLength={80} value={note} placeholder="Add a short note" aria-label={`Note for ${friend.name}`}
          onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") press(); if (e.key === "Escape") setWriting(false); }} />
      )}
      <div className="home__press">
        <div className="pops" ref={pops} aria-hidden="true"><span>HUSS</span><span>HUSS</span><span>HUSS</span></div>
        <button type="button" className="sidekey" aria-label="Add a note" title="Add a note" aria-expanded={writing} onClick={() => setWriting((w) => !w)}><Icon name="note" size={26} /></button>
        <button type="button" className="huss-btn" onClick={press} aria-label={`HUSS ${friend.name}`}>
          <span className="huss-btn__ripple" ref={ripple} aria-hidden="true" />
          <span className="huss-btn__label"><Icon name="sound" size={34} />HUSS</span>
        </button>
        <a className="sidekey" href="#space" aria-label="Our space" title="Our space"><Icon name="heart" size={26} /></a>
      </div>
      <p className="home__note" role="status">{sent ?? "Tap to make some noise."}</p>
    </div>
  );
}
