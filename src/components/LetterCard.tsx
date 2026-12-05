import { motion } from "framer-motion";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { EFFECTS } from "../lib/motion";
import type { Letter } from "../types";
import { formatDate, formatShortDate } from "../utils/format";
import { letterIdentity } from "../utils/identity";
import { daysUntil, isSealed } from "../utils/seal";
import { DecorCollage } from "./LetterDecor";

interface LetterCardProps {
  letter: Letter;
  onOpen: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  /** Today in the shared zone, so a sealed letter opens on the same morning. */
  today: string;
  /**
   * True while this letter's print is in the reader. The card then renders a
   * plain copy, so the reader is the only element wearing that layoutId and the
   * print can travel back to this slot when the reader closes.
   */
  photoTaken?: boolean;
}

/** A letter in the archive: date, collection, excerpt, print, and a bookmark. */
export function LetterCard({
  letter,
  onOpen,
  isFavorite,
  onToggleFavorite,
  today,
  photoTaken = false,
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
  const wide = useMediaQuery("(min-width: 640px)");

  return (
    <article
      className={`identity ${letterIdentity(letter.category)} id-sheet hover-lift group relative overflow-hidden`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${sealed ? t.letters.sealed : t.letters.read}: ${title}`}
        className="absolute inset-0 z-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ember"
      />

      <div className="pointer-events-none relative flex flex-col gap-4 p-6 sm:flex-row sm:gap-8 sm:p-7">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-muted-strong">
              <time dateTime={letter.date} className="whitespace-nowrap">
                {formatDate(letter.date, locale)}
              </time>
              <span aria-hidden="true" className="text-line">
                /
              </span>
              <span className="font-medium text-ember">
                {t.letters.categories[letter.category]}
              </span>
              {sealed && (
                <span className="whitespace-nowrap text-plum">
                  {t.letters.sealCountdown(sealDays)}
                </span>
              )}
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={`${isFavorite ? t.letters.unfavorite : t.letters.favorite}: ${title}`}
              className={`pointer-events-auto relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center border transition-colors ${
                isFavorite
                  ? "id-seal"
                  : "border-line bg-surface text-muted-strong hover:border-plum hover:text-plum"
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

          <h3 className="id-deep-hover mt-3 font-display text-[1.5rem] leading-tight text-ink sm:text-[1.7rem]">
            {title}
          </h3>

          {sealed ? (
            /* A sealed sheet shows a band of string, never its words. */
            <div aria-hidden="true" className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="knot text-plum/70" />
              <span className="h-px flex-1 bg-line" />
            </div>
          ) : (
            <p className="letter-body mt-2 line-clamp-3 text-[1rem] leading-[1.8] text-navy/85">
              {excerpt}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            {sealed && letter.sealedUntil ? (
              <span className="text-[12px] font-medium text-plum">
                {t.letters.sealedUntil(formatShortDate(letter.sealedUntil, locale))}
              </span>
            ) : (
              <span className="id-deep id-deep-hover flex items-center gap-1.5 text-[12px] font-medium">
                {t.letters.read}
                <ArrowUpRight
                  size={12}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="t-move group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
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
              <span className="photo block w-full">
                {/* The print is the shared element: it travels from the card
                    into the reader instead of being drawn twice. While the
                    reader holds it, the card keeps the space with a plain
                    copy so only one element owns the layoutId. */}
                {photoTaken ? (
                  <img
                    src={letter.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <motion.img
                    layoutId={`letter-photo-${letter.id}`}
                    transition={EFFECTS.sheet}
                    src={letter.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                  />
                )}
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
