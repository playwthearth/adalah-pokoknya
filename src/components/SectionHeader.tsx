import type { ReactNode } from "react";
import { useLanguage } from "../hooks/useLanguage";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  jp?: string;
  description?: string;
  aside?: ReactNode;
}

/**
 * A room's opening spread: the name set large, the note beside it, one rule
 * above. The kana watermark and the numbered eyebrow are gone; the Japanese
 * name sits quietly next to the English one instead of decorating the page.
 */
export function SectionHeader({ eyebrow, title, jp, description, aside }: SectionHeaderProps) {
  const { language } = useLanguage();
  // The Japanese accent word would repeat the title when the site is in Japanese.
  const showJp = Boolean(jp) && language !== "ja";

  return (
    <header className="relative pt-6 sm:pt-8">
      {/* The rule is drawn, not ruled: it arrives like a pencil line across the
          spread instead of appearing already printed. */}
      <span
        aria-hidden="true"
        className="rule-draw absolute inset-x-0 top-0 block h-px bg-line"
      />
      <div className="grid gap-7 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-12 lg:gap-20">
        <div>
          <p className="label flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {eyebrow}
            {showJp && <span className="jp text-[11px] text-muted-strong">{jp}</span>}
          </p>
          <h1 className="mt-3 max-w-[24ch] text-[clamp(2.3rem,4.6vw,3.5rem)] font-normal leading-[1.0] tracking-[-0.02em] text-ink">
            {title}
          </h1>
        </div>

        <div className="md:pt-7">
          {description && (
            <p className="max-w-[46ch] text-[14px] leading-[1.7] text-muted-strong">
              {description}
            </p>
          )}
          {aside && <div className="mt-4">{aside}</div>}
        </div>
      </div>
    </header>
  );
}
