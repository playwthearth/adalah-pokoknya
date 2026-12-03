import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { DUR, EASE_OUT } from "../lib/motion";

/** Below 640px the blur is dropped: a phone GPU pays for it on every scroll. */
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

  // With reduced motion render a plain div: a whileInView that never runs would
  // otherwise leave the passage at opacity 0.
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const plain = !canBlurReveal;

  const hidden = plain
    ? { opacity: 0, y: 0 }
    : { opacity: 0, y: distance, filter: "blur(6px)" };

  const visible = plain
    ? { opacity: 1, y: 0 }
    : { opacity: 1, y: 0, filter: "blur(0px)" };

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
