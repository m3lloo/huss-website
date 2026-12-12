import { useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { motion, useReducedMotion } from "motion/react";
import Character, { newLive } from "../character/Character";
import Badge from "../character/Badge";
import { SAMPLE } from "../character/avatar";
import { playHuss } from "../sound";
import { runBurst } from "../burst";
import { prefersReducedMotion } from "../motion/hooks";

export const FRIENDS = [
  { id: "sam", name: "Sam", cfg: SAMPLE.sam, status: "Online" },
  { id: "ines", name: "Ines", cfg: SAMPLE.ines, status: "Offline for 5m" },
  { id: "theo", name: "Theo", cfg: SAMPLE.theo, status: "Online" },
];

/** The app's Home screen: pick one friend, their character above the big HUSS button. */
export default function HussHome() {
  const [who, setWho] = useState(0);
  const [sent, setSent] = useState(0);
  const live = useRef(newLive());
  const friend = FRIENDS[who];
  const reduce = useReducedMotion();
  const pops = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);

  function press() {
    playHuss();
    runBurst(live.current);
    setSent((n) => n + 1);
    if (prefersReducedMotion()) return;
    // Anime.js: three HUSSes float up from the button, one after the other, and a ring ripples out of it.
    if (pops.current) {
      animate(pops.current.children, {
        opacity: [0, 1, 0], translateY: [0, -120], scale: [0.6, 1.15],
        delay: stagger(170), duration: 1000, ease: "outCubic",
      });
    }
    if (ripple.current) animate(ripple.current, { scale: [1, 1.9], opacity: [0.7, 0], duration: 750, ease: "outExpo" });
  }

  return (
    <div className="home">
      <div className="home__top">
        <span className="home__brand"><img src="/huss-icon.png" width="28" height="28" alt="" />HUSS</span>
      </div>
      <div className="home__chips" role="radiogroup" aria-label="Who gets the HUSS">
        {FRIENDS.map((f, i) => (
          <button key={f.id} type="button" role="radio" aria-checked={i === who} className="rchip" onClick={() => setWho(i)}>
            <Badge config={f.cfg} size={32} label={`${f.name}'s avatar`} />
            {f.name}
          </button>
        ))}
      </div>
      <div className="home__stage">
        <Character config={friend.cfg} height={270} animate interactive live={live} label={`${friend.name}'s character`} />
      </div>
      <div className="home__press">
        <div className="pops" ref={pops} aria-hidden="true"><span>HUSS</span><span>HUSS</span><span>HUSS</span></div>
        <motion.button type="button" className="huss-btn" onClick={press} aria-label={`HUSS ${friend.name}`}
          whileTap={reduce ? undefined : { scale: 0.94 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
          <span className="huss-btn__ripple" ref={ripple} aria-hidden="true" />
          <span className="huss-btn__label">HUSS</span>
        </motion.button>
      </div>
      <p className="home__note" role="status">
        {sent === 0 ? `${friend.name} is ${friend.status === "Online" ? "online" : "offline"}. Press to HUSS ${friend.name}.` : `${friend.name}’s phone goes HUSS HUSS HUSS.`}
      </p>
    </div>
  );
}
