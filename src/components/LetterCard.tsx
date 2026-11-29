import { ArrowUpRight, Bookmark } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { Letter } from "../types";
import { formatDate, formatShortDate } from "../utils/format";
import { letterIdentity } from "../utils/identity";
import { daysUntil, isSealed } from "../utils/seal";
import { DecorCollage } from "./LetterDecor";

interface LetterCardProps {
  letter: Letter;
  /** Its place in the whole collection, counted from one. */
  number: number;
  onOpen: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  /** Today in the shared zone, so a sealed letter opens on the same morning. */
  today: string;
}

/**
 * A letter as it sits in the archive: a numbered sheet with the date in the
 * margin, a short excerpt, and whatever it carries pinned to the corner.
 *
 * The whole sheet opens the letter through one stretched button, so the card
 * stays a single tab stop; the bookmark is a separate button above it. The
 * text column fills the sheet's height, so a one-line letter still ends on the
 * same baseline as its print instead of leaving a hollow card.
 */
export function LetterCard({
  letter,
  number,
  onOpen,
  isFavorite,
  onToggleFavorite,
  today,
}: LetterCardProps) {
  const { t, language, locale } = useLanguage();
  const body = letter.content[language];
  const preview = body.replace(/\s+/g, " ").trim();
  const excerpt = preview.length > 170 ? `${preview.slice(0, 170)}…` : preview;
  const decor = letter.decor ?? [];
  const title = letter.title[language];
  // A sealed sheet says only that it is tied, and when it opens.
  const sealed = isSealed(letter.sealedUntil, today);
  const sealDays = sealed && letter.sealedUntil ? daysUntil(letter.sealedUntil, today) : 0;
  // The decoration sits in the margin rail on a wide card and in the reading
  // row on a narrow one; one picture, moved, rather than two drawn and hidden.
  const wide = useMediaQuery("(min-width: 640px)");

  return (
    <article
      className={`identity ${letterIdentity(letter.category)} id-sheet hover-lift group relative overflow-hidden transition-colors duration-500`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${sealed ? t.letters.sealed : t.letters.read}: ${title}`}
        className="absolute inset-0 z-0 cursor-pointer outline-none"
      />

      <span aria-hidden="true" className="id-rail absolute inset-y-0 left-0 w-[2px]" />

      <div className="pointer-events-none relative flex flex-col gap-5 p-6 sm:flex-row sm:gap-8 sm:p-7 lg:p-8">
        <div className="flex items-baseline justify-between gap-3 sm:w-14 sm:flex-col sm:items-start sm:justify-start sm:border-r sm:border-line/60 sm:pr-4">
          <span className="id-deep font-hand text-[24px] leading-none">
            {String(number).padStart(2, "0")}
          </span>
          <span className="label text-[9px] leading-tight sm:mt-3 sm:max-w-[5.5rem]">
            {t.letters.categories[letter.category]}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            {/* The countdown sits in the date's own cell, under the date, so a
                narrow card never has to wrap either of them. */}
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-muted-strong">
                {formatDate(letter.date, locale)}
              </span>
              {sealed && (
                <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.16em] text-plum/85">
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-plum/50" />
                  {t.letters.sealCountdown(sealDays)}
                </span>
              )}
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-line/60" />
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={`${isFavorite ? t.letters.unfavorite : t.letters.favorite}: ${title}`}
              className={`pointer-events-auto relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isFavorite
                  ? "id-seal"
                  : "border-line/60 bg-mist/85 text-navy/45 hover:border-plum/40 hover:text-plum"
              }`}
            >
              <Bookmark
                size={15}
                strokeWidth={1.5}
                aria-hidden="true"
                fill={isFavorite ? "currentColor" : "none"}
              />
            </button>
          </div>

          <h3 className="id-deep-hover mt-2 font-display text-[1.45rem] leading-tight text-ink sm:text-[1.7rem]">
            {title}
          </h3>

          {sealed ? (
            /* Not a word of it shows while the sheet is tied: a band of string
               drawn through the card is all a sealed letter says. */
            <div aria-hidden="true" className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-line/70" />
              <span className="knot text-plum/70" />
              <span className="h-px flex-1 bg-line/70" />
            </div>
          ) : (
            <p className="letter-body mt-3 line-clamp-3 text-[1.02rem] leading-[1.9] text-navy/80">
              {excerpt}
            </p>
          )}

          {/* Sits on the card's baseline, whatever the letter's length. */}
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            {sealed && letter.sealedUntil ? (
              <span className="id-deep flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em]">
                {t.letters.sealedUntil(formatShortDate(letter.sealedUntil, locale))}
              </span>
            ) : (
              <span className="id-deep id-deep-hover flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em]">
                {t.letters.read}
                <ArrowUpRight
                  size={12}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </span>
            )}

            {!sealed && decor.length > 0 && !wide && (
              <DecorCollage items={decor.slice(0, 3)} compact className="justify-end" />
            )}
          </div>
        </div>

        {wide && !sealed && (letter.image || decor.length > 0) && (
          <div className="flex w-40 shrink-0 flex-col items-end gap-3">
            {letter.image && (
              /* A print, not a crop: the mat keeps the photo from looking cut. */
              <span className="polaroid block w-full pb-2">
                <img
                  src={letter.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
              </span>
            )}
            {decor.length > 0 && (
              <DecorCollage items={decor.slice(0, 3)} compact className="justify-end" />
            )}
          </div>
        )}
      </div>
    </article>
  );
}
