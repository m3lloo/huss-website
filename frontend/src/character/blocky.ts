/* Port of lib/core/widgets/blocky_character.dart (BlockyCharacterPainter) to Canvas 2D.
 * Real 3D: blocks are rotated, perspective projected, lit from the top left and depth sorted.
 * An original HUSS character; no third-party avatar assets. */
import {
  type AvatarConfig, SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS,
} from "./avatar";

type V = { x: number; y: number; z: number };
type RGB = [number, number, number];

const v3 = (x: number, y: number, z: number): V => ({ x, y, z });
const add = (a: V, b: V): V => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: V, b: V): V => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const cross = (a: V, b: V): V => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

interface Part {
  c: V; s: V; color: RGB; pivot?: V; rz: number; bias: number; hatSensitive: boolean; head: boolean;
}

function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(c: RGB, k: number): RGB {
  if (k <= 1) return [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)];
  const t = Math.min(1, k - 1);
  return [Math.round(c[0] + (255 - c[0]) * t), Math.round(c[1] + (255 - c[1]) * t), Math.round(c[2] + (255 - c[2]) * t)];
}
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const INK: RGB = [0x1b, 0x1f, 0x24];
const WHITE: RGB = [255, 255, 255];
const OFFWHITE: RGB = [0xf2, 0xf1, 0xec];
const CAMERA = 16;

function part(c: V, s: V, color: RGB, o: Partial<Pick<Part, "pivot" | "rz" | "bias" | "hatSensitive" | "head">> = {}): Part {
  return { c, s, color, pivot: o.pivot, rz: o.rz ?? 0, bias: o.bias ?? 0, hatSensitive: o.hatSensitive ?? false, head: o.head ?? false };
}

