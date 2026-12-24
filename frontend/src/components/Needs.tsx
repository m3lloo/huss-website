const ROWS: [string, string][] = [
  ["Android", "Download the APK, then allow “install unknown apps” once."],
  ["iPhone", "Not yet."],
  ["A friend", "Swap HUSS codes. Keep both phones on the same version to watch films together."],
  ["Sound", "Silent mode and Do Not Disturb are respected. HUSSes that arrive while the app is closed are added up for when you open it."],
];

import { motion, useReducedMotion } from "motion/react";
import Reveal from "./Reveal";

export default function Needs() {
  const reduce = useReducedMotion();
  return (
    <section className="section" id="needs" aria-labelledby="needs-h">
      <div className="container needs">
        <Reveal className="head">
          <h2 id="needs-h">What it needs</h2>
        </Reveal>
        <dl className="rows">
          {ROWS.map(([t, d], i) => (
            <motion.div className="rows__item" key={t}
              initial={reduce ? false : { opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}
