import { useEffect, useRef, type RefObject } from "react";
import type { AvatarConfig } from "./avatar";
import { drawCharacter, CHARACTER_ASPECT, type DrawOptions } from "./blocky";

/** Values a parent can change every frame without re-rendering React. */
export interface Live { jump: number; mouth: number; arms: number; rings: number[]; tilt: number }
export const newLive = (): Live => ({ jump: 0, mouth: 0, arms: 0, rings: [], tilt: 0 });

interface Props {
  config: AvatarConfig;
  /** CSS height in px; width follows the app's 0.72 ratio unless `square`. */
  height: number;
  /** Idle bounce and sway, like the app's IdleBlockyCharacter. */
  animate?: boolean;
  /** Drag sideways to turn the character all the way round. */
  interactive?: boolean;
  live?: RefObject<Live>;
  crop?: boolean;
  wide?: boolean;
  square?: boolean;
  shadow?: boolean;
  yaw?: number;
  pitch?: number;
  label?: string;
}

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function accent(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#C7FF63";
}

export default function Character({ config, height, animate = false, interactive = false, live, crop, wide, square, shadow = true, yaw, pitch, label = "HUSS character" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef(0);
  const cfg = useRef(config);
  cfg.current = config;
  const width = square ? height : Math.round(height * CHARACTER_ASPECT);
  // Headroom and room at the sides for the hop, raised arms and sound rings (live characters only).
  const room = Math.max(0, Math.floor((Math.min(window.innerWidth, 1440) - 96 - width) / 2));
  const padX = live ? Math.min(Math.round(height * 0.7), room) : 0;
  const padTop = live ? Math.round(height * 0.4) : 0;
  const padBottom = live ? Math.round(height * 0.3) : 0;
  const W = width + padX * 2, H = height + padTop + padBottom;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const still = reduced();
    let visible = true, raf = 0, last = -1;
    const t0 = performance.now();

    const paint = (now: number) => {
      const l = live?.current;
      const idle = animate && !still;
      const t = ((now - t0) / 2400) * Math.PI * 2;
      const wave = (Math.sin(t) + 1) / 2;
      const o: DrawOptions = {
        crop, wide, shadow, pitch, ring: accent(), fit: [width, height], shiftY: (padTop - padBottom) / 2,
        jump: (idle ? wave * 0.12 : 0) + (l?.jump ?? 0),
        tilt: (idle ? Math.sin(t) * 0.015 : 0) + (l?.tilt ?? 0),
        yaw: (yaw ?? (idle ? -0.3 + Math.sin(t) * 0.22 : -0.42)) + drag.current,
        mouth: l?.mouth ?? 0, arms: l?.arms ?? 0, rings: l?.rings ?? [],
      };
      drawCharacter(ctx, W, H, cfg.current, o);
    };

    const busy = () => !!live?.current && (live.current.rings.length > 0 || live.current.arms > 0 || live.current.mouth > 0 || live.current.jump > 0);
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      if ((animate && !still) || busy() || last < 0) paint(now);
      last = now;
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
    paint(performance.now());
    if ((animate && !still) || live) start();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(canvas);
    (canvas as HTMLCanvasElement & { _redraw?: () => void })._redraw = () => { paint(performance.now()); start(); };
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [W, H, width, height, padTop, padBottom, animate, live, crop, wide, shadow, yaw, pitch]);

  // Redraw once when the character's parts change (the loop may be idle).
  useEffect(() => { (ref.current as (HTMLCanvasElement & { _redraw?: () => void }) | null)?._redraw?.(); }, [config]);

  const onDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    const el = e.currentTarget as HTMLCanvasElement;
    el.setPointerCapture(e.pointerId);
    let x = e.clientX;
    const move = (m: PointerEvent) => { drag.current += (m.clientX - x) * 0.018; x = m.clientX; (el as HTMLCanvasElement & { _redraw?: () => void })._redraw?.(); };
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);
  };

  return (
    <canvas
      ref={ref} role="img" aria-label={label} onPointerDown={onDown}
      style={{ width: W, height: H, margin: `${-padTop}px ${-padX}px ${-padBottom}px`, position: live ? "relative" : undefined, touchAction: interactive ? "pan-y" : undefined, cursor: interactive ? "grab" : undefined }}
    />
  );
}
