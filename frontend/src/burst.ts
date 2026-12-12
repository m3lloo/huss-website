import type { Live } from "./character/Character";

const running = new WeakMap<Live, number>();

/** The app's press reaction: a hop, arms thrown up, a shout, and two sound rings. */
export function runBurst(live: Live, ms = 1150): void {
  const prev = running.get(live);
  if (prev) cancelAnimationFrame(prev);
  const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / ms);
    const env = Math.sin(Math.PI * Math.min(1, p * 1.25));
    live.jump = quiet ? 0 : env * 0.9;
    live.arms = quiet ? 0 : env;
    live.mouth = p < 0.75 ? 1 : (1 - p) / 0.25;
    live.rings = [p, (p - 0.2) / 0.8].filter((r) => r >= 0 && r <= 1);
    if (p < 1) running.set(live, requestAnimationFrame(step));
    else { running.delete(live); Object.assign(live, { jump: 0, arms: 0, mouth: 0, rings: [] }); }
  };
  running.set(live, requestAnimationFrame(step));
}
