import { useLanguage } from "../hooks/useLanguage";
import { useNow } from "../hooks/useNow";
import { formatClock, formatLongDate } from "../utils/format";

interface ClockProps {
  className?: string;
  size?: "sm" | "lg";
  label?: string;
  showDate?: boolean;
}

export function Clock({ className, size = "sm", label, showDate = false }: ClockProps) {
  const now = useNow();
  const { locale } = useLanguage();

  return (
    <div className={className}>
      {label && <p className="label mb-2">{label}</p>}
      <time
        dateTime={now.toISOString()}
        className={
          size === "lg"
            ? "block font-sans text-[3.25rem] font-normal leading-none tabular-nums tracking-[-0.02em] text-ink sm:text-[3.75rem]"
            : "block font-sans text-[12px] font-medium tabular-nums tracking-[0.04em] text-navy/85"
        }
      >
        {formatClock(now, locale)}
      </time>
      {showDate && (
        <p className="mt-3 text-[13px] text-muted-strong">{formatLongDate(now, locale)}</p>
      )}
    </div>
  );
}
