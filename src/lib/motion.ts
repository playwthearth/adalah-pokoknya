import type { Transition } from "framer-motion";

/**
 * One motion grammar for the whole almanac.
 *
 * The rooms had grown a dozen hand-picked durations and three different ways of
 * writing the same easing curve, so two panels opened at slightly different
 * speeds and a third used the browser default. Every timing now comes from here:
 * a quick answer to a finger, a room change, and the slower settle of a printed
 * sheet. Nothing here invents a new feel — it only makes the existing one agree
 * with itself.
 *
 * CSS cannot import TypeScript, so the same values are applied to `:root` as
 * custom properties by `applyMotionTokens()` (called once in `main.tsx`). The
 * stylesheet only ever reads `var(--dur-*)` / `var(--ease-*)`; no number is
 * written twice.
 */

/** The paper settling: decelerates hard, so nothing appears to bounce. */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** The gentler version, for surfaces that open rather than arrive. */
export const EASE_SOFT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DUR = {
  /** A control answering a press. */
  quick: 0.18,
  /** A hover, a toast, an underline drawing itself. */
  base: 0.28,
  /** A whole room changing, a dialog settling. */
  room: 0.45,
  /** The app mounting over the cover, the cover itself arriving. */
  page: 0.6,
  /** The landing sheet coming to rest. */
  settle: 0.62,
  /** A passage revealed as it is scrolled into view. */
  reveal: 0.9,
  /** The beat before a rule starts drawing across the spread. */
  drawDelay: 0.2,
  /** A figure counting up to its value. */
  counter: 1.1,
} as const;

/**
 * Looping decoration — the equalizer, the record, the ambient drift. These are
 * never load-bearing: nothing opens, closes or becomes readable because of
 * them, which is why reduced motion can stop them outright.
 */
export const LOOPS = {
  sweep: 2.8,
  blink: 1.2,
  signal: 3.6,
  equalizer: 1.1,
  ambient: 18,
  bloom: 16,
  petal: 26,
  spark: 14,
  marquee: 46,
} as const;

/**
 * The opening envelope's beat, in milliseconds. It sequences state rather than
 * CSS, so it lives beside the durations it is derived from: a flap at a touch,
 * the sheet rising after it, the reader taking over when both are done.
 */
export const INTRO_MS = { flap: 160, rise: 640, done: 1500 } as const;

/** Typing cadence, in milliseconds. */
export const TYPE_MS = { step: 32 } as const;

/** The room swap in App: a short lift and a fade, never a cross-dissolve. */
export const roomChange = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DUR.room, ease: EASE_OUT },
} as const;

/** A dialog's own panel: it rises into place, the page underneath holds still. */
export const panelRise: Transition = { duration: DUR.room, ease: EASE_SOFT };

/**
 * The printed sequence. List items arrive a beat after the one above them, but
 * the delay is capped: a long archive should not make the last card wait.
 */
export function stagger(index: number, step = 0.045, ceiling = 0.36): number {
  return Math.min(ceiling, Math.max(0, index) * step);
}

/**
 * The offset for one bar in a row of equalizer marks, in seconds. Derived from
 * the loop it belongs to, so no component has to carry a phase of its own.
 */
export function phase(index: number, count = 4): number {
  return stagger(index, LOOPS.equalizer / (count + 2), LOOPS.equalizer / 2);
}

const cssSeconds = (seconds: number) => `${seconds}s`;
const cssCurve = (curve: readonly number[]) => `cubic-bezier(${curve.join(", ")})`;

/**
 * Every motion value the stylesheet is allowed to use. Written here and pushed
 * to `:root` at boot, so `globals.css` never carries a timing of its own.
 */
export const MOTION_CSS_VARS: Record<string, string> = {
  "--dur-quick": cssSeconds(DUR.quick),
  "--dur-base": cssSeconds(DUR.base),
  "--dur-room": cssSeconds(DUR.room),
  "--dur-page": cssSeconds(DUR.page),
  "--dur-settle": cssSeconds(DUR.settle),
  "--dur-reveal": cssSeconds(DUR.reveal),
  "--delay-draw": cssSeconds(DUR.drawDelay),
  "--dur-sweep": cssSeconds(LOOPS.sweep),
  "--dur-blink": cssSeconds(LOOPS.blink),
  "--dur-signal": cssSeconds(LOOPS.signal),
  "--dur-equalizer": cssSeconds(LOOPS.equalizer),
  "--dur-ambient": cssSeconds(LOOPS.ambient),
  "--dur-bloom": cssSeconds(LOOPS.bloom),
  "--dur-petal": cssSeconds(LOOPS.petal),
  "--dur-spark": cssSeconds(LOOPS.spark),
  "--dur-marquee": cssSeconds(LOOPS.marquee),
  "--ease-out-expo": cssCurve(EASE_OUT),
  "--ease-soft": cssCurve(EASE_SOFT),
};

/** Publish the grammar to the stylesheet. Idempotent; safe to call twice. */
export function applyMotionTokens(root: HTMLElement = document.documentElement): void {
  for (const [name, value] of Object.entries(MOTION_CSS_VARS)) {
    root.style.setProperty(name, value);
  }
}
