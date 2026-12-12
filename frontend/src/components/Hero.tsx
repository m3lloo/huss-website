import { motion, useReducedMotion } from "motion/react";
import type { Release } from "../api";
import HussHome from "./HussHome";
import Facts from "./Facts";

const WORDS = ["Make", "some", "noise."];
const EASE = [0.16, 1, 0.3, 1] as const;

export default function Hero({ release }: { release: Release }) {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: EASE, delay },
  } as const);

  return (
    <section className="hero" id="top">
      <div className="container hero__grid">
        <div className="hero__text">
          <h1 aria-label="Make some noise.">
            {WORDS.map((w, i) => (
              <motion.span key={w} className="hero__word" aria-hidden="true" {...rise(0.05 + i * 0.1)}>{w}</motion.span>
            ))}
          </h1>
          <motion.p className="lead" {...rise(0.4)}>Press the big button and your friend’s phone goes HUSS HUSS HUSS.</motion.p>
          <motion.div className="actions" {...rise(0.5)}>
            <motion.a className="btn btn--primary" href={release.apk_url} whileTap={reduce ? undefined : { scale: 0.97 }}>Download the APK</motion.a>
            <motion.a className="btn" href="#moments" whileTap={reduce ? undefined : { scale: 0.97 }}>How it works</motion.a>
          </motion.div>
          <motion.div {...rise(0.6)}><Facts release={release} /></motion.div>
        </div>
        <motion.div
          className="hero__visual" data-slot="home" data-kind="product" data-alt="The HUSS home screen on a phone"
          initial={reduce ? false : { opacity: 0, y: 36, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
        >
          <HussHome />
        </motion.div>
      </div>
    </section>
  );
}