function build(cfg: AvatarConfig, arms: number): Part[] {
  const skin = rgb(SKIN_TONES[cfg.skin]);
  const hair = rgb(HAIR_COLORS[cfg.hairColor]);
  const top = rgb(SHIRT_COLORS[cfg.shirt]);
  const bottomC = rgb(PANTS_COLORS[cfg.pants]);
  const fem = cfg.body === 1;
  const masc = cfg.body === 0;
  const torsoW = fem ? 1.75 : masc ? 2.1 : 1.9;
  const torsoD = fem ? 0.95 : 1.05;
  const armW = fem ? 0.8 : masc ? 0.98 : 0.88;
  const legW = fem ? 0.86 : masc ? 0.98 : 0.92;
  const legX = legW / 2 + 0.02;
  const armX = torsoW / 2 + armW / 2 + 0.02;
  const shoulderY = 3.95;
  const headY = 4.62;
  const parts: Part[] = [];
  const dress = cfg.top === 5;

  // legs and bottoms
  const legsBare = dress || cfg.bottom === 1 || cfg.bottom === 2;
  for (const side of [-1, 1]) {
    const x = side * legX;
    if (legsBare) parts.push(part(v3(x, 1.0, 0), v3(legW, 2.0, torsoD * 0.95), skin));
    if (!dress) {
      switch (cfg.bottom) {
        case 0:
          parts.push(part(v3(x, 1.15, 0), v3(legW + 0.04, 1.75, torsoD), bottomC)); break;
        case 1:
          parts.push(part(v3(x, 1.5, 0), v3(legW + 0.06, 1.0, torsoD + 0.04), bottomC)); break;
        case 3:
          parts.push(part(v3(x, 1.15, 0), v3(legW + 0.04, 1.75, torsoD), bottomC));
          parts.push(part(v3(x, 0.44, 0), v3(legW + 0.1, 0.14, torsoD + 0.06), shade(bottomC, 0.7), { bias: 0.01 }));
          break;
        default:
          parts.push(part(v3(x, 1.9, 0), v3(legW + 0.02, 0.25, torsoD + 0.02), bottomC));
      }
    }
    // shoes
    switch (cfg.shoes) {
      case 1:
        parts.push(part(v3(x, 0.42, 0.1), v3(legW + 0.1, 0.84, torsoD + 0.3), rgb("#4A3426")));
        parts.push(part(v3(x, 0.04, 0.1), v3(legW + 0.12, 0.12, torsoD + 0.34), rgb("#241812"), { bias: 0.01 }));
        break;
      case 2:
        parts.push(part(v3(x, 0.1, 0.12), v3(legW + 0.02, 0.2, torsoD + 0.3), skin));
        parts.push(part(v3(x, 0.05, 0.12), v3(legW + 0.04, 0.1, torsoD + 0.34), INK, { bias: 0.01 }));
        parts.push(part(v3(x, 0.24, 0.2), v3(legW + 0.04, 0.1, 0.38), INK, { bias: 0.02 }));
        break;
      case 3:
        parts.push(part(v3(x, 0.34, 0.08), v3(legW + 0.1, 0.68, torsoD + 0.26), top));
        parts.push(part(v3(x, 0.15, 0.3), v3(legW + 0.12, 0.3, 0.5), WHITE, { bias: 0.01 }));
        parts.push(part(v3(x, 0.04, 0.1), v3(legW + 0.14, 0.1, torsoD + 0.36), rgb("#E9E7E0"), { bias: 0.02 }));
        break;
      default:
        parts.push(part(v3(x, 0.2, 0.1), v3(legW + 0.08, 0.4, torsoD + 0.3), rgb("#F4F3EE")));
        parts.push(part(v3(x, 0.05, 0.1), v3(legW + 0.1, 0.1, torsoD + 0.34), top, { bias: 0.01 }));
    }
  }
  if (dress || cfg.bottom === 2) {
    const flare = dress ? top : bottomC;
    parts.push(part(v3(0, dress ? 1.55 : 1.7, 0), v3(torsoW + (dress ? 0.55 : 0.4), dress ? 1.0 : 0.8, torsoD + (dress ? 0.45 : 0.35)), flare, { bias: 0.02 }));
  }

  // torso
  const torso = (y0: number, y1: number, w: number, c: RGB, bias = 0) =>
    parts.push(part(v3(0, (y0 + y1) / 2, 0), v3(w, y1 - y0, torsoD), c, { bias }));
  if (cfg.top === 3) {
    for (let i = 0; i < 5; i++) {
      const y0 = 2.0 + i * 0.4;
      torso(y0, y0 + 0.4, torsoW, i % 2 === 0 ? top : OFFWHITE);
    }
  } else if (fem) {
    torso(2.0, 3.0, torsoW - 0.22, top);
    torso(3.0, 4.0, torsoW, top);
  } else {
    torso(2.0, 4.0, torsoW, top);
  }
  switch (cfg.top) {
    case 1:
      parts.push(part(v3(0, 4.08, -torsoD / 2 - 0.12), v3(torsoW * 0.62, 0.55, 0.45), shade(top, 0.82)));
      parts.push(part(v3(0, 2.55, torsoD / 2 + 0.01), v3(torsoW * 0.62, 0.5, 0.06), shade(top, 0.82), { bias: 0.03 }));
      parts.push(part(v3(-0.2, 3.65, torsoD / 2 + 0.02), v3(0.07, 0.6, 0.05), WHITE, { bias: 0.04 }));
      parts.push(part(v3(0.2, 3.65, torsoD / 2 + 0.02), v3(0.07, 0.6, 0.05), WHITE, { bias: 0.04 }));
      break;
    case 2:
      parts.push(part(v3(0, 3.96, 0), v3(torsoW + 0.04, 0.2, torsoD + 0.06), shade(top, 0.78), { bias: 0.03 }));
      parts.push(part(v3(0, 3.0, torsoD / 2 + 0.01), v3(0.08, 2.0, 0.05), shade(top, 0.6), { bias: 0.04 }));
      parts.push(part(v3(0, 3.0, 0), v3(torsoW * 0.3, 2.0, torsoD + 0.04), OFFWHITE, { bias: 0.02 }));
      break;
    case 5:
      parts.push(part(v3(0, 2.12, 0), v3(torsoW + 0.03, 0.14, torsoD + 0.04), shade(top, 0.7), { bias: 0.04 }));
      break;
  }

  // arms
  const sleeve = cfg.top === 0 || cfg.top === 3 ? 0.85 : cfg.top === 1 || cfg.top === 2 ? 1.65 : 0;
  const armLen = 1.95;
  const a = 0.07 + arms * 2.6;
  for (const side of [-1, 1]) {
    const pivot = v3(side * armX, shoulderY, 0);
    const rz = side * a;
    if (sleeve > 0) {
      parts.push(part(v3(side * armX, shoulderY - sleeve / 2, 0), v3(armW + 0.06, sleeve, armW + 0.06), top, { pivot, rz, bias: 0.01 }));
    }
    const skinLen = armLen - sleeve;
    parts.push(part(v3(side * armX, shoulderY - sleeve - skinLen / 2, 0), v3(armW, skinLen, armW), skin, { pivot, rz }));
  }

  // head
  parts.push(part(v3(0, headY, 0), v3(1.14, 1.12, 1.12), skin, { head: true }));
  parts.push(...hairParts(cfg, headY, hair));
  parts.push(...accessoryParts(cfg, headY, top));
  return parts;
}

