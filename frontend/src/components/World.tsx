import { useState } from "react";
import Reveal from "./Reveal";
import Tabs from "./Tabs";

/* The pictures are the app's own world and films, drawn by its own painters (see tools/world_shots.py). */
const PLACES = [
  { id: "home", tab: "Our home", title: "Two floors, all yours",
    line: "Cook one of nine recipes, read in the library or water the garden. When your partner is offline they are asleep in the bedroom, and you can tuck them in.",
    alt: "You and Ines high five in the kitchen of the house, with the oven on" },
  { id: "town", tab: "Main Street", title: "Everything is a walk away",
    line: "The park, the shops and your own front door. A map shows every place and where you both are.",
    alt: "You and Ines in the park, with the house, Hiromitsu and the HUSS Mall across the road" },
  { id: "cafe", tab: "Sunny Cafe", title: "Your usual table",
    line: "Order for two and sit down together. The cafe has its own music, and so do the other places.",
    alt: "You and Ines wave inside the cafe, with the barista behind the counter" },
  { id: "hiromitsu", tab: "Hiromitsu", title: "Dinner on the tatami",
    line: "A Japanese restaurant with a sushi counter, low tables and a koi pond.",
    alt: "You and Ines between the low tables of the restaurant, under red lanterns" },
  { id: "mall", tab: "HUSS Mall", title: "Shops, arcade and a photobooth",
    line: "Pick matching outfits, play the claw machine, then squeeze into the photobooth. Eleven poses, and a strip you can save or share.",
    alt: "You and Ines cheer by the fountain in the mall" },
  { id: "beach", tab: "Sunset Beach", title: "Stay until the sun goes down",
    line: "A pier, a lighthouse, a campfire and swings. The sun really does sink over the water.",
    alt: "You and Ines on the sand at sunset, next to a campfire, with sailing boats behind them" },
  { id: "fair", tab: "Starlight Fair", title: "Up on the giant wheel",
    line: "Twelve cabins, a carousel, prize games and a balloon stall.",
    alt: "You and Ines cheer at night under the giant wheel" },
];

const FILMS = [
  { id: "star", title: "The Last Star", kind: "Thriller, 11 minutes", line: "The stars are disappearing, and a man in grey is taking them." },
  { id: "sea", title: "Something for the Sea", kind: "Drama, 11 minutes", line: "Two lonely people write to each other in a bottle." },
  { id: "bolt", title: "Bolt", kind: "Mild horror, 11 minutes", line: "They built a robot around a warm metal heart. Now something knocks at night." },
  { id: "moon", title: "Jump Then Fall", kind: "Love story, 47 minutes", line: "Told as a poem. It only plays while you are both in the cinema." },
];

/** The app's "Our little world": the places the two characters can go, and what is on at the cinema. */
export default function World() {
  const [active, setActive] = useState(0);
  const p = PLACES[active];
  return (
    <section className="section" id="world" aria-labelledby="world-h">
      <div className="container">
        <Reveal className="head">
          <h2 id="world-h">A little world for two</h2>
          <p className="lead">Walk it together in 3D, from your own kitchen to the top of the wheel.</p>
        </Reveal>
        <Tabs id="world" label="Places" tabs={PLACES} active={active} onChange={setActive} panel="world-panel" />
        <div className="world" role="tabpanel" id="world-panel" aria-labelledby={`tab-${p.id}`}>
          <div className="world__stage">
            {PLACES.map((x, i) => (
              <img key={x.id} className={i === active ? "world__img world__img--on" : "world__img"} src={`/world/${x.id}-1280.webp`}
                srcSet={`/world/${x.id}-720.webp 720w, /world/${x.id}-1280.webp 1280w`} sizes="(max-width: 60rem) 100vw, 62vw"
                width="1280" height="720" loading="lazy" decoding="async" alt={x.alt} aria-hidden={i !== active} />
            ))}
          </div>
          <div className="world__text">
            <h3>{p.title}</h3>
            <p>{p.line}</p>
          </div>
        </div>
        <div className="films">
          <Reveal className="films__head">
            <h3>Four films, starring your characters</h3>
            <p>The cinema is upstairs in the mall. One ticket lets you both in, and you see the same showing on both phones.</p>
          </Reveal>
          <ul className="films__list">
            {FILMS.map((f) => (
              <li key={f.id} className="film">
                <img src={`/world/film-${f.id}-800.webp`} srcSet={`/world/film-${f.id}-480.webp 480w, /world/film-${f.id}-800.webp 800w`}
                  sizes="(max-width: 40rem) 40vw, (max-width: 60rem) 45vw, 22vw" width="800" height="450" loading="lazy" decoding="async" alt={`A scene from ${f.title}`} />
                <div>
                  <h4>{f.title}</h4>
                  <p className="film__kind">{f.kind}</p>
                  <p className="film__line">{f.line}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
