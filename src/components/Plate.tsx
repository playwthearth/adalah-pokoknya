interface PlateProps {
  src: string;
  caption?: string;
  /** Kept for callers from the old scrapbook; a mounted print stays square. */
  tilt?: string;
  /** Kept for callers from the old scrapbook; the tape is gone. */
  tape?: boolean;
  className?: string;
  /** Marginalia: read by the eye, skipped by a screen reader. */
  decorative?: boolean;
}

/** A photograph mounted on the page: paper margin, hairline edge, italic caption. */
export function Plate({
  src,
  caption,
  className = "",
  decorative = true,
}: PlateProps) {
  return (
    <figure aria-hidden={decorative ? "true" : undefined} className={`photo ${className}`}>
      <img src={src} alt="" loading="lazy" decoding="async" />
      {caption && (
        <figcaption className="caption px-1 pb-1 pt-2.5 text-center text-[14px] leading-snug">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
