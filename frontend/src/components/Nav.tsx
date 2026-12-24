import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import type { Release } from "../api";
import { useMedia, useScrollSpy } from "../motion/hooks";

const LINKS = [
  ["moments", "Moments"],
  ["character", "Character"],
  ["world", "World"],
  ["space", "Our space"],
  ["extras", "Extras"],
  ["needs", "Needs"],
] as const;
const IDS = ["top", ...LINKS.map(([id]) => id), "download"];

export default function Nav({ release }: { release: Release }) {
  const reduce = useReducedMotion();
  const compact = useMedia("(max-width: 60rem)");
  const active = useScrollSpy(IDS);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const { scrollYProgress, scrollY } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  useEffect(() => scrollY.on("change", (y) => setScrolled(y > 12)), [scrollY]);

  // The menu only exists on small screens: close it if the window grows.
  useEffect(() => { if (!compact) setOpen(false); }, [compact]);

  // While the menu is open: lock page scroll, close on Escape, keep focus inside, hand focus back after.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab") return;
      const items = [toggle.current, ...Array.from(sheet.current?.querySelectorAll<HTMLElement>("a, button") ?? [])].filter(Boolean) as HTMLElement[];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { root.style.overflow = prev; document.removeEventListener("keydown", onKey); toggle.current?.focus({ preventScroll: true }); };
  }, [open]);

  const onLinkKey = (e: KeyboardEvent) => { if (e.key === " ") (e.target as HTMLElement).click(); };

  return (
    <header className={`nav${scrolled ? " nav--scrolled" : ""}`}>
      <div className="container nav__bar">
        <a className="nav__brand" href="#top" aria-label="HUSS, back to the top">
          <img src="/huss-icon.png" width="36" height="36" alt="" />
          <span>HUSS</span>
        </a>

        <nav className="nav__links" aria-label="Page">
          <LayoutGroup id="nav">
            {LINKS.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onKeyDown={onLinkKey}>
                {active === id && (
                  <motion.span className="nav__pill" layoutId="nav-pill" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="nav__label">{label}</span>
              </a>
            ))}
          </LayoutGroup>
        </nav>

        <motion.a className="btn btn--quiet nav__cta" href={release.apk_url} whileTap={reduce ? undefined : { scale: 0.96 }}>
          Download
        </motion.a>

        <button ref={toggle} type="button" className="nav__toggle" aria-expanded={open} aria-controls="nav-sheet" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
          <motion.span animate={open ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} transition={{ duration: reduce ? 0 : 0.22 }} />
          <motion.span animate={open ? { opacity: 0, scaleX: 0.4 } : { opacity: 1, scaleX: 1 }} transition={{ duration: reduce ? 0 : 0.15 }} />
          <motion.span animate={open ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} transition={{ duration: reduce ? 0 : 0.22 }} />
        </button>
      </div>

      <motion.span className="nav__progress" style={{ scaleX: reduce ? scrollYProgress : progress }} aria-hidden="true" />

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="nav__scrim" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }} />
            <motion.div
              ref={sheet} id="nav-sheet" className="nav__sheet" role="dialog" aria-modal="true" aria-label="Menu"
              initial={{ opacity: 0, y: reduce ? 0 : -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -14 }}
              transition={{ duration: reduce ? 0 : 0.26, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.ul
                className="nav__sheetlist"
                initial="hidden" animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.06, delayChildren: 0.05 } } }}
              >
                {LINKS.map(([id, label]) => (
                  <motion.li key={id} variants={{ hidden: { opacity: 0, x: reduce ? 0 : -16 }, show: { opacity: 1, x: 0 } }}>
                    <a href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => setOpen(false)}>{label}</a>
                  </motion.li>
                ))}
              </motion.ul>
              <a className="btn btn--primary nav__sheetcta" href={release.apk_url} onClick={() => setOpen(false)}>Download the APK</a>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
