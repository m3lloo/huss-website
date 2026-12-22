import { useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Icon, { type IconName } from "./Icon";

const REACTIONS: { label: string; icon: IconName; color: string }[] = [
  { label: "HUSS back", icon: "replay", color: "#9BE15D" }, { label: "Haha", icon: "laugh", color: "#FFD23F" },
  { label: "Seen", icon: "eye", color: "#6EC6FF" }, { label: "Fire", icon: "fire", color: "#FF9248" }, { label: "Bruh", icon: "bruh", color: "#C9A7FF" },
];
const HOLD_MS = 350;

/** The app's React button: tap it and choose, or hold it, slide to a reaction and let go. */
export default function ReactMenu({ name, onPick }: { name: string; onPick: (label: string) => void }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const timer = useRef(0);
  const held = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  const pick = (i: number) => { setPicked(i); setOpen(false); setOver(null); onPick(REACTIONS[i].label); };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    held.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    timer.current = window.setTimeout(() => { held.current = true; setOpen(true); }, HOLD_MS);
  };
  const slide = (e: PointerEvent) => {
    if (!held.current) return;
    const at = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-reaction]");
    setOver(at && root.current?.contains(at) ? Number(at.dataset.reaction) : null);
  };
  const up = () => { clearTimeout(timer.current); if (held.current && over !== null) pick(over); };

  return (
    <div className="react" ref={root}>
      <button type="button" className="react__btn" aria-expanded={open} aria-label={`React to ${name}`}
        onPointerDown={down} onPointerMove={slide} onPointerUp={up} onPointerCancel={() => { clearTimeout(timer.current); setOver(null); }}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => { if (held.current) held.current = false; else setOpen((o) => !o); }}>
        <Icon name={picked === null ? "laugh" : REACTIONS[picked].icon} size={20} />{picked === null ? "React" : REACTIONS[picked].label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="react__bar" role="group" aria-label="Reactions" style={{ originX: 0, originY: 1 }}
            initial={reduce ? false : { opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
            {REACTIONS.map((r, i) => (
              <motion.button key={r.label} type="button" data-reaction={i} aria-label={r.label} className={`react__opt${over === i ? " react__opt--over" : ""}`}
                initial={reduce ? false : { y: 18, scale: 0 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 480, damping: 20, delay: i * 0.03 }}
                onClick={() => pick(i)}>
                <span className="react__face" style={{ background: r.color }}><Icon name={r.icon} size={25} /></span>
                <span className="react__name" aria-hidden="true">{r.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
