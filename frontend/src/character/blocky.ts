/* Port of lib/core/widgets/blocky_character.dart (BlockyCharacterPainter) to Canvas 2D.
 * Real 3D: blocks are rotated, perspective projected, lit from the top left and depth sorted exactly.
 * Blocks touch but never overlap, so nothing flickers while turning. An original HUSS character;
 * no third-party avatar assets. */
import {
  type AvatarConfig, ACCESSORIES, wears, SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS,
} from "./avatar";

type V = { x: number; y: number; z: number };
type RGB = [number, number, number];

const v3 = (x: number, y: number, z: number): V => ({ x, y, z });
const add = (a: V, b: V): V => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: V, b: V): V => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const cross = (a: V, b: V): V => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

interface Part {
  c: V; s: V; color: RGB; alpha: number; pivot?: V; rz: number; bias: number; hatSensitive: boolean; head: boolean;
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

const INK: RGB = rgb("#1B1F24");
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = rgb("#F2F1EC");
const NAVY: RGB = rgb("#263040");
const CAMERA = 16;

interface BoxOpts { bias?: number; hat?: boolean; head?: boolean; pivot?: V; rz?: number; alpha?: number }

/** A block from its extents. */
function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGB, o: BoxOpts = {}): Part {
  return {
    c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), s: v3(x1 - x0, y1 - y0, z1 - z0), color, alpha: o.alpha ?? 1,
    pivot: o.pivot, rz: o.rz ?? 0, bias: o.bias ?? 0, hatSensitive: o.hat ?? false, head: o.head ?? false,
  };
}
const px0 = (q: Part) => q.c.x - q.s.x / 2, px1 = (q: Part) => q.c.x + q.s.x / 2;
const py0 = (q: Part) => q.c.y - q.s.y / 2, py1 = (q: Part) => q.c.y + q.s.y / 2;
const pz0 = (q: Part) => q.c.z - q.s.z / 2, pz1 = (q: Part) => q.c.z + q.s.z / 2;

/** Draws one shoe and returns the height where the leg starts above it. */
function shoes(p: Part[], style: number, cx: number, legW: number, td: number, top: RGB, skin: RGB): number {
  const sw = legW / 2 + 0.02;
  const zb = -td / 2 - 0.05, zf = td / 2 + 0.25;
  const b = (hw: number, y0: number, y1: number, z0: number, z1: number, c: RGB) => p.push(box(cx - hw, cx + hw, y0, y1, z0, z1, c));
  switch (style) {
    case 1: b(sw, 0, 0.12, zb - 0.02, zf + 0.02, rgb("#241812")); b(sw, 0.12, 0.84, zb, zf, rgb("#4A3426")); return 0.84;
    case 2: b(sw, 0, 0.1, zb - 0.02, zf + 0.02, INK); b(sw, 0.1, 0.2, zb, zf, skin); b(sw, 0.2, 0.3, td / 2 + 0.01, zf, INK); return 0.2;
    case 3: b(sw, 0, 0.1, zb - 0.02, zf + 0.02, rgb("#E9E7E0")); b(sw, 0.1, 0.68, zb, zf, top); b(sw, 0.1, 0.3, zf, zf + 0.06, WHITE); return 0.68;
    case 4: {
      const red = rgb("#C2185B"), deep = rgb("#7A0F3B");
      b(sw * 0.7, 0, 0.2, zb, zb + 0.25, deep); b(sw, 0, 0.08, td / 2 - 0.3, zf, deep);
      b(sw, 0.08, 0.2, td / 2 - 0.2, zf, red); b(sw, 0.2, 0.38, zb, zf, red); return 0.38;
    }
    case 5: b(sw, 0, 0.16, zb - 0.02, zf + 0.02, rgb("#8B5A2B")); b(sw, 0.16, 0.42, zb, zf, rgb("#C98B5E")); return 0.42;
    case 6:
      for (const z of [zb + 0.05, zb + 0.4, zf - 0.55, zf - 0.2]) b(sw * 0.8, 0, 0.12, z, z + 0.15, INK);
      b(sw, 0.12, 0.2, zb, zf, rgb("#5A5F66")); b(sw, 0.2, 0.7, zb, zf, WHITE); b(sw, 0.7, 0.78, zb, zf, top); return 0.78;
    case 7: {
      const black = rgb("#14161A");
      b(sw, 0, 0.12, zb - 0.02, zf + 0.04, black); b(sw, 0.12, 0.34, zb, zf - 0.25, black); b(sw, 0.12, 0.22, zf - 0.25, zf + 0.04, rgb("#2A2D33")); return 0.34;
    }
    case 8:
      b(sw, 0, 0.12, zb - 0.02, zf + 0.02, rgb("#241812")); b(sw, 0.12, 1.2, zb, zf, rgb("#4A3426"));
      p.push(box(cx - sw - 0.03, cx + sw + 0.03, 1.2, 1.36, zb - 0.03, zf + 0.03, rgb("#2E2018"))); return 1.36;
    case 9: {
      const ivory = rgb("#F6F0E4"), gild = rgb("#D9B66A");
      b(sw * 0.6, 0, 0.22, zb, zb + 0.22, gild); b(sw, 0, 0.08, td / 2 - 0.3, zf, ivory); b(sw, 0.08, 0.2, td / 2 - 0.2, zf, ivory);
      b(sw, 0.2, 0.4, zb, zf, ivory); b(sw * 0.45, 0.28, 0.42, zf - 0.02, zf + 0.04, gild); return 0.4;
    }
    default: b(sw, 0, 0.1, zb - 0.02, zf + 0.02, top); b(sw, 0.1, 0.4, zb, zf, rgb("#F4F3EE")); return 0.4;
  }
}

/** A bow tie at the collar. */
function bowTie(B: (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB) => void, tf: number, hex: string) {
  const c = rgb(hex), dk = shade(c, 0.7);
  B(-0.3, -0.06, 3.68, 3.96, tf, tf + 0.07, c); B(0.06, 0.3, 3.68, 3.96, tf, tf + 0.07, c); B(-0.07, 0.07, 3.72, 3.92, tf, tf + 0.1, dk);
}

