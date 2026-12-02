import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { DUR, EASE_OUT } from "../lib/motion";

/**
 * A viewport-sized blur is the one thing a phone GPU resents on every scroll, so
 * a narrow screen keeps the fade and the lift and drops the filter. Read once,
 * like the page transition: an entrance does not need to re-decide its shape
 * when a window is dragged about mid-scroll.
 */
const canBlurReveal =
  typeof window !== "undefined" && !window.matchMedia("(max-width: 639px)").matches;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  /** Animate on mount instead of when scrolled into view. */
  immediate?: boolean;
}

export function Reveal({
  children,
  className,
  delay = 0,
  distance = 18,
  immediate = false,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  // With reduced motion the entrance is not merely shortened — it does not
  // exist. Rendering a plain div is the only way to be certain the content is
  // present: a shortened framer animation can still be interrupted, and a
  // `whileInView` that never runs would leave the passage at opacity 0.
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const plain = !canBlurReveal;
  const hidden = {
    opacity: 0,
    y: plain ? 0 : distance,
    ...(plain ? {} : { filter: "blur(6px)" }),
  };
  const visible = { opacity: 1, y: 0, ...(plain ? {} : { filter: "blur(0px)" }) };

  return (
    <motion.div
      className={className}
      initial={hidden}
      animate={immediate ? visible : undefined}
      whileInView={immediate ? undefined : visible}
      viewport={immediate ? undefined : { once: true, amount: 0.15 }}
      transition={{ duration: DUR.reveal, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