function hairParts(cfg: AvatarConfig, hy: number, h: RGB): Part[] {
  const dark = shade(h, 0.85);
  const p = (x: number, y: number, z: number, w: number, hh: number, d: number, o: { c?: RGB; bias?: number; hat?: boolean } = {}) =>
    part(v3(x, hy + y, z), v3(w, hh, d), o.c ?? h, { bias: o.bias ?? 0.05, hatSensitive: o.hat ?? false });
  const cap = [
    p(0, 0.5, 0, 1.24, 0.3, 1.24, { hat: true }),
    p(0, 0.18, -0.55, 1.24, 0.75, 0.2),
    p(-0.6, 0.2, -0.02, 0.1, 0.5, 1.0, { c: dark }),
    p(0.6, 0.2, -0.02, 0.1, 0.5, 1.0, { c: dark }),
    p(0, 0.44, 0.57, 1.18, 0.2, 0.12, { hat: true }),
  ];
  switch (cfg.hair) {
    case 0: return cap;
    case 1: return [...cap, p(0, 0.78, 0, 1.2, 0.35, 1.2, { hat: true })];
    case 2: return [...cap, p(0, -0.65, -0.58, 1.3, 1.9, 0.26), p(-0.66, -0.35, 0.0, 0.2, 1.4, 1.0), p(0.66, -0.35, 0.0, 0.2, 1.4, 1.0)];
    case 3: return [];
    case 4: return [...cap, p(0, -0.2, -0.58, 1.32, 1.0, 0.3), p(-0.66, -0.12, 0.0, 0.22, 0.9, 1.1), p(0.66, -0.12, 0.0, 0.22, 0.9, 1.1)];
    case 5: return [...cap, p(0, 0.35, -0.74, 0.3, 0.3, 0.3, { c: dark }), p(0, -0.35, -0.82, 0.34, 1.3, 0.34)];
    case 6: return [...cap, p(0, 0.95, -0.1, 0.55, 0.5, 0.55, { hat: true })];
    case 7: return [p(0, 0.45, -0.1, 1.65, 1.15, 1.6, { bias: 0.04, hat: true }), p(0, 0.05, -0.6, 1.5, 0.9, 0.5)];
    case 8: return [p(0, 0.72, -0.05, 0.28, 0.55, 1.15, { hat: true }), p(0, 0.2, -0.58, 0.28, 0.7, 0.2)];
    default: return [...cap, p(-0.12, 0.35, 0.58, 1.0, 0.42, 0.12, { hat: true }), p(-0.5, 0.05, 0.58, 0.18, 0.5, 0.1)];
  }
}

