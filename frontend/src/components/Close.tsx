import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { animate, stagger } from "animejs";
import type { Release } from "../api";
import { prefersReducedMotion } from "../motion/hooks";
import Reveal from "./Reveal";
import Facts from "./Facts";
import Character from "../character/Character";
import { SAMPLE } from "../character/avatar";

export default function Close({ release }: { release: Release }) {
  const cast = useRef<HTMLDivElement>(null);
  const seen = useInView(cast, { once: true, margin: "0px 0px -15% 0px" });
  const [armed] = useState(() => !prefersReducedMotion());
  const [played, setPlayed] = useState(!armed);
  useEffect(() => {
    if (!seen || !armed || !cast.current) return;
    // Anime.js: the three characters pop up from below, one after another.
    animate(cast.current.querySelectorAll("canvas"), { translateY: [90, 0], opacity: [0, 1], delay: stagger(150), duration: 850, ease: "outBack" });
    setPlayed(true);
  }, [seen, armed]);

  return (
    <section className="band close" id="download" aria-labelledby="close-h">
      <div className="container close__grid">
        <Reveal className="close__text">
          <h2 id="close-h">Get HUSS on your phone.</h2>
          <div className="card">
            <Facts release={release} platform={false} />
            <a className="btn btn--primary" href={release.apk_url}>Download the APK</a>
            <a className="card__link" href={release.notes_url}>Release notes</a>
          </div>
        </Reveal>
        <div className={`cast${played ? "" : " cast--wait"}`} ref={cast} data-slot="cast" data-kind="product" data-alt="Three HUSS characters">
          <Character config={SAMPLE.ines} height={300} shadow yaw={0.4} label="Ines" />
          <Character config={SAMPLE.sam} height={360} shadow yaw={-0.1} label="Sam" />
          <Character config={SAMPLE.theo} height={300} shadow yaw={-0.45} label="Theo" />
        </div>
      </div>
    </section>
  );
}
