import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { TYPE_MS } from "../lib/motion";

interface TypingTextProps {
  text: string;
  className?: string;
  /** Milliseconds per character. */
  speed?: number;
  /** Delay before typing starts, in milliseconds. */
  delay?: number;
  showCaret?: boolean;
}

export function TypingText({
  text,
  className,
  speed = TYPE_MS.step,
  delay = 0,
  showCaret = true,
}: TypingTextProps) {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;

    let index = 0;
    let interval: number | undefined;

    const start = window.setTimeout(() => {
      setCount(0);
      interval = window.setInterval(() => {
        index += 1;
        setCount(index);
        if (index >= text.length && interval) window.clearInterval(interval);
      }, speed);
    }, delay);

    return () => {
      window.clearTimeout(start);
      if (interval) window.clearInterval(interval);
    };
  }, [text, speed, delay, reduceMotion]);

  const displayCount = reduceMotion ? text.length : count;
  const complete = displayCount >= text.length;

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, displayCount)}
        {!complete && showCaret && <span className="caret" />}
      </span>
    </span>
  );
}
