import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { prefersReducedMotion } from "../motion/hooks";

/** "1,234 downloads", counting up from 0 the first time a real number arrives. Renders nothing for 0 or unknown. */
export default function Downloads({ count, bare = false }: { count: number | null; bare?: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(false);

  useEffect(() => {
    if (!count || !el.current || shown.current) return;
    shown.current = true;
    const node = el.current;
    if (prefersReducedMotion()) { node.textContent = count.toLocaleString("en"); return; }
    const state = { n: 0 };
    const a = animate(state, {
      n: count, duration: 1100, ease: "outExpo",
      onUpdate: () => { node.textContent = Math.round(state.n).toLocaleString("en"); },
    });
    return () => { a.cancel(); };
  }, [count]);

  if (!count) return null;
  if (bare) return <span className="num" ref={el}>{count.toLocaleString("en")}</span>;
  return (
    <span className="downloads">
      <span className="downloads__n num" ref={el}>{count.toLocaleString("en")}</span>{" "}
      {count === 1 ? "download" : "downloads"}
    </span>
  );
}