function accessoryParts(cfg: AvatarConfig, hy: number, top: RGB): Part[] {
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, bias = 0.08) =>
    part(v3(x, hy + y, z), v3(w, h, d), c, { bias });
  switch (cfg.accessory) {
    case 1: return [p(0, 0.55, 0, 1.28, 0.32, 1.28, top), p(0, 0.38, 0.8, 1.0, 0.09, 0.6, shade(top, 0.7)), p(0, 0.2, -0.57, 1.28, 0.34, 0.16, top)];
    case 2: return [p(0, 0.1, 0.58, 1.16, 0.26, 0.08, INK), p(0, 0.1, 0.6, 0.18, 0.06, 0.06, INK, 0.09)];
    case 3: return [
      p(0, 0.66, 0, 1.4, 0.13, 0.22, INK), p(-0.66, 0.38, 0, 0.13, 0.5, 0.22, INK), p(0.66, 0.38, 0, 0.13, 0.5, 0.22, INK),
      p(-0.7, 0, 0, 0.28, 0.6, 0.62, INK), p(0.7, 0, 0, 0.28, 0.6, 0.62, INK),
      p(-0.72, 0, 0, 0.3, 0.38, 0.4, top, 0.1), p(0.72, 0, 0, 0.3, 0.38, 0.4, top, 0.1),
    ];
    case 4: { const gold = rgb("#FFC53D"); return [p(0, 0.66, 0, 1.02, 0.26, 1.02, gold), p(-0.37, 0.92, 0, 0.22, 0.3, 0.22, gold), p(0, 0.98, 0, 0.22, 0.42, 0.22, gold), p(0.37, 0.92, 0, 0.22, 0.3, 0.22, gold)]; }
    case 5: { const lens = rgb("#BFE3FF"); return [
      p(-0.27, 0.1, 0.59, 0.42, 0.36, 0.05, INK), p(0.27, 0.1, 0.59, 0.42, 0.36, 0.05, INK),
      p(-0.27, 0.1, 0.62, 0.3, 0.24, 0.05, lens, 0.1), p(0.27, 0.1, 0.62, 0.3, 0.24, 0.05, lens, 0.1),
      p(0, 0.14, 0.6, 0.14, 0.06, 0.05, INK, 0.09),
    ]; }
    case 6: return [p(0, 0.5, 0, 1.3, 0.46, 1.3, top), p(0, 0.32, 0, 1.34, 0.16, 1.34, shade(top, 0.75)), p(0, 0.86, 0, 0.3, 0.26, 0.3, shade(top, 1.2))];
    case 7: return [p(-0.2, 0.7, 0.1, 0.34, 0.3, 0.14, top), p(0.2, 0.7, 0.1, 0.34, 0.3, 0.14, top), p(0, 0.7, 0.1, 0.14, 0.16, 0.16, shade(top, 0.7), 0.1)];
    default: return [];
  }
}

const FACES: [V, number[]][] = [
  [v3(0, 0, 1), [6, 7, 5, 4]], [v3(0, 0, -1), [3, 2, 0, 1]], [v3(1, 0, 0), [1, 3, 7, 5]],
  [v3(-1, 0, 0), [0, 2, 6, 4]], [v3(0, 1, 0), [2, 3, 7, 6]], [v3(0, -1, 0), [0, 1, 5, 4]],
];

export interface DrawOptions {
  jump?: number; mouth?: number; arms?: number; rings?: number[]; tilt?: number;
  yaw?: number; pitch?: number; crop?: boolean; wide?: boolean; shadow?: boolean;
  /** Colour of the sound rings (the page's accent). */
  ring?: string;
  /** Size of the box the figure is scaled to, when the canvas is larger (headroom for the hop). */
  fit?: [number, number];
  /** Moves the figure's centre down, in px. */
  shiftY?: number;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Draws one character into a w x h box (CSS pixels) of an already scaled context. */
export function drawCharacter(ctx: CanvasRenderingContext2D, w: number, h: number, cfg: AvatarConfig, o: DrawOptions = {}): void {
  const { jump = 0, mouth = 0, arms = 0, rings = [], tilt = 0, yaw = -0.42, pitch = 0.1, crop = false, wide = false, shadow = true } = o;
  const parts = build(cfg, arms);
  const hat = cfg.accessory === 1 || cfg.accessory === 6 || cfg.accessory === 4 || cfg.accessory === 7;
  const hy = jump * 0.55;

  let scale: number, focusY: number;
  const [fw, fh] = o.fit ?? [w, h];
  if (crop) { scale = Math.min(fw, fh) / (wide ? 3.9 : 2.25); focusY = wide ? 3.7 : 4.55; }
  else { scale = Math.min(fh / 6.9, fw / 4.5); focusY = 2.85; }
  const cx = w / 2, cy = h / 2 + (o.shiftY ?? 0);
  const sy = Math.sin(yaw), cyw = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), st = Math.sin(tilt), ct = Math.cos(tilt);

