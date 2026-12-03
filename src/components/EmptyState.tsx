import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  hint?: string;
  /** A button or link offered right where the empty page is. */
  action?: ReactNode;
  /** For a panel or dropdown: the same composition without its own sheet. */
  compact?: boolean;
}

export function EmptyState({ title, hint, action, compact = false }: EmptyStateProps) {
  return (
    <div className={compact ? "" : "surface px-6 py-10 sm:px-8 sm:py-12"}>
      <span aria-hidden="true" className={`block h-px bg-ember ${compact ? "w-10" : "w-16"}`} />
      <p
        className={
          compact
            ? "mt-3 font-display text-[1.05rem] leading-snug text-ink"
            : "mt-5 max-w-[32ch] font-display text-[1.4rem] leading-snug text-ink"
        }
      >
        {title}
      </p>
      {hint && (
        <p
          className={
            compact
              ? "mt-1.5 max-w-[34ch] text-[12px] leading-relaxed text-muted-strong"
              : "mt-2 max-w-[48ch] text-[13px] leading-relaxed text-muted-strong"
          }
        >
          {hint}
        </p>
      )}
      {action && <div className={compact ? "mt-4" : "mt-6"}>{action}</div>}
    </div>
  );
}
