import Reveal from "./Reveal";
import Character from "../character/Character";
import { SAMPLE } from "../character/avatar";
import { useMedia } from "../motion/hooks";

const ROWS: [string, string][] = [
  ["Our little home", "A 3D room you furnish together, with 48 pieces to place. Pick from 13 moves for the two of you, from a hug to a high five."],
  ["Question of the day", "One question a day. The answers show once you have both replied."],
  ["Games", "Six to play together and four to play alone. Solo coins go into the purse you share."],
  ["Photos and countdowns", "A wall for your photos, and the days left to birthdays, anniversaries and the next time you meet."],
  ["The map", "See how far apart you are. Sharing stays off until you turn it on, and you only see people who share theirs too."],
];

/** What two connected people share beyond the button: the app's "Our space". */
export default function Space() {
  const phone = useMedia("(max-width: 60rem)");
  return (
    <section className="section" id="space" aria-labelledby="space-h">
      <div className="container space">
        <div className="space__text">
          <Reveal className="head">
            <h2 id="space-h">A space for the two of you</h2>
            <p className="lead">Every friend you connect with gets one.</p>
          </Reveal>
          <dl className="space__rows">
            {ROWS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
          </dl>
        </div>
        <div className="space__stage">
          <div className="scene space__scene">
            <Character config={SAMPLE.you} height={phone ? 240 : 380} animate interactive label="You" />
            <Character config={SAMPLE.ines} height={phone ? 240 : 380} animate interactive label="Ines" />
          </div>
          <p className="builder__hint">Tap either one for a wave.</p>
        </div>
      </div>
    </section>
  );
}
