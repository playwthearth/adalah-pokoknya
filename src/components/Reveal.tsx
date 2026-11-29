import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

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
  const plain = reduceMotion || !canBlurReveal;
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
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
