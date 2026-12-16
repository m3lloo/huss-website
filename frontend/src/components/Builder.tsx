import { useState } from "react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useMedia } from "../motion/hooks";
import Reveal from "./Reveal";
import Character from "../character/Character";
import {
  type AvatarConfig, DEFAULT_AVATAR, ACCESSORY_SLOTS, toggleAccessory, asBride, asGroom, wears, SAMPLE, BODIES, FACES, HAIR_STYLES, ACCESSORIES, TOPS, BOTTOMS, SHOES,
  SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS,
} from "../character/avatar";

type Key = Exclude<keyof AvatarConfig, "accessories">;
const NAMED: { key: Key; label: string; names: string[] }[] = [
  { key: "body", label: "Body", names: BODIES },
  { key: "face", label: "Face", names: FACES },
  { key: "hair", label: "Hair", names: HAIR_STYLES },
  { key: "top", label: "Top", names: TOPS },
  { key: "bottom", label: "Bottom", names: BOTTOMS },
  { key: "shoes", label: "Shoes", names: SHOES },
];
const COLOURS: { key: Key; label: string; colors: string[] }[] = [
  { key: "skin", label: "Skin", colors: SKIN_TONES },
  { key: "hairColor", label: "Hair colour", colors: HAIR_COLORS },
  { key: "shirt", label: "Top colour", colors: SHIRT_COLORS },
  { key: "pants", label: "Bottom colour", colors: PANTS_COLORS },
];

const rand = (n: number) => Math.floor(Math.random() * n);

export default function Builder() {
  const [cfg, setCfg] = useState<AvatarConfig>(SAMPLE.you);
  const reduce = useReducedMotion();
  const phone = useMedia("(max-width: 60rem)");
  const [figure, bump] = useAnimate();
  // A small springy pop each time a part changes, so every tap feels answered.
  const pop = () => { if (!reduce) bump(figure.current, { scale: [1, 1.05, 1], y: [0, -8, 0] }, { duration: 0.4, ease: [0.16, 1, 0.3, 1] }); };
  const set = (key: Key, v: number) => { setCfg((c) => ({ ...c, [key]: v })); pop(); };
  const randomise = () => { pop(); setCfg({
    skin: rand(SKIN_TONES.length), hair: rand(HAIR_STYLES.length), hairColor: rand(HAIR_COLORS.length), shirt: rand(SHIRT_COLORS.length),
    pants: rand(PANTS_COLORS.length),
    accessories: ACCESSORY_SLOTS.reduce((m, slot) => (rand(3) === 0 ? m | (1 << slot[rand(slot.length)]) : m), 0), body: rand(BODIES.length), face: rand(FACES.length),
    top: rand(TOPS.length), bottom: rand(BOTTOMS.length), shoes: rand(SHOES.length),
  }); };

  return (
    <section className="section" id="character" aria-labelledby="builder-h">
      <div className="container builder">
        <div className="builder__stage">
          <div className="builder__figure" ref={figure}>
            <Character config={cfg} height={phone ? 230 : 440} animate interactive label="Your HUSS character. Drag sideways to turn it." />
          </div>
          <p className="builder__hint">Drag to turn it round.</p>
        </div>
        <div className="builder__panel">
          <Reveal className="head">
            <h2 id="builder-h">Build your blocky character</h2>
            <p className="lead">The same parts and colours as the app. It stands above your button.</p>
          </Reveal>
          <div className="builder__groups">
            {NAMED.map((g) => (
              <fieldset className="opt" key={g.key}>
                <legend>{g.label}</legend>
                <div className="opt__row">
                  {g.names.map((n, i) => (
                    <label key={n} className="pill">
                      <input type="radio" name={g.key} checked={cfg[g.key] === i} onChange={() => set(g.key, i)} />
                      <motion.span whileTap={reduce ? undefined : { scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>{n}</motion.span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <fieldset className="opt">
              <legend>Accessories (wear several)</legend>
              <div className="opt__row">
                <label className="pill">
                  <input type="checkbox" checked={cfg.accessories === 0} onChange={() => { setCfg((c) => toggleAccessory(c, 0)); pop(); }} />
                  <motion.span whileTap={reduce ? undefined : { scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>None</motion.span>
                </label>
                {ACCESSORIES.slice(1).map((n, i) => (
                  <label key={n} className="pill">
                    <input type="checkbox" checked={wears(cfg, i + 1)} onChange={() => { setCfg((c) => toggleAccessory(c, i + 1)); pop(); }} />
                    <motion.span whileTap={reduce ? undefined : { scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>{n}</motion.span>
                  </label>
                ))}
              </div>
            </fieldset>
            {COLOURS.map((g) => (
              <fieldset className="opt" key={g.key}>
                <legend>{g.label}</legend>
                <div className="opt__row">
                  {g.colors.map((c, i) => (
                    <motion.label key={c} className="dot" style={{ ["--c" as string]: c }} whileTap={reduce ? undefined : { scale: 0.85 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
                      <input type="radio" name={g.key} checked={cfg[g.key] === i} onChange={() => set(g.key, i)} />
                      <span className="visually-hidden">{`${g.label} ${i + 1}`}</span>
                    </motion.label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="actions">
            <button type="button" className="btn btn--quiet" onClick={() => { setCfg(asBride); pop(); }}>Bride</button>
            <button type="button" className="btn btn--quiet" onClick={() => { setCfg(asGroom); pop(); }}>Groom</button>
            <button type="button" className="btn" onClick={randomise}>Surprise me</button>
            <button type="button" className="btn btn--quiet" onClick={() => setCfg(DEFAULT_AVATAR)}>Reset</button>
          </div>
        </div>
      </div>
    </section>
  );
}