function build(cfg: AvatarConfig, arms: number): Part[] {
  const skin = rgb(SKIN_TONES[cfg.skin]);
  const hair = rgb(HAIR_COLORS[cfg.hairColor]);
  const top = rgb(SHIRT_COLORS[cfg.shirt]);
  const bottomC = rgb(PANTS_COLORS[cfg.pants]);
  const fem = cfg.body === 1;
  const masc = cfg.body === 0;
  const tw = fem ? 1.75 : masc ? 2.1 : 1.9;
  const td = fem ? 0.95 : 1.05;
  const armW = fem ? 0.8 : masc ? 0.98 : 0.88;
  const legW = fem ? 0.86 : masc ? 0.98 : 0.92;
  const legX = legW / 2 + 0.02;
  const armX = tw / 2 + armW / 2 + 0.02;
  const shoulderY = 3.95, headY = 4.62;
  const tf = td / 2, tb = -td / 2;
  const parts: Part[] = [];
  const gown = cfg.top === 16;
  const dress = cfg.top === 5 || gown;
  const scarf = wears(cfg, 19) || wears(cfg, 23) || wears(cfg, 24);
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB) => parts.push(box(x0, x1, y0, y1, z0, z1, c));

  // ---- legs, shoes and bottoms ----
  for (const side of [-1, 1]) {
    const cx = side * legX;
    const leg = (hw: number, y0: number, y1: number, d: number, c: RGB) => B(cx - hw, cx + hw, y0, y1, -d / 2, d / 2, c);
    const st = shoes(parts, cfg.shoes, cx, legW, td, top, skin);
    let skinTop = st;
    if (gown) skinTop = st; // legs stay hidden under the skirt
    else if (dress) skinTop = 1.0;
    else switch (cfg.bottom) {
      case 1: skinTop = 1.0; leg(legX, 1.0, 2.0, td + 0.04, bottomC); break;
      case 2: skinTop = 1.3; break;
      case 3: leg(legX, st, st + 0.14, td + 0.06, shade(bottomC, 0.7)); leg(legX, st + 0.14, 2.0, td, bottomC); break;
      case 4:
        leg(legX, st, st + 0.12, td + 0.04, shade(bottomC, 0.75)); leg(legX, st + 0.12, 2.0, td, bottomC);
        B(cx - legW * 0.35, cx + legW * 0.35, 1.1, 1.5, tf, tf + 0.07, shade(bottomC, 0.82));
        B(cx - legW * 0.35, cx + legW * 0.35, 1.5, 1.62, tf, tf + 0.09, shade(bottomC, 0.65));
        break;
      case 5: leg(legW / 2 + 0.01, st, 2.0, td * 0.97, shade(bottomC, 0.92)); break;
      case 6: skinTop = 1.3; break;
      case 7: skinTop = 0.9; leg(legX, 0.9, 1.0, td + 0.04, shade(bottomC, 0.8)); leg(legX, 1.0, 2.0, td + 0.04, bottomC); break;
      case 8:
        leg(legX, st, 2.0, td, bottomC);
        B(cx - 0.04, cx + 0.04, st, 2.0, td / 2, td / 2 + 0.02, shade(bottomC, 0.72));
        break;
      case 9: skinTop = 1.3; break;
      case 10:
        leg(legX, st, 2.0, td, bottomC);
        B(cx - 0.04, cx + 0.04, st, 2.0, td / 2, td / 2 + 0.02, shade(bottomC, 1.9));
        B(cx + side * legX, cx + side * (legX + 0.025), st, 2.0, -td * 0.2, td * 0.2, rgb("#3A3F46"));
        break;
      default: leg(legX, st, 2.0, td, bottomC);
    }
    if (skinTop > st) leg(legW / 2, st, skinTop, td * 0.95, skin);
  }
  if (gown) {
    // A full ball-gown skirt in three tiers, lace hem and a short train.
    const lace = shade(top, 0.9);
    for (const [y0, y1, extra] of [[1.3, 2.0, 0.55], [0.8, 1.3, 1.0], [0.28, 0.8, 1.45]]) {
      const w = (tw + extra) / 2, d = (td + extra * 0.8) / 2;
      B(-w, w, y0, y1, -d, d, top);
      B(-w - 0.02, w + 0.02, y0, y0 + 0.07, -d - 0.02, d + 0.02, lace);
    }
    const dw = (tw + 1.45) / 2, dd = (td + 1.16) / 2;
    B(-dw * 0.7, dw * 0.7, 0.28, 0.8, -dd - 0.7, -dd, top);
    B(-dw * 0.7, dw * 0.7, 0.28, 0.35, -dd - 0.7, -dd, lace);
  } else if (dress) {
    const w = (tw + 0.55) / 2, d = (td + 0.45) / 2; B(-w, w, 1.0, 2.0, -d, d, top);
  } else if (cfg.bottom === 2) {
    const w = (tw + 0.4) / 2, d = (td + 0.35) / 2; B(-w, w, 1.3, 2.0, -d, d, bottomC);
  } else if (cfg.bottom === 6) {
    let w = (tw + 0.3) / 2, d = (td + 0.25) / 2;
    B(-w, w, 1.65, 2.0, -d, d, bottomC);
    w = (tw + 0.6) / 2; d = (td + 0.5) / 2;
    B(-w, w, 1.3, 1.65, -d, d, shade(bottomC, 0.88));
  } else if (cfg.bottom === 9) {
    const w = (tw + 0.5) / 2, d = (td + 0.4) / 2, light = shade(bottomC, 1.35);
    B(-w, w, 1.3, 2.02, -d, d, bottomC);
    for (let i = 0; i < 6; i++) {
      const x = -w + (i + 0.5) * (2 * w / 6);
      B(x - 0.03, x + 0.03, 1.3, 2.02, d, d + 0.025, light);
      B(x - 0.03, x + 0.03, 1.3, 2.02, -d - 0.025, -d, light);
    }
    B(-w, w, 1.55, 1.62, d, d + 0.025, light);
    B(-w, w, 1.82, 1.89, d, d + 0.025, light);
  }

  // ---- torso ----
  const torso = (y0: number, y1: number, w: number, c: RGB, dd = 0) => B(-w / 2, w / 2, y0, y1, tb - dd, tf + dd, c);
  const frame = (y0: number, y1: number, hw: number, hd: number, t: number, c: RGB) => {
    B(-hw - t, hw + t, y0, y1, hd, hd + t, c); B(-hw - t, hw + t, y0, y1, -hd - t, -hd, c);
    B(hw, hw + t, y0, y1, -hd, hd, c); B(-hw - t, -hw, y0, y1, -hd, hd, c);
  };
  const lowW = fem ? tw - 0.22 : tw;
  switch (cfg.top) {
    case 3: for (let i = 0; i < 5; i++) { const y0 = 2.0 + i * 0.4; torso(y0, y0 + 0.4, tw, i % 2 === 0 ? top : CREAM); } break;
    case 7: torso(2.0, 3.0, lowW, skin); torso(3.0, 4.0, tw, top); break;
    case 10: for (let i = 0; i < 4; i++) torso(2.0 + i * 0.5, 2.5 + i * 0.5, tw, i % 2 === 0 ? top : shade(top, 0.88), i % 2 === 0 ? 0 : 0.05); break;
    default:
      if (fem) { torso(2.0, 3.0, lowW, top); torso(3.0, 4.0, tw, top); } else torso(2.0, 4.0, tw, top);
  }
  switch (cfg.top) {
    case 1:
      if (!scarf) {
        B(-tw * 0.31, tw * 0.31, 3.75, 4.06, tb - 0.3, tb, shade(top, 0.82));
        for (const s of [-1, 1]) B(s * 0.195 - 0.035, s * 0.195 + 0.035, 3.35, 3.95, tf, tf + 0.05, WHITE);
      }
      B(-tw * 0.31, tw * 0.31, 2.3, 2.8, tf, tf + 0.06, shade(top, 0.82));
      break;
    case 2:
      B(-tw * 0.15, tw * 0.15, 2.0, 4.0, tf, tf + 0.025, CREAM);
      B(-0.04, 0.04, 2.0, 4.0, tf + 0.025, tf + 0.075, shade(top, 0.6));
      if (!scarf) for (const s of [-1, 1]) {
        const x0 = s > 0 ? tw * 0.15 : -tw * 0.45, x1 = s > 0 ? tw * 0.45 : -tw * 0.15;
        B(x0, x1, 3.55, 4.0, tf, tf + 0.06, shade(top, 0.78));
      }
      break;
    case 5: frame(2.05, 2.19, tw / 2, td / 2, 0.035, shade(top, 0.7)); break;
    case 6: {
      const strapTop = scarf ? 3.6 : 4.0;
      B(-tw * 0.31, tw * 0.31, 2.0, 3.3, tf, tf + 0.05, bottomC);
      B(-tw * 0.18, tw * 0.18, 2.45, 2.8, tf + 0.05, tf + 0.1, shade(bottomC, 0.8));
      for (const s of [-1, 1]) {
        const xc = s * tw * 0.22;
        B(xc - 0.1, xc + 0.1, 3.3, strapTop, tf, tf + 0.05, bottomC);
        B(xc - 0.1, xc + 0.1, 3.3, strapTop, tb - 0.05, tb, bottomC);
      }
      B(-tw * 0.31, tw * 0.31, 2.0, 3.3, tb - 0.05, tb, bottomC);
      break;
    }
    case 8:
      frame(2.0, 2.2, tw / 2, td / 2, 0.04, shade(top, 0.85));
      if (!scarf) frame(3.82, 4.0, tw / 2, td / 2, 0.05, shade(top, 0.85));
      break;
    case 9:
      if (!scarf) {
        B(-tw * 0.4, tw * 0.4, 3.45, 4.0, tb - 0.045, tb, NAVY);
        for (const s of [-1, 1]) {
          const x0 = s > 0 ? 0.1 : -tw * 0.42, x1 = s > 0 ? tw * 0.42 : -0.1;
          B(x0, x1, 3.5, 4.0, tf, tf + 0.045, NAVY);
        }
        const red = rgb("#E5484D");
        B(-0.12, 0.12, 3.45, 3.7, tf + 0.045, tf + 0.1, red);
        B(-0.13, -0.02, 3.0, 3.45, tf + 0.045, tf + 0.08, red);
        B(0.02, 0.13, 3.0, 3.45, tf + 0.045, tf + 0.08, red);
      }
      break;
    case 11: {
      const w = tw / 2 + 0.05, d = td / 2 + 0.05, hem = 0.95, dk = shade(top, 0.72);
      B(-w, -0.03, hem, 2.02, d - 0.07, d, top); B(0.03, w, hem, 2.02, d - 0.07, d, top);
      B(-w, w, hem, 2.02, -d, -d + 0.07, top); B(w - 0.07, w, hem, 2.02, -d + 0.07, d - 0.07, top);
      B(-w, -w + 0.07, hem, 2.02, -d + 0.07, d - 0.07, top);
      B(-w, -0.03, hem, hem + 0.1, d - 0.07, d + 0.02, dk); B(0.03, w, hem, hem + 0.1, d - 0.07, d + 0.02, dk);
      B(-w, w, hem, hem + 0.1, -d - 0.02, -d + 0.07, dk);
      B(-0.03, 0.03, hem, 2.02, d - 0.07, d - 0.01, shade(top, 0.45));
      if (!scarf) {
        for (const s of [-1, 1]) B(s > 0 ? 0.05 : -tw * 0.47, s > 0 ? tw * 0.47 : -0.05, 3.25, 4.02, tf, tf + 0.07, dk);
        B(-tw * 0.42, tw * 0.42, 3.9, 4.14, tb - 0.1, tb, dk);
      }
      for (const y of [2.35, 2.85]) for (const s of [-1, 1]) B(s * 0.3 - 0.05, s * 0.3 + 0.05, y, y + 0.1, tf + 0.07, tf + 0.12, INK);
      break;
    }
    case 12: {
      const dk = shade(top, 0.7);
      B(-tw * 0.17, tw * 0.17, 2.0, 4.0, tf, tf + 0.03, WHITE);
      for (const s of [-1, 1]) {
        B(s > 0 ? tw * 0.17 : -tw * 0.45, s > 0 ? tw * 0.45 : -tw * 0.17, 2.0, 4.0, tf, tf + 0.045, top);
        if (!scarf) B(s > 0 ? tw * 0.17 : -tw * 0.4, s > 0 ? tw * 0.4 : -tw * 0.17, 3.1, 4.0, tf + 0.045, tf + 0.09, dk);
      }
      if (!scarf) {
        const tie = rgb("#3A1F2B");
        B(-0.1, 0.1, 3.68, 3.9, tf + 0.03, tf + 0.08, tie); B(-0.075, 0.075, 2.55, 3.68, tf + 0.03, tf + 0.07, tie);
      }
      B(-tw / 2, tw / 2, 2.0, 2.3, tf, tf + 0.06, dk); B(-tw / 2, tw / 2, 2.0, 2.3, tb - 0.06, tb, dk);
      break;
    }
    case 13: {
      const dk = shade(top, 0.78), red = rgb("#D6453D"), gold = rgb("#E2B33C");
      B(-tw * 0.2, tw * 0.2, 2.0, 4.0, tf, tf + 0.03, WHITE);
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? tw * 0.2 : -tw * 0.46, x1 = s > 0 ? tw * 0.46 : -tw * 0.2;
        B(x0, x1, 2.0, 4.0, tf, tf + 0.045, top);
        if (!scarf) B(x0, x1, 3.45, 4.0, tf + 0.045, tf + 0.09, dk);
      }
      if (!scarf) { B(-0.22, 0.22, 3.5, 3.78, tf + 0.03, tf + 0.1, red); B(-0.1, 0.1, 2.85, 3.5, tf + 0.03, tf + 0.08, red); }
      B(tw * 0.22, tw * 0.46, 3.0, 3.28, tf + 0.045, tf + 0.09, gold);
      B(-tw / 2, tw / 2, 2.0, 2.2, tf, tf + 0.05, dk);
      break;
    }
    case 15: {
      const satin = shade(top, 2.2);
      B(-tw * 0.17, tw * 0.17, 2.0, 4.0, tf, tf + 0.03, WHITE);
      for (const s of [-1, 1]) {
        B(s > 0 ? tw * 0.17 : -tw * 0.45, s > 0 ? tw * 0.45 : -tw * 0.17, 2.0, 4.0, tf, tf + 0.045, top);
        B(s > 0 ? tw * 0.17 : -tw * 0.36, s > 0 ? tw * 0.36 : -tw * 0.17, 2.7, 3.95, tf + 0.045, tf + 0.085, satin);
      }
      B(-tw / 2, tw / 2, 2.0, 2.28, tf, tf + 0.07, rgb("#8E1E3A"));
      for (const y of [2.55, 2.85, 3.15]) B(-0.03, 0.03, y, y + 0.06, tf + 0.03, tf + 0.07, WHITE);
      B(-tw / 2, -0.03, 1.1, 2.0, tb - 0.1, tb, top); B(0.03, tw / 2, 1.1, 2.0, tb - 0.1, tb, top);
      B(-tw * 0.4, -tw * 0.22, 3.2, 3.38, tf + 0.045, tf + 0.1, WHITE);
      B(tw * 0.24, tw * 0.38, 3.35, 3.55, tf + 0.085, tf + 0.16, rgb("#FF5C84"));
      B(tw * 0.28, tw * 0.34, 3.23, 3.35, tf + 0.085, tf + 0.12, rgb("#3E9B5E"));
      if (!scarf) bowTie(B, tf, "#14161A");
      break;
    }
    case 16: {
      const lace = shade(top, 0.88), sash = rgb("#E7B8C8");
      B(-tw * 0.38, tw * 0.38, 3.55, 3.95, tf, tf + 0.04, skin);
      for (let i = 0; i < 5; i++) { const x = -tw * 0.34 + i * (tw * 0.68 / 4); B(x - 0.05, x + 0.05, 2.2, 3.55, tf, tf + 0.035, lace); }
      frame(2.0, 2.22, tw / 2, td / 2, 0.04, sash);
      B(-0.1, 0.1, 2.0, 2.22, tf + 0.04, tf + 0.1, shade(sash, 0.85));
      B(-0.36, -0.08, 1.98, 2.3, tb - 0.1, tb, sash); B(0.08, 0.36, 1.98, 2.3, tb - 0.1, tb, sash);
      break;
    }
    case 17: {
      const rib = CREAM, gold = rgb("#E2B33C");
      B(-tw / 2, tw / 2, 2.0, 2.25, tb - 0.04, tf + 0.04, rib);
      B(-0.02, 0.02, 2.25, 3.95, tf, tf + 0.05, shade(top, 0.7));
      for (const y of [2.5, 2.95, 3.4]) B(-0.06, 0.06, y, y + 0.1, tf + 0.05, tf + 0.08, gold);
      B(tw * 0.14, tw * 0.4, 3.1, 3.55, tf, tf + 0.07, rib);
      B(tw * 0.2, tw * 0.34, 3.2, 3.45, tf + 0.07, tf + 0.1, top);
      if (!scarf) B(-tw * 0.4, tw * 0.4, 3.9, 4.08, tb - 0.04, tf + 0.04, rib);
      break;
    }
    case 14: {
      const steel = rgb("#59616B"), steelHi = rgb("#7D8896"), gold = rgb("#D9A93A"), leather = rgb("#3A2A20");
      B(-tw * 0.43, tw * 0.43, 2.45, 3.95, tf, tf + 0.14, steel);
      B(-0.06, 0.06, 2.45, 3.95, tf + 0.14, tf + 0.18, steelHi);
      for (const s of [-1, 1]) for (const y of [2.7, 3.2, 3.7]) B(s * 0.35 - 0.05, s * 0.35 + 0.05, y, y + 0.1, tf + 0.14, tf + 0.19, gold);
      B(-tw * 0.43, tw * 0.43, 2.45, 3.95, tb - 0.12, tb, steel);
      frame(2.0, 2.2, tw / 2, td / 2, 0.06, leather);
      B(-0.16, 0.16, 2.0, 2.2, tf + 0.06, tf + 0.1, gold);
      for (const s of [-1, 1]) B(s > 0 ? tw / 2 - 0.12 : -tw / 2 - armW - 0.14, s > 0 ? tw / 2 + armW + 0.14 : -tw / 2 + 0.12, 3.97, 4.22, -0.6, 0.6, steel);
      B(-tw * 0.43, tw * 0.43, 1.2, 2.02, tf, tf + 0.1, steel);
      B(-tw * 0.43, tw * 0.43, 1.2, 2.02, tb - 0.1, tb, steel);
      B(-tw * 0.43, tw * 0.43, 1.2, 1.3, tf + 0.1, tf + 0.14, gold);
      break;
    }
  }

  if (wears(cfg, 28) && cfg.top !== 15) bowTie(B, tf, "#C62F4B");

  // ---- scarf (worn instead of any neck detail) ----
  if (wears(cfg, 19)) {
    const red = rgb("#D9534F");
    B(-tw / 2, tw / 2, 3.6, 4.06, tf, tf + 0.07, red);
    B(-tw / 2, tw / 2, 3.6, 4.06, tb - 0.07, tb, red);
    B(tw / 2, tw / 2 + 0.05, 3.95, 4.06, tb, tf, red);
    B(-tw / 2 - 0.05, -tw / 2, 3.95, 4.06, tb, tf, red);
    B(0.12, 0.42, 2.85, 3.6, tf + 0.07, tf + 0.13, shade(red, 0.85));
  }

  // ---- arms ----
  let sleeves: [number, RGB][];
  switch (cfg.top) {
    case 0: case 6: case 7: sleeves = [[0.85, top]]; break;
    case 3: sleeves = [[0.4, top], [0.45, CREAM]]; break;
    case 1: case 2: sleeves = [[1.65, top]]; break;
    case 8: sleeves = [[1.49, top], [0.16, shade(top, 0.85)]]; break;
    case 9: sleeves = [[0.73, top], [0.12, NAVY]]; break;
    case 10: sleeves = [[0.55, top], [0.55, shade(top, 0.88)], [0.55, top]]; break;
    case 11: sleeves = [[1.5, top], [0.2, shade(top, 0.7)]]; break;
    case 12: sleeves = [[1.55, top], [0.14, WHITE]]; break;
    case 13: sleeves = [[1.65, top]]; break;
    case 14: sleeves = [[1.0, top], [0.65, rgb("#59616B")]]; break;
    case 15: sleeves = [[1.55, top], [0.14, WHITE]]; break;
    case 16: sleeves = [[0.3, top]]; break;
    case 17: sleeves = [[1.5, CREAM], [0.2, top]]; break;
    default: sleeves = [];
  }
  const armLen = 1.95;
  const a = 0.07 + arms * 2.6;
  for (const side of [-1, 1]) {
    const pivot = v3(side * armX, shoulderY, 0);
    const rz = side * a;
    let y = shoulderY;
    const seg = (len: number, hw: number, hd: number, c: RGB) => {
      parts.push(box(side * armX - hw, side * armX + hw, y - len, y, -hd, hd, c, { pivot, rz }));
      y -= len;
    };
    for (const [len, c] of sleeves) seg(len, armW / 2 + 0.02, armW / 2 + 0.02, c);
    seg(armLen - (shoulderY - y), armW / 2, armW / 2, skin);
  }

  // ---- head, hair, accessories ----
  parts.push(box(-0.57, 0.57, headY - 0.56, headY + 0.56, -0.56, 0.56, skin, { head: true }));
  // Caps, beanies and hats cover the hair. Everything else is mounted on the hair that is there.
  const hidesHair = [1, 6, 14, 15, 25].some((a) => wears(cfg, a));
  const hairParts = hairOf(cfg, headY, hair, hidesHair, tf);
  parts.push(...hairParts);
  for (let a = 1; a < ACCESSORIES.length; a++) if (wears(cfg, a)) parts.push(...accessoryOf(a, headY, top, hair, hairParts));

  // ---- chunky mufflers ----
  if (wears(cfg, 23) || wears(cfg, 24)) {
    const plaid = wears(cfg, 24), red = rgb("#C62B34"), dk = rgb("#1E1E24");
    const seg = (i: number) => (plaid ? (i % 2 === 0 ? red : dk) : i % 2 === 0 ? red : shade(red, 0.84));
    const w = tw / 2;
    for (let i = 0; i < 4; i++) { const x0 = -w + i * (2 * w / 4); B(x0, x0 + 2 * w / 4, 3.45, 3.85, tf, tf + 0.16, seg(i)); }
    for (let i = 0; i < 3; i++) { const x0 = -0.7 + i * (1.4 / 3); B(x0, x0 + 1.4 / 3, 3.85, 4.14, tf, tf + 0.22, seg(i + 1)); }
    for (let i = 0; i < 4; i++) { const x0 = -w + i * (2 * w / 4); B(x0, x0 + 2 * w / 4, 3.6, 4.1, tb - 0.16, tb, seg(i)); }
    B(w, w + 0.14, 3.95, 4.12, tb, tf, seg(1)); B(-w - 0.14, -w, 3.95, 4.12, tb, tf, seg(1));
    for (let i = 0; i < 3; i++) { const y0 = 2.3 + i * (1.15 / 3); B(0.08, 0.55, y0, y0 + 1.15 / 3, tf, tf + 0.14, seg(i)); }
    for (let i = 0; i < 3; i++) { const x0 = 0.1 + i * 0.15; B(x0, x0 + 0.1, 2.1, 2.3, tf, tf + 0.1, shade(red, 0.7)); }
  }

  // ---- sword through the chest ----
  if (wears(cfg, 26)) {
    const steel = rgb("#C9D6E3"), glow = rgb("#7FD3FF"), gold = rgb("#E0B040"), grip = rgb("#3B2A20");
    const sx = -0.3, cy = 3.0;
    B(sx - 0.1, sx, cy - 0.12, cy + 0.12, tb - 1.1, tb, steel);
    B(sx, sx + 0.1, cy - 0.12, cy + 0.12, tb - 1.1, tb, glow);
    B(sx - 0.1, sx + 0.1, cy - 0.12, cy + 0.12, tf, tf + 0.2, steel);
    B(sx - 0.45, sx + 0.45, cy - 0.07, cy + 0.07, tf + 0.2, tf + 0.34, gold);
    B(sx - 0.08, sx + 0.08, cy - 0.08, cy + 0.08, tf + 0.34, tf + 0.95, grip);
    B(sx - 0.15, sx + 0.15, cy - 0.15, cy + 0.15, tf + 0.95, tf + 1.12, gold);
  }

  // ---- things worn on the back ----
  const backItem = wears(cfg, 20) ? 20 : wears(cfg, 21) ? 21 : 0;
  if (backItem !== 0) {
    let bz = tb;
    const lo = backItem === 20 ? 2.3 : 3.4, hi = backItem === 20 ? 3.75 : 4.5;
    for (const q of parts) {
      if (q.pivot || q.head) continue;
      if (py1(q) <= lo || py0(q) >= hi || px0(q) >= 1.4 || px1(q) <= -1.4) continue;
      if (pz1(q) <= 0) bz = Math.min(bz, pz0(q));
    }
    if (backItem === 20) {
      const bag = shade(top, 0.62);
      B(-0.45, 0.45, 2.3, 3.75, bz - 0.45, bz, bag);
      B(-0.3, 0.3, 2.45, 3.0, bz - 0.52, bz - 0.45, shade(bag, 0.8));
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? 0.28 : -0.46, x1 = s > 0 ? 0.46 : -0.28;
        B(x0, x1, 2.4, 4.0, tf, tf + 0.04, shade(bag, 0.8));
        B(x0, x1, 4.0, 4.04, tb, tf, shade(bag, 0.8));
        B(x0, x1, 3.75, 4.0, tb - 0.04, tb, shade(bag, 0.8));
      }
    } else {
      const white = rgb("#F7F5F2");
      for (const s of [-1, 1]) {
        const lx = (p: number, q: number) => (s > 0 ? p : -q), hx = (p: number, q: number) => (s > 0 ? q : -p);
        B(lx(0.25, 0.65), hx(0.25, 0.65), 3.4, 4.15, bz - 0.1, bz, white);
        B(lx(0.65, 1.05), hx(0.65, 1.05), 3.65, 4.4, bz - 0.1, bz, shade(white, 0.94));
        B(lx(1.05, 1.4), hx(1.05, 1.4), 3.9, 4.6, bz - 0.1, bz, shade(white, 0.88));
      }
    }
  }
  return parts;
}

