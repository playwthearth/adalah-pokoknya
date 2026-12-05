import type { Transition, Variants } from "framer-motion";

/**
 * One motion grammar: every timing, curve and spring comes from here. CSS
 * cannot import TypeScript, so `applyMotionTokens()` publishes the timings to
 * `:root` as custom properties.
 *
 * Two kinds of movement, kept apart on purpose:
 * - `EFFECTS` time a change a surface makes: a hover, a fade, a row arriving.
 * - `SPRING` carries a change the page makes to its own layout: a room swap,
 *   the reader arriving from its card, the travelling nav pill.
 *
 * Components name the effect they want; they never compose a duration and a
 * curve themselves. That is what keeps one beat from drifting out of the
 * others when the design changes.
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

/**
 * The physical half of the grammar. Stiffness is high enough that a surface
 * feels set down rather than dragged, damping high enough that it lands
 * without a bounce — the almanac never wobbles.
 */
export const SPRING = {
  /** A room being set down: the largest move in the app. */
  room: { type: "spring", stiffness: 190, damping: 26, mass: 0.9 } satisfies Transition,
  /** A sheet or a reader arriving: a little quicker, a little firmer. */
  sheet: { type: "spring", stiffness: 220, damping: 30, mass: 0.9 } satisfies Transition,
  /** The nav pill travelling between rooms: small, so it may be crisp. */
  pill: { type: "spring", stiffness: 380, damping: 34, mass: 0.6 } satisfies Transition,
};

/**
 * One effect, one name. Reach for these instead of writing a duration and a
 * curve at the call site.
 */
export const EFFECTS = {
  /** The app settling over the cover. */
  app: { duration: DUR.page, ease: EASE_OUT },
  /** A screen-sized surface opening (a gate, a page). */
  page: { duration: DUR.page, ease: EASE_SOFT },
  /** The copy under a list, arriving a beat after the list itself. */
  pageDelayed: { duration: DUR.page, ease: EASE_SOFT, delay: DUR.base },
  /** A card, a toast or a row arriving a beat after its neighbours. */
  item: { duration: DUR.base, ease: EASE_SOFT },
  /** A list re-sorting itself under the pointer: out, not soft. */
  list: { duration: DUR.base, ease: EASE_OUT },
  /** A press, a scrim, anything quick enough not to be waited on. */
  quick: { duration: DUR.quick, ease: EASE_SOFT },
  /** A passage revealed as it is scrolled into view. */
  reveal: { duration: DUR.reveal, ease: EASE_OUT },
  /** A figure counting up to its value. */
  counter: { duration: DUR.counter, ease: EASE_OUT },
  /** A sheet or reader arriving on its spring. */
  sheet: SPRING.sheet,
  /** The travelling nav pill. */
  pill: SPRING.pill,
} satisfies Record<string, Transition>;

/** A room being set down: the spring carries the offset, the fade stays quick. */
const ROOM_ENTER: Transition = {
  y: SPRING.room,
  x: SPRING.room,
  opacity: { duration: DUR.quick, ease: EASE_OUT },
};

/** The sheet lifting away is a departure, not an arrival: no spring, no wait. */
const ROOM_LEAVE: Transition = {
  duration: DUR.quick,
  ease: EASE_OUT,
};

/** Which way a room swap turns, and whether the reader wants movement. */
export interface RoomSwap {
  direction: number;
  reduced: boolean;
}

/**
 * The room swap: a bound volume turning one leaf. The archive has a reading
 * direction — going forward through the rooms, the next sheet is set down from
 * the right and the one you were on lifts away to the left; going back mirrors
 * both. `direction` is +1 forward and -1 back, and both sheets receive the same
 * value, so the pair turns one way instead of crossing through itself.
 *
 * With reduced motion the offsets are left out of the variants altogether, not
 * just collapsed: a transform that appears for one frame before snapping is
 * still a movement. What remains is a short crossfade, so the room changes
 * visibly without anything travelling.
 */
export const roomChange: Variants = {
  enter: ({ direction, reduced }: RoomSwap) =>
    reduced ? { opacity: 0 } : { opacity: 0, y: 14, x: direction * 22 },
  center: { opacity: 1, y: 0, x: 0, transition: ROOM_ENTER },
  leave: ({ direction, reduced }: RoomSwap) =>
    reduced
      ? { opacity: 0, transition: ROOM_LEAVE }
      : { opacity: 0, y: -10, x: direction * -18, transition: ROOM_LEAVE },
};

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