  const world = (p: V): V => {
    let q = v3(p.x, p.y + hy, p.z);
    q = v3(q.x * ct - q.y * st, q.x * st + q.y * ct, q.z);
    q = v3(q.x * cyw + q.z * sy, q.y, -q.x * sy + q.z * cyw);
    const y0 = q.y - focusY;
    return v3(q.x, y0 * cp - q.z * sp, y0 * sp + q.z * cp);
  };
  const project = (p: V): [number, number] => {
    const f = CAMERA / (CAMERA - p.z);
    return [cx + p.x * f * scale, cy - p.y * f * scale];
  };
  const pivoted = (pt: Part): V => {
    if (!pt.pivot || pt.rz === 0) return pt.c;
    const o2 = sub(pt.c, pt.pivot), cz = Math.cos(pt.rz), s = Math.sin(pt.rz);
    return add(v3(o2.x * cz - o2.y * s, o2.x * s + o2.y * cz, o2.z), pt.pivot);
  };

  ctx.clearRect(0, 0, w, h);

  if (shadow && !crop) {
    const [gx, gy] = project(world(v3(0, -hy, 0)));
    const k = 1 - 0.3 * jump;
    ctx.save();
    ctx.translate(gx, gy + scale * 0.02);
    ctx.scale(1, 0.55 / 3.0);
    const r = (scale * 3.0 * k) / 2;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(0,0,0,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const drawn: { part: Part; v: V[]; depth: number }[] = [];
  for (const pt of parts) {
    if (hat && pt.hatSensitive) continue;
    const hx = pt.s.x / 2, hyy = pt.s.y / 2, hz = pt.s.z / 2;
    const v: V[] = [];
    for (let i = 0; i < 8; i++) {
      let p = v3(pt.c.x + (i & 1 ? hx : -hx), pt.c.y + (i & 2 ? hyy : -hyy), pt.c.z + (i & 4 ? hz : -hz));
      if (pt.pivot && pt.rz !== 0) {
        const o2 = sub(p, pt.pivot), cz = Math.cos(pt.rz), s = Math.sin(pt.rz);
        p = add(v3(o2.x * cz - o2.y * s, o2.x * s + o2.y * cz, o2.z), pt.pivot);
      }
      v.push(world(p));
    }
    drawn.push({ part: pt, v, depth: world(pivoted(pt)).z + pt.bias });
  }
  drawn.sort((a, b) => a.depth - b.depth);

  const light = v3(-0.45, 0.75, 0.5);
  const ln = Math.hypot(light.x, light.y, light.z);
  const cam = v3(0, 0, CAMERA);

  for (const d of drawn) {
    const v = d.v;
    const center = v3((v[0].x + v[7].x) / 2, (v[0].y + v[7].y) / 2, (v[0].z + v[7].z) / 2);
    const faces: { idx: number[]; k: number; z: number }[] = [];
    for (const [, idx] of FACES) {
      const a = v[idx[0]], b = v[idx[1]], c = v[idx[2]];
      let n = cross(sub(b, a), sub(c, b));
      const fc = v3((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
      const out = sub(fc, center);
      if (n.x * out.x + n.y * out.y + n.z * out.z < 0) n = v3(-n.x, -n.y, -n.z);
      const nl = Math.hypot(n.x, n.y, n.z);
      if (nl === 0) continue;
      const toCam = sub(cam, fc);
      if (n.x * toCam.x + n.y * toCam.y + n.z * toCam.z <= 0) continue;
      const dot = (n.x * light.x + n.y * light.y + n.z * light.z) / (nl * ln);
      faces.push({ idx, k: 0.66 + 0.4 * Math.min(1, Math.max(-0.4, dot)), z: fc.z });
    }
    faces.sort((a, b) => a.z - b.z);
    for (const f of faces) {
      ctx.beginPath();
      f.idx.forEach((vi, i) => { const [px, py] = project(v[vi]); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.closePath();
      const col = css(shade(d.part.color, f.k));
      ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = scale * 0.07; ctx.lineJoin = "round"; ctx.stroke();
    }
    if (d.part.head) {
      const n = cross(sub(v[7], v[6]), sub(v[6], v[4]));
      if (n.z > 0) paintFace(ctx, cfg, mouth, project(v[6]), project(v[7]), project(v[4]), project(v[5]));
    }
  }

  if (rings.length && !crop) {
    const [mx, my] = project(world(v3(0, 4.4, 0.6)));
    const k = scale / 31;
    for (const p of rings) {
      if (p < 0 || p > 1) continue;
      const e = easeOutCubic(p);
      ctx.beginPath();
      ctx.arc(mx, my, (26 + 210 * e) * k, 0, Math.PI * 2);
      ctx.lineWidth = (3 + 5 * (1 - e)) * k;
      ctx.strokeStyle = o.ring ?? "#C7FF63";
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

type P = [number, number];

function paintFace(ctx: CanvasRenderingContext2D, cfg: AvatarConfig, talk: number, tl: P, tr: P, bl: P, br: P) {
  const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const at = (u: number, v: number): P => lerp(lerp(tl, tr, u), lerp(bl, br, u), v);
  const w = Math.hypot(tr[0] - tl[0], tr[1] - tl[1]);
  const fem = cfg.body === 1;
  const ink = css(INK);
  const ellipse = (u: number, v: number, ru: number, rv: number, fill: string) => {
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2;
      const [x, y] = at(u + Math.cos(t) * ru, v + Math.sin(t) * rv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  const curve = (u0: number, v0: number, u1: number, v1: number, bend: number, width: number) => {
    const c = at((u0 + u1) / 2, (v0 + v1) / 2 + bend);
    const a = at(u0, v0), b = at(u1, v1);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.stroke();
  };
  const stroke = w * 0.045;
  const squint = 1 - 0.55 * talk;
  const f = cfg.face;
  const big = f === 4 || f === 5;
  const eyeRu = big ? 0.062 : 0.05;
  const eyeRv = (big ? 0.115 : f === 2 ? 0.065 : 0.095) * squint;
  if (f === 3) {
    ellipse(0.3, 0.42, eyeRu, eyeRv, ink);
    curve(0.62, 0.43, 0.78, 0.43, -0.07, stroke);
  } else {
    ellipse(0.3, 0.42, eyeRu, eyeRv, ink);
    ellipse(0.7, 0.42, eyeRu, eyeRv, ink);
  }
  if (big) { ellipse(0.285, 0.39, 0.02, 0.035, "#fff"); ellipse(0.685, 0.39, 0.02, 0.035, "#fff"); }
  if (f === 2) { curve(0.2, 0.29, 0.4, 0.26, 0, stroke); curve(0.6, 0.26, 0.8, 0.29, 0, stroke); }
  if (fem && f !== 3) { curve(0.22, 0.34, 0.17, 0.28, 0, w * 0.03); curve(0.78, 0.34, 0.83, 0.28, 0, w * 0.03); }
  if (f === 5) { ellipse(0.17, 0.62, 0.075, 0.05, "rgba(255,123,143,0.45)"); ellipse(0.83, 0.62, 0.075, 0.05, "rgba(255,123,143,0.45)"); }
  if (talk > 0.05) {
    const rv = 0.05 + 0.12 * talk;
    ellipse(0.5, 0.74, 0.14 + 0.05 * talk, rv, ink);
    if (talk > 0.4) ellipse(0.5, 0.74 + rv * 0.5, 0.09, rv * 0.45, "#E5645F");
    return;
  }
  switch (f) {
    case 1: {
      const a = at(0.3, 0.66), b = at(0.7, 0.66), c = at(0.5, 0.98);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.quadraticCurveTo(c[0], c[1], a[0], a[1]); ctx.closePath();
      ctx.fillStyle = ink; ctx.fill();
      const t = [at(0.34, 0.67), at(0.66, 0.67), at(0.63, 0.72), at(0.37, 0.72)];
      ctx.beginPath(); t.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.fillStyle = "#fff"; ctx.fill();
      break;
    }
    case 2: curve(0.4, 0.74, 0.64, 0.7, 0.03, stroke); break;
    case 4: ellipse(0.5, 0.76, 0.06, 0.08, ink); break;
    case 5: curve(0.42, 0.72, 0.58, 0.72, 0.06, stroke); break;
    default: curve(0.34, 0.7, 0.66, 0.7, 0.14, stroke);
  }
}

/** Aspect used by the app's IdleBlockyCharacter: width = 0.72 x height. */
export const CHARACTER_ASPECT = 0.72;