/** Height of the hair above the head's centre at column (x, z). A bare head tops out at 0.56. */
function topAt(hair: Part[], hy: number, x: number, z: number): number {
  let t = 0.56;
  for (const q of hair) if (x >= px0(q) - 1e-6 && x <= px1(q) + 1e-6 && z >= pz0(q) && z <= pz1(q)) t = Math.max(t, py1(q) - hy);
  return t;
}
/** Highest hair over a rectangle on the crown. */
function plateauOf(hair: Part[], hy: number, x0: number, x1: number, z0: number, z1: number): number {
  let t = 0.56;
  const n = 6;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    t = Math.max(t, topAt(hair, hy, x0 + (x1 - x0) * i / (n - 1), z0 + (z1 - z0) * j / (n - 1)));
  }
  return t;
}
/** Widest the hair gets sideways between heights y0 and y1 (relative to the head's centre). */
function sideReach(hair: Part[], hy: number, y0: number, y1: number): number {
  let w = 0.57;
  for (const q of hair) {
    if (py1(q) - hy < y0 || py0(q) - hy > y1) continue;
    w = Math.max(w, Math.abs(px1(q)), Math.abs(px0(q)));
  }
  return w;
}

function hairOf(cfg: AvatarConfig, hy: number, h: RGB, hide: boolean, tf: number): Part[] {
  const dark = shade(h, 0.85);
  const ct = hide ? 0.38 : 0.56;
  const b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: { c?: RGB; hat?: boolean } = {}) =>
    box(x0, x1, hy + y0, hy + y1, z0, z1, o.c ?? h, { hat: o.hat });
  const both = (make: (x0: number, x1: number) => Part, x0: number, x1: number) => [make(x0, x1), make(-x1, -x0)];
  const cap = (sides = true, back = true): Part[] => [
    b(-0.62, 0.62, 0.56, 0.70, -0.68, 0.62, { hat: true }),
    ...(back ? [b(-0.62, 0.62, -0.2, ct, -0.68, -0.56)] : []),
    ...(sides ? both((a, c) => b(a, c, -0.1, ct, -0.56, 0.4, { c: dark }), 0.57, 0.63) : []),
    b(-0.6, 0.6, 0.36, 0.56, 0.56, 0.62, { hat: true }),
  ];
  let list: Part[];
  switch (cfg.hair) {
    case 1: list = [...cap(), b(-0.6, 0.6, 0.70, 1.05, -0.62, 0.58, { hat: true })]; break;
    case 2: list = [
      ...cap(false, false), b(-0.65, 0.65, -1.55, ct, -0.68, -0.56),
      ...both((a, c) => b(a, c, -0.62, ct, -0.56, 0.56), 0.57, 0.77),
      ...both((a, c) => b(a, c, -1.35, -0.62, tf, tf + 0.18), 0.57, 0.77),
    ]; break;
    case 3: list = []; break;
    case 4: list = [
      ...cap(false, false), b(-0.72, 0.72, -0.62, ct, -0.74, -0.56),
      ...both((a, c) => b(a, c, -0.62, ct, -0.56, 0.45), 0.57, 0.72),
    ]; break;
    case 5: list = [...cap(), b(-0.15, 0.15, 0.2, 0.5, -0.92, -0.68, { c: dark }), b(-0.17, 0.17, -1.0, 0.2, -0.92, -0.68)]; break;
    case 6: list = [...cap(), b(-0.28, 0.28, 0.70, 1.2, -0.38, 0.18, { hat: true })]; break;
    case 7: list = [
      b(-0.83, 0.83, 0.56, 1.05, -0.9, 0.7, { hat: true }), b(-0.83, 0.83, 0.3, 0.56, 0.56, 0.7, { hat: true }),
      b(-0.83, 0.83, -0.25, ct, -0.9, -0.56), ...both((a, c) => b(a, c, -0.25, ct, -0.56, 0.56), 0.57, 0.83),
    ]; break;
    case 8: list = [b(-0.14, 0.14, 0.56, 1.05, -0.6, 0.55, { hat: true }), b(-0.14, 0.14, -0.1, ct, -0.68, -0.56)]; break;
    case 9: list = [...cap(), b(-0.6, 0.3, 0.3, 0.56, 0.62, 0.72, { hat: true }), b(-0.6, -0.42, -0.1, 0.3, 0.56, 0.66)]; break;
    case 10: list = [
      ...cap(), ...both((a, c) => b(a, c, 0.12, 0.38, -0.3, -0.06, { c: dark }), 0.63, 0.87),
      ...both((a, c) => b(a, c, -0.88, 0.12, -0.32, -0.04), 0.65, 0.95),
    ]; break;
    case 11: list = [
      ...cap(), b(-0.46, -0.2, 0.70, 1.1, -0.1, 0.16, { hat: true }), b(-0.14, 0.14, 0.70, 1.26, -0.12, 0.16, { hat: true }),
      b(0.2, 0.46, 0.70, 1.1, -0.1, 0.16, { hat: true }), b(-0.3, -0.04, 0.70, 1.12, -0.42, -0.16, { hat: true }),
      b(0.04, 0.3, 0.70, 1.12, -0.42, -0.16, { hat: true }),
    ]; break;
    case 12: list = [...cap(), ...both((a, c) => b(a, c, 0.70, 1.15, -0.4, 0.0, { hat: true }), 0.2, 0.6)]; break;
    case 13: {
      const braid: Part[] = [];
      for (let i = 0; i < 5; i++) braid.push(b(-0.15, 0.15, 0.1 - 0.3 * (i + 1), 0.1 - 0.3 * i, -0.88, -0.68, { c: i % 2 === 0 ? h : dark }));
      list = [...cap(), ...braid, b(-0.17, 0.17, 0.1, 0.4, -0.9, -0.68, { c: dark })];
      break;
    }
    case 14: list = [
      ...cap(), b(-0.5, -0.18, 0.70, 1.02, -0.45, -0.13, { hat: true }), b(0.18, 0.5, 0.70, 1.02, -0.45, -0.13, { hat: true }),
      b(-0.16, 0.16, 0.70, 1.06, -0.1, 0.22, { hat: true }), b(-0.5, -0.18, 0.70, 1.0, 0.1, 0.42, { hat: true }),
      b(0.18, 0.5, 0.70, 1.0, 0.1, 0.42, { hat: true }),
      ...both((a, c) => b(a, c, 0.0, 0.36, -0.3, 0.2), 0.63, 0.93), ...both((a, c) => b(a, c, -0.36, 0.0, -0.2, 0.2), 0.63, 0.9),
      b(-0.55, -0.05, -0.2, 0.4, -0.95, -0.68), b(0.05, 0.55, -0.2, 0.4, -0.95, -0.68),
    ]; break;
    case 15: list = [...cap(), b(-0.5, 0.5, 0.70, 1.05, -0.5, 0.4, { hat: true }), b(-0.5, 0.5, 0.70, 1.15, 0.4, 0.85, { hat: true })]; break;
    case 16: list = [...cap(), b(-0.6, 0.6, 0.70, 0.98, -0.58, 0.34, { hat: true }), b(-0.5, 0.5, 0.98, 1.2, -0.46, 0.06, { hat: true })]; break;
    case 17: list = [
      ...cap(), b(-0.62, 0.62, 0.70, 0.84, -0.6, 0.5, { hat: true }),
      b(-0.62, 0.0, 0.3, 0.7, 0.62, 0.72, { hat: true }), b(0.0, 0.62, 0.56, 0.7, 0.62, 0.7, { hat: true }),
    ]; break;
    case 18: list = [
      ...cap(), b(-0.2, 0.2, 0.70, 1.1, -0.2, 0.2, { hat: true }),
      b(-0.08, 0.08, 0.0, 0.7, -0.82, -0.66, { c: dark }), b(-0.12, 0.12, -1.1, 0.0, -0.82, -0.66),
    ]; break;
    default: list = cap();
  }
  return hide ? list.filter((q) => !q.hatSensitive) : list;
}

