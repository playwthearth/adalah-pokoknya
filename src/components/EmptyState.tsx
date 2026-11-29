import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Blossom } from "./Marks";

interface EmptyStateProps {
  title: string;
  hint?: string;
  /** A button or link offered right where the empty page is. */
  action?: ReactNode;
}

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="identity id-shared id-sheet relative flex flex-col items-center justify-center overflow-hidden px-6 py-14 text-center sm:py-16"
    >
      {/* A faint rule of ledger paper behind the blossom. */}
      <span
        aria-hidden="true"
        className="grid-paper pointer-events-none absolute inset-0 opacity-[0.45]"
      />

      <span aria-hidden="true" className="relative mb-5 flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-rose/35" />
        <span className="absolute inset-[7px] rounded-full border border-periwinkle/70" />
        <Blossom className="bloom-in relative h-5 w-5 text-plum" />
      </span>

      <p className="relative font-display text-xl italic leading-snug text-navy sm:text-[1.35rem]">
        {title}
      </p>
      {hint && (
        <p className="relative mt-2.5 max-w-sm text-[13px] leading-relaxed text-muted-strong">
          {hint}
        </p>
      )}
      {action && <div className="relative mt-6 flex justify-center">{action}</div>}
    </motion.div>
  );
}
