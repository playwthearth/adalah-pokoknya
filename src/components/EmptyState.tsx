import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  hint?: string;
  /** A button or link offered right where the empty page is. */
  action?: ReactNode;
}

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <div className="surface px-6 py-10 sm:px-8 sm:py-12">
      <span aria-hidden="true" className="block h-px w-16 bg-ember" />
      <p className="mt-5 max-w-[32ch] font-display text-[1.4rem] leading-snug text-ink">
        {title}
      </p>
      {hint && (
        <p className="mt-2 max-w-[48ch] text-[13px] leading-relaxed text-muted-strong">
          {hint}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