function accessoryOf(which: number, hy: number, top: RGB, hair: RGB, hp: Part[]): Part[] {
  const b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB, alpha = 1) =>
    box(x0, x1, hy + y0, hy + y1, z0, z1, c, { alpha });
  const tAt = (x: number, z: number) => topAt(hp, hy, x, z);
  const plateau = (x0: number, x1: number, z0: number, z1: number) => plateauOf(hp, hy, x0, x1, z0, z1);
  const both = (make: (x0: number, x1: number) => Part, x0: number, x1: number) => [make(x0, x1), make(-x1, -x0)];
  const gold = rgb("#FFC53D"), pink = rgb("#FF9DB5"), frame = rgb("#2B323A");
  /** A flat flower or star standing on the hair, facing front. */
  const plus = (fx: number, fz: number, petal: RGB, centre: RGB): Part[] => {
    const t = plateau(fx - 0.2, fx + 0.2, fz, fz + 0.1);
    return [
      b(fx - 0.07, fx + 0.07, t, t + 0.14, fz, fz + 0.08, petal),
      b(fx - 0.2, fx - 0.07, t + 0.14, t + 0.28, fz, fz + 0.08, petal),
      b(fx + 0.07, fx + 0.2, t + 0.14, t + 0.28, fz, fz + 0.08, petal),
      b(fx - 0.07, fx + 0.07, t + 0.28, t + 0.42, fz, fz + 0.08, petal),
      b(fx - 0.07, fx + 0.07, t + 0.14, t + 0.28, fz, fz + 0.11, centre),
    ];
  };
  /** A mirrored pair of ear-like stacks that start on the hair at column x. */
  const pair = (x: number, z: number, make: (sd: number, tl: number, lo: (a: number, c: number) => number, hi: (a: number, c: number) => number) => Part[]) =>
    [-1, 1].flatMap((sd) => make(sd, tAt(sd * x, z), (a, c) => (sd > 0 ? a : -c), (a, c) => (sd > 0 ? c : -a)));

  switch (which) {
    case 1: {
      const band = shade(top, 0.85);
      return [
        b(-0.66, 0.66, 0.56, 0.9, -0.72, 0.66, top), b(-0.65, 0.65, 0.38, 0.56, 0.56, 0.64, band), b(-0.65, 0.65, 0.38, 0.56, -0.64, -0.56, band),
        ...both((a, c) => b(a, c, 0.38, 0.56, -0.56, 0.56, band), 0.57, 0.65), b(-0.5, 0.5, 0.4, 0.48, 0.64, 1.2, shade(top, 0.7)),
      ];
    }
    case 2: {
      const lens = rgb("#3A4452");
      return [b(-0.62, 0.62, -0.04, 0.22, 0.56, 0.63, INK), b(-0.5, -0.24, 0.12, 0.17, 0.63, 0.65, lens), b(0.24, 0.5, 0.12, 0.17, 0.63, 0.65, lens)];
    }
    case 3: {
      const reach = sideReach(hp, hy, -0.3, 0.3);
      const t = plateau(-reach, reach, -0.12, 0.12);
      return [
        b(-(reach + 0.12), reach + 0.12, t, t + 0.13, -0.11, 0.11, INK),
        ...both((a, c) => b(a, c, 0.3, t, -0.11, 0.11, INK), reach, reach + 0.12),
        ...both((a, c) => b(a, c, -0.3, 0.3, -0.31, 0.31, INK), reach, reach + 0.28),
        ...both((a, c) => b(a, c, -0.19, 0.19, -0.2, 0.2, top), reach + 0.28, reach + 0.32),
      ];
    }
    case 4: {
      const t = plateau(-0.5, 0.5, -0.5, 0.5);
      const out = [b(-0.5, 0.5, t, t + 0.24, -0.5, 0.5, gold)];
      for (const x of [-0.5, 0.28]) for (const z of [-0.5, 0.28]) out.push(b(x, x + 0.22, t + 0.24, t + 0.52, z, z + 0.22, gold));
      out.push(b(-0.11, 0.11, t + 0.24, t + 0.66, 0.28, 0.5, gold), b(-0.11, 0.11, t + 0.24, t + 0.52, -0.5, -0.28, gold),
        b(-0.08, 0.08, t + 0.06, t + 0.18, 0.5, 0.54, rgb("#E5484D")));
      return out;
    }
    case 5: {
      const lens = rgb("#BFE3FF");
      const out: Part[] = [];
      for (const cx of [-0.27, 0.27]) out.push(
        b(cx - 0.16, cx + 0.16, -0.03, 0.23, 0.56, 0.565, lens, 0x40 / 255),
        b(cx - 0.21, cx + 0.21, 0.23, 0.28, 0.56, 0.61, frame), b(cx - 0.21, cx + 0.21, -0.08, -0.03, 0.56, 0.61, frame),
        b(cx - 0.21, cx - 0.16, -0.03, 0.23, 0.56, 0.61, frame), b(cx + 0.16, cx + 0.21, -0.03, 0.23, 0.56, 0.61, frame));
      out.push(b(-0.06, 0.06, 0.1, 0.16, 0.56, 0.61, frame),
        ...both((a, c) => b(a, c, 0.14, 0.2, 0.56, 0.61, frame), 0.48, 0.68), ...both((a, c) => b(a, c, 0.14, 0.2, -0.25, 0.56, frame), 0.63, 0.68));
      return out;
    }
    case 17: {
      const lens = rgb("#FF5C8A"), rim = rgb("#D92F63"), la = 0xb0 / 255;
      const out: Part[] = [];
      for (const cx of [-0.27, 0.27]) out.push(
        b(cx - 0.2, cx - 0.01, 0.1, 0.26, 0.56, 0.6, lens, la), b(cx + 0.01, cx + 0.2, 0.1, 0.26, 0.56, 0.6, lens, la),
        b(cx - 0.2, cx + 0.2, -0.02, 0.1, 0.56, 0.6, lens, la), b(cx - 0.12, cx + 0.12, -0.12, -0.02, 0.56, 0.6, lens, la));
      out.push(b(-0.07, 0.07, 0.04, 0.1, 0.56, 0.6, rim),
        ...both((a, c) => b(a, c, 0.14, 0.2, 0.56, 0.6, rim), 0.47, 0.68), ...both((a, c) => b(a, c, 0.14, 0.2, -0.25, 0.56, rim), 0.63, 0.68));
      return out;
    }
    case 6: {
      const rim = shade(top, 0.75);
      return [
        b(-0.67, 0.67, 0.38, 0.56, 0.56, 0.66, rim), b(-0.67, 0.67, 0.38, 0.56, -0.66, -0.56, rim),
        ...both((a, c) => b(a, c, 0.38, 0.56, -0.56, 0.56, rim), 0.57, 0.67),
        b(-0.68, 0.68, 0.56, 1.02, -0.68, 0.68, top), b(-0.15, 0.15, 1.02, 1.3, -0.15, 0.15, shade(top, 1.3)),
      ];
    }
    case 7: {
      // On top of the hair, or on the front corner when the top is busy.
      const centre = plateau(-0.5, 0.5, -0.1, 0.1), edge = plateau(-0.5, -0.4, -0.1, 0.1);
      const onTop = centre - edge < 0.25;
      const s = onTop ? 1 : 0.72, cx = onTop ? 0 : -0.36, cz = onTop ? -0.05 : 0.3;
      const t = onTop ? plateau(cx - 0.56 * s, cx + 0.56 * s, cz - 0.1, cz + 0.12) : plateau(cx - 0.4, cx + 0.4, cz - 0.1, cz + 0.12);
      const lite = shade(top, 1.35), dim = shade(top, 0.72);
      const loop = (d: number): Part[] => {
        const x = (v: number) => cx + d * v * s;
        const lo = (a: number, c: number) => (d > 0 ? x(a) : x(c)), hi = (a: number, c: number) => (d > 0 ? x(c) : x(a));
        return [
          b(lo(0.3, 0.56), hi(0.3, 0.56), t, t + 0.42 * s, cz - 0.09, cz + 0.09, top),
          b(lo(0.11, 0.3), hi(0.11, 0.3), t + 0.07 * s, t + 0.35 * s, cz - 0.09, cz + 0.09, top),
          b(lo(0.34, 0.5), hi(0.34, 0.5), t + 0.08 * s, t + 0.34 * s, cz + 0.09, cz + 0.12, lite),
          b(lo(0.41, 0.46), hi(0.41, 0.46), t + 0.17 * s, t + 0.23 * s, cz + 0.12, cz + 0.14, WHITE),
        ];
      };
      return [...loop(-1), ...loop(1), b(cx - 0.11 * s, cx + 0.11 * s, t + 0.04 * s, t + 0.38 * s, cz - 0.1, cz + 0.12, dim)];
    }
    case 8: return pair(0.39, -0.09, (_sd, tl, lo, hi) => [
      b(lo(0.22, 0.56), hi(0.22, 0.56), tl, tl + 0.2, -0.2, 0.02, hair),
      b(lo(0.28, 0.5), hi(0.28, 0.5), tl + 0.2, tl + 0.4, -0.16, 0.0, hair),
      b(lo(0.3, 0.48), hi(0.3, 0.48), tl + 0.02, tl + 0.34, 0.02, 0.06, pink),
    ]);
    case 9: return plus(0.38, 0.28, rgb("#FF7EB6"), gold);
    case 22: return plus(-0.38, 0.3, gold, rgb("#FFF3B0"));
    case 10: {
      let half = 0.57, front = 0.56, back = -0.56;
      for (const q of hp) {
        if (py1(q) - hy < 0.34 || py0(q) - hy > 0.52) continue;
        half = Math.max(half, Math.abs(px1(q)), Math.abs(px0(q)));
        front = Math.max(front, pz1(q)); back = Math.min(back, pz0(q));
      }
      const t = 0.06, y0 = 0.36, y1 = 0.5;
      return [
        b(-half - t, half + t, y0, y1, front, front + t, top), b(-half - t, half + t, y0, y1, back - t, back, top),
        b(half, half + t, y0, y1, back, front, top), b(-half - t, -half, y0, y1, back, front, top),
      ];
    }
    case 11: {
      const white = rgb("#F7F4F1");
      return pair(0.28, 0, (_sd, tl, lo, hi) => [
        b(lo(0.16, 0.4), hi(0.16, 0.4), tl, tl + 0.5, -0.1, 0.1, white),
        b(lo(0.2, 0.44), hi(0.2, 0.44), tl + 0.5, tl + 0.95, -0.1, 0.1, white),
        b(lo(0.22, 0.34), hi(0.22, 0.34), tl + 0.04, tl + 0.46, 0.1, 0.14, pink),
        b(lo(0.26, 0.38), hi(0.26, 0.38), tl + 0.54, tl + 0.88, 0.1, 0.14, pink),
      ]);
    }
    case 12: {
      const t = plateau(-0.5, 0.5, -0.5, 0.5) + 0.3, glow = rgb("#FFE27A");
      return [
        b(-0.5, 0.5, t, t + 0.07, 0.41, 0.5, glow), b(-0.5, 0.5, t, t + 0.07, -0.5, -0.41, glow),
        b(0.41, 0.5, t, t + 0.07, -0.41, 0.41, glow), b(-0.5, -0.41, t, t + 0.07, -0.41, 0.41, glow),
      ];
    }
    case 13: {
      const red = rgb("#C0392B");
      return pair(0.3, 0, (_sd, tl, lo, hi) => [
        b(lo(0.18, 0.42), hi(0.18, 0.42), tl, tl + 0.2, -0.1, 0.12, red),
        b(lo(0.26, 0.44), hi(0.26, 0.44), tl + 0.2, tl + 0.36, -0.06, 0.1, red),
        b(lo(0.34, 0.46), hi(0.34, 0.46), tl + 0.36, tl + 0.48, -0.03, 0.07, shade(red, 1.25)),
      ]);
    }
    case 14: {
      const felt = rgb("#22262B");
      return [
        b(-0.95, 0.95, 0.56, 0.64, -0.95, 0.95, felt), b(-0.52, 0.52, 0.64, 1.38, -0.52, 0.52, felt),
        b(-0.555, 0.555, 0.68, 0.82, 0.52, 0.555, top), b(-0.555, 0.555, 0.68, 0.82, -0.555, -0.52, top),
        b(0.52, 0.555, 0.68, 0.82, -0.52, 0.52, top), b(-0.555, -0.52, 0.68, 0.82, -0.52, 0.52, top),
      ];
    }
    case 15: {
      const out: Part[] = [];
      for (let i = 0; i < 4; i++) out.push(b(-(0.46 - i * 0.11), 0.46 - i * 0.11, 0.56 + i * 0.2, 0.76 + i * 0.2, -(0.46 - i * 0.11), 0.46 - i * 0.11, i % 2 === 0 ? top : shade(top, 1.45)));
      out.push(b(-0.1, 0.1, 1.36, 1.56, -0.1, 0.1, gold));
      return out;
    }
    case 16: {
      const t = plateau(-0.45, 0.45, 0.1, 0.5), silver = rgb("#E8EEF5");
      return [
        b(-0.45, 0.45, t, t + 0.1, 0.1, 0.5, silver), b(-0.35, -0.23, t + 0.1, t + 0.28, 0.3, 0.4, silver),
        b(0.23, 0.35, t + 0.1, t + 0.28, 0.3, 0.4, silver), b(-0.1, 0.1, t + 0.1, t + 0.42, 0.3, 0.4, silver),
        b(-0.05, 0.05, t + 0.16, t + 0.28, 0.4, 0.43, rgb("#FF5C8A")),
      ];
    }
    case 18: {
      const m = shade(hair, 0.6);
      return [...both((a, c) => b(a, c, -0.14, -0.06, 0.56, 0.62, m), 0.02, 0.32), ...both((a, c) => b(a, c, -0.18, -0.1, 0.56, 0.62, m), 0.32, 0.4)];
    }
    case 25: {
      const felt = rgb("#1B1D22"), band = rgb("#6B6F78");
      return [
        b(-0.88, 0.88, 0.56, 0.64, -0.88, 0.88, felt), b(-0.58, 0.58, 0.64, 1.2, -0.58, 0.58, felt),
        b(-0.14, 0.14, 1.2, 1.25, -0.5, 0.5, shade(felt, 0.8)),
        b(-0.595, 0.595, 0.68, 0.84, 0.58, 0.595, band), b(-0.595, 0.595, 0.68, 0.84, -0.595, -0.58, band),
        b(0.58, 0.595, 0.68, 0.84, -0.58, 0.58, band), b(-0.595, -0.58, 0.68, 0.84, -0.58, 0.58, band),
      ];
    }
    case 27: {
      let back = -0.56;
      for (const q of hp) { if (py1(q) - hy < -1.2) continue; back = Math.min(back, pz0(q)); }
      const veil = rgb("#F8F5EE"), veilDk = shade(veil, 0.93), t = tAt(0.0, 0.3);
      return [
        b(-0.6, 0.6, t - 0.02, t + 0.08, -0.05, 0.12, veil),
        ...plus(0.0, 0.3, rgb("#FFFFFF"), gold),
        b(-0.7, 0.7, -1.75, 0.42, back - 0.12, back - 0.02, veil),
        b(-0.8, 0.8, -1.75, -1.2, back - 0.2, back - 0.12, veilDk),
        b(-0.74, -0.6, -1.4, 0.4, back - 0.02, 0.5, veilDk),
        b(0.6, 0.74, -1.4, 0.4, back - 0.02, 0.5, veilDk),
      ];
    }
    case 29: {
      let half = 0.57, front = 0.56, back = -0.56;
      for (const q of hp) {
        if (py1(q) - hy < 0.34 || py0(q) - hy > 0.52) continue;
        half = Math.max(half, Math.abs(px1(q)), Math.abs(px0(q))); front = Math.max(front, pz1(q)); back = Math.min(back, pz0(q));
      }
      const leaf = rgb("#4FA36B"), blooms = [rgb("#FF7EB6"), rgb("#FFFFFF"), rgb("#FFC857"), rgb("#B69CFF")];
      const t = 0.07, y0 = 0.38, y1 = 0.5;
      const out: Part[] = [
        b(-half - t, half + t, y0, y1, front, front + t, leaf), b(-half - t, half + t, y0, y1, back - t, back, leaf),
        b(half, half + t, y0, y1, back, front, leaf), b(-half - t, -half, y0, y1, back, front, leaf),
      ];
      for (let i = 0; i < 5; i++) {
        const x = -half + 0.1 + i * ((2 * half - 0.2) / 4);
        out.push(b(x - 0.09, x + 0.09, y0 - 0.04, y1 + 0.1, front + 0.02, front + t + 0.07, blooms[i % 4]));
      }
      for (const sd of [-1, 1]) out.push(b(sd > 0 ? half + 0.02 : -half - t - 0.07, sd > 0 ? half + t + 0.07 : -half - 0.02, y0 - 0.04, y1 + 0.1, -0.12, 0.06, blooms[sd > 0 ? 0 : 2]));
      return out;
    }
    default: return []; // scarf, backpack and wings are built with the body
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

/** Draw order, far to near. Blocks are axis aligned boxes, so for two that do not overlap there is a
 *  plane between them and whichever side the camera is on is in front. Exact, and it does not change
 *  as the figure turns. Overlapping blocks fall back to centre depth plus bias. */
function drawOrder(lo: V[], hi: V[], depth: number[], cam: V): number[] {
  const n = lo.length;
  const after: number[][] = Array.from({ length: n }, () => []);
  const indeg = new Array<number>(n).fill(0);
  const get = (v: V, k: number) => (k === 0 ? v.x : k === 1 ? v.y : v.z);
  const inside = (a: number, b: number) =>
    lo[a].x >= lo[b].x - 1e-6 && lo[a].y >= lo[b].y - 1e-6 && lo[a].z >= lo[b].z - 1e-6 &&
    hi[a].x <= hi[b].x + 1e-6 && hi[a].y <= hi[b].y + 1e-6 && hi[a].z <= hi[b].z + 1e-6;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let first = 0; // -1: i first, 1: j first
      if (inside(j, i)) first = 1; else if (inside(i, j)) first = -1;
      for (let k = 0; k < 3 && first === 0; k++) {
        const ihi = get(hi[i], k), jlo = get(lo[j], k), jhi = get(hi[j], k), ilo = get(lo[i], k), c = get(cam, k);
        if (ihi <= jlo) first = c > (ihi + jlo) / 2 ? -1 : 1;
        else if (jhi <= ilo) first = c > (jhi + ilo) / 2 ? 1 : -1;
      }
      if (first === 0) first = depth[i] <= depth[j] ? -1 : 1;
      if (first < 0) { after[i].push(j); indeg[j]++; } else { after[j].push(i); indeg[i]++; }
    }
  }
  const done = new Array<boolean>(n).fill(false);
  const out: number[] = [];
  for (let s = 0; s < n; s++) {
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || indeg[i] !== 0) continue;
      if (pick < 0 || depth[i] < depth[pick]) pick = i;
    }
    if (pick < 0) { // a cycle, possible only between overlapping blocks: break it
      for (let i = 0; i < n; i++) {
        if (done[i]) continue;
        if (pick < 0 || depth[i] < depth[pick]) pick = i;
      }
    }
    done[pick] = true; out.push(pick);
    for (const j of after[pick]) indeg[j]--;
  }
  return out;
}

