import { useRef, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";

/** A row of tabs with a sliding pill. Arrow keys move between them; `panel` is the id of the tabpanel they control. */
export default function Tabs({ id, label, tabs, active, onChange, panel }: {
  id: string; label: string; tabs: { id: string; tab: string }[]; active: number; onChange: (i: number) => void; panel: string;
}) {
  const reduce = useReducedMotion();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + tabs.length) % tabs.length;
    onChange(next);
    buttons.current[next]?.focus();
  }
  return (
    <LayoutGroup id={id}>
      <div className="seg" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((x, i) => (
          <button key={x.id} ref={(el) => { buttons.current[i] = el; }} type="button" role="tab" id={`tab-${x.id}`}
            aria-selected={i === active} aria-controls={panel} tabIndex={i === active ? 0 : -1} onClick={() => onChange(i)}>
            {i === active && <motion.span className="seg__pill" layoutId="seg-pill" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="seg__label">{x.tab}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}
