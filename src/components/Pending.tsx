import { useLanguage } from "../hooks/useLanguage";

/** The three placeholder heights the rooms use, named by what they stand in for. */
const HEIGHTS = {
  /** A line of running text, a note row, a list entry. */
  row: "h-16",
  /** A written note laid on the page. */
  note: "h-24",
  /** A full letter sheet or a card. */
  sheet: "h-32",
} as const;

interface PendingRowsProps {
  rows?: number;
  height?: keyof typeof HEIGHTS;
  className?: string;
}

/**
 * Sheets still being fetched: the same chalk blocks and slow wash of light in
 * every room, announced once to a screen reader instead of reading as content.
 */
export function PendingRows({ rows = 3, height = "sheet", className = "" }: PendingRowsProps) {
  const { t } = useLanguage();

  return (
    <div className={`space-y-3 ${className}`} aria-busy="true">
      <span className="sr-only" role="status">
        {t.common.loading}
      </span>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className={`pending ${HEIGHTS[height]}`} />
        ))}
      </div>
    </div>
  );
}