/** Draws one character into a w x h box (CSS pixels) of an already scaled context. */
export function drawCharacter(ctx: CanvasRenderingContext2D, w: number, h: number, cfg: AvatarConfig, o: DrawOptions = {}): void {
  const { jump = 0, mouth = 0, arms = 0, rings = [], tilt = 0, yaw = -0.42, pitch = 0.1, crop = false, wide = false, shadow = true } = o;
  const parts = build(cfg, arms);
  const hy = jump * 0.55;

  let highest = 0;
  for (const p of parts) highest = Math.max(highest, py1(p));
  let scale: number, focusY: number;
  const [fw, fh] = o.fit ?? [w, h];
  if (crop) {
    // Zoom out just enough that tall hats and ears are never cut off.
    const bottom = wide ? 1.75 : 3.43;
    const span = Math.max(wide ? 3.9 : 2.25, highest + 0.25 - bottom);
    scale = Math.min(fw, fh) / span; focusY = bottom + span / 2;
  } else {
    const span = Math.max(6.9, highest + 0.55);
    scale = Math.min(fh / span, fw / 4.5); focusY = -0.6 + span / 2;
  }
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
  const spin = (p: V, pivot: V, rz: number): V => {
    const o2 = sub(p, pivot), cz = Math.cos(rz), s = Math.sin(rz);
    return add(v3(o2.x * cz - o2.y * s, o2.x * s + o2.y * cz, o2.z), pivot);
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

  // Where the camera sits in model space, for exact block ordering.
  const camY = CAMERA * sp + focusY, camZ = CAMERA * cp;
  const camX0 = -camZ * sy, camZr = camZ * cyw;
  const cam3 = v3(camX0 * ct + camY * st, -camX0 * st + camY * ct - hy, camZr);

  const drawn: { part: Part; v: V[]; depth: number }[] = [];
  const los: V[] = [], his: V[] = [];
  for (const pt of parts) {
    const hx = pt.s.x / 2, hyy = pt.s.y / 2, hz = pt.s.z / 2;
    const v: V[] = [];
    let lo = v3(1e9, 1e9, 1e9), hi = v3(-1e9, -1e9, -1e9);
    for (let i = 0; i < 8; i++) {
      let p = v3(pt.c.x + (i & 1 ? hx : -hx), pt.c.y + (i & 2 ? hyy : -hyy), pt.c.z + (i & 4 ? hz : -hz));
      if (pt.pivot && pt.rz !== 0) p = spin(p, pt.pivot, pt.rz);
      lo = v3(Math.min(lo.x, p.x), Math.min(lo.y, p.y), Math.min(lo.z, p.z));
      hi = v3(Math.max(hi.x, p.x), Math.max(hi.y, p.y), Math.max(hi.z, p.z));
      v.push(world(p));
    }
    const centre = pt.pivot && pt.rz !== 0 ? spin(pt.c, pt.pivot, pt.rz) : pt.c;
    drawn.push({ part: pt, v, depth: world(centre).z + pt.bias });
    los.push(lo); his.push(hi);
  }
  const order = drawOrder(los, his, drawn.map((d) => d.depth), cam3);

  const light = v3(-0.45, 0.75, 0.5);
  const ln = Math.hypot(light.x, light.y, light.z);
  const cam = v3(0, 0, CAMERA);

  for (const di of order) {
    const d = drawn[di];
    const v = d.v;
    const center = v3((v[0].x + v[7].x) / 2, (v[0].y + v[7].y) / 2, (v[0].z + v[7].z) / 2);
    const faces: { idx: number[]; k: number; z: number; n: number }[] = [];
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
      faces.push({ idx, k: 0.66 + 0.4 * Math.min(1, Math.max(-0.4, dot)), z: fc.z, n: faces.length });
    }
    faces.sort((a, b) => a.z - b.z || a.n - b.n);
    for (const f of faces) {
      ctx.beginPath();
      f.idx.forEach((vi, i) => { const [x, y] = project(v[vi]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath();
      const col = css(shade(d.part.color, f.k), d.part.alpha);
      ctx.fillStyle = col; ctx.fill();
      // A hairline of the same colour hides seams between flush faces. Clear parts (lenses) skip it.
      if (d.part.alpha >= 0.99) { ctx.strokeStyle = col; ctx.lineWidth = scale * 0.022; ctx.lineJoin = "round"; ctx.stroke(); }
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
  const ellipse = (u: number, v: number, ru: number, rv: number, fill = ink) => {
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2;
      const [x, y] = at(u + Math.cos(t) * ru, v + Math.sin(t) * rv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  const curve = (u0: number, v0: number, u1: number, v1: number, bend: number, width: number, color = ink) => {
    const c = at((u0 + u1) / 2, (v0 + v1) / 2 + bend);
    const a = at(u0, v0), b = at(u1, v1);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.stroke();
  };
  const heart = (u: number, v: number) => {
    const pink = "#FF4F7B";
    ellipse(u - 0.035, v - 0.025, 0.04, 0.04, pink); ellipse(u + 0.035, v - 0.025, 0.04, 0.04, pink);
    const l = at(u - 0.072, v), r = at(u + 0.072, v), tip = at(u, v + 0.075);
    ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(tip[0], tip[1]); ctx.closePath();
    ctx.fillStyle = pink; ctx.fill();
  };
  const stroke = w * 0.045;
  const squint = 1 - 0.55 * talk;
  const f = cfg.face;
  const shiny = f === 4 || f === 5 || f === 7;
  const eyeRu = f === 7 ? 0.075 : shiny ? 0.062 : 0.05;
  const eyeRv = (f === 7 ? 0.135 : shiny ? 0.115 : f === 2 ? 0.065 : f === 10 ? 0.07 : 0.095) * squint;
  if (f === 3) {
    ellipse(0.3, 0.42, eyeRu, eyeRv);
    curve(0.62, 0.43, 0.78, 0.43, -0.07, stroke);
  } else if (f === 6) { // sleepy: closed, drooping eyes
    curve(0.2, 0.42, 0.4, 0.42, 0.1, stroke); curve(0.6, 0.42, 0.8, 0.42, 0.1, stroke);
  } else if (f === 9) {
    heart(0.3, 0.42); heart(0.7, 0.42);
  } else {
    ellipse(0.3, 0.42, eyeRu, eyeRv); ellipse(0.7, 0.42, eyeRu, eyeRv);
  }
  if (shiny) {
    ellipse(0.285, 0.39, 0.02, 0.035, "#fff"); ellipse(0.685, 0.39, 0.02, 0.035, "#fff");
    if (f === 7) { ellipse(0.32, 0.47, 0.014, 0.022, "#fff"); ellipse(0.72, 0.47, 0.014, 0.022, "#fff"); }
  }
  if (f === 10) { curve(0.18, 0.26, 0.4, 0.34, 0, stroke); curve(0.6, 0.34, 0.82, 0.26, 0, stroke); }
  if (f === 8) {
    const whisker = css(INK, 0.7);
    for (const dv of [-0.04, 0.04]) {
      curve(0.16, 0.62 + dv, 0.03, 0.6 + dv * 2, 0, w * 0.02, whisker);
      curve(0.84, 0.62 + dv, 0.97, 0.6 + dv * 2, 0, w * 0.02, whisker);
    }
  }
  if (f === 2) { curve(0.2, 0.29, 0.4, 0.26, 0, stroke); curve(0.6, 0.26, 0.8, 0.29, 0, stroke); }
  if (fem && f !== 3 && f !== 6 && f !== 9) { curve(0.22, 0.34, 0.17, 0.28, 0, w * 0.03); curve(0.78, 0.34, 0.83, 0.28, 0, w * 0.03); }
  if (f === 5 || f === 7) { ellipse(0.17, 0.62, 0.075, 0.05, "rgba(255,123,143,0.45)"); ellipse(0.83, 0.62, 0.075, 0.05, "rgba(255,123,143,0.45)"); }
  if (talk > 0.05) {
    const rv = 0.05 + 0.12 * talk;
    ellipse(0.5, 0.74, 0.14 + 0.05 * talk, rv);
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
    case 4: ellipse(0.5, 0.76, 0.06, 0.08); break;
    case 5: curve(0.42, 0.72, 0.58, 0.72, 0.06, stroke); break;
    case 6: ellipse(0.5, 0.75, 0.045, 0.055); break;
    case 8: curve(0.36, 0.71, 0.5, 0.71, 0.06, stroke); curve(0.5, 0.71, 0.64, 0.71, 0.06, stroke); break;
    case 10: curve(0.38, 0.76, 0.62, 0.76, -0.07, stroke); break;
    default: curve(0.34, 0.7, 0.66, 0.7, 0.14, stroke);
  }
}

/** Aspect used by the app's IdleBlockyCharacter: width = 0.72 x height. */
export const CHARACTER_ASPECT = 0.72;
