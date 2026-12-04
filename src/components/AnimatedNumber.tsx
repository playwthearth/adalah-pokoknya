import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect } from "react";
import { DUR, EASE_OUT } from "../lib/motion";

interface AnimatedNumberProps {
  value: number;
  className?: string;
  /** Digits to pad with a leading zero, as the clock faces do. */
  pad?: number;
}

/**
 * The count is the only movement in this world that carries a fact: it lands on
 * the real number, never a placeholder. Reduced motion renders the value plain.
 */
export function AnimatedNumber({ value, className, pad = 0 }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(reduceMotion ? value : 0);

  const text = useTransform(count, (latest) =>
    String(Math.round(latest)).padStart(pad, "0"),
  );

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);

      return;
    }

    const controls = animate(count, value, { duration: DUR.counter, ease: EASE_OUT });

    return () => controls.stop();
  }, [count, reduceMotion, value]);

  return <motion.span className={className}>{text}</motion.span>;
}
