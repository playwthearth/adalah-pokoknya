import type { Transition } from "framer-motion";

/**
 * One motion grammar: every timing and curve comes from here. CSS cannot import
 * TypeScript, so `applyMotionTokens()` publishes them to `:root` as custom properties.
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

/** Looping decoration only: nothing becomes readable because of it. */
export const LOOPS = {
  sweep: 2.8,
  blink: 1.2,
  signal: 3.6,
  equalizer: 1.1,
  ambient: 18,
  bloom: 16,
  marquee: 46,
} as const;

/** Envelope cue timings in ms: flap, sheet rise, reader taking over. */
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
 * The four entrances the almanac actually uses, so a dialog, a drawer, a toast
 * and a room change all answer at the same tempo. Components name the beat
 * rather than re-deriving a duration and curve each time.
 */
export const ENTRY = {
  /** The app settling over the cover. */
  app: { duration: DUR.page, ease: EASE_OUT },
  /** A room changing, a sheet arriving. */
  room: { duration: DUR.room, ease: EASE_OUT },
  /** A panel rising into place. */
  sheet: { duration: DUR.room, ease: EASE_SOFT },
  /** A scrim, a dropdown, a toast: quick enough not to be waited on. */
  quick: { duration: DUR.quick, ease: EASE_SOFT },
  /** A card or row arriving a beat after its neighbours. */
  item: { duration: DUR.base, ease: EASE_SOFT },
} as const;

/** Items arrive a beat apart; the delay is capped so a long list never crawls. */
export function stagger(index: number, step = 0.045, ceiling = 0.36): number {
  return Math.min(ceiling, Math.max(0, index) * step);
}

/** One equalizer bar's offset, derived from the loop it belongs to. */
export function phase(index: number, count = 4): number {
  return stagger(index, LOOPS.equalizer / (count + 2), LOOPS.equalizer / 2);
}

const cssSeconds = (seconds: number) => `${seconds}s`;
const cssCurve = (curve: readonly number[]) => `cubic-bezier(${curve.join(", ")})`;

/** Every motion value the stylesheet may use; pushed to `:root` at boot. */
export const MOTION_CSS_VARS = {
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
  "--dur-marquee": cssSeconds(LOOPS.marquee),
  "--ease-out-expo": cssCurve(EASE_OUT),
  "--ease-soft": cssCurve(EASE_SOFT),
} satisfies Record<string, string>;

/** Publish the grammar to the stylesheet. Idempotent; safe to call twice. */
export function applyMotionTokens(root: HTMLElement = document.documentElement): void {
  for (const [name, value] of Object.entries(MOTION_CSS_VARS)) {
    root.style.setProperty(name, value);
  }
}
