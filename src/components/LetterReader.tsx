import { Dialog } from "@base-ui/react/dialog";
import clsx from "clsx";
import { motion, useReducedMotion } from "framer-motion";
import { Bookmark, ChevronLeft, ChevronRight, Pencil, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type UIEvent } from "react";
import { dictionaries } from "../i18n";
import { useLanguage } from "../hooks/useLanguage";
import { EFFECTS } from "../lib/motion";
import type { Letter } from "../types";
import { formatDate, formatShortDate } from "../utils/format";
import { letterIdentity } from "../utils/identity";
import { daysUntil, isSealed } from "../utils/seal";
import { DecorCollage, StampMark } from "./LetterDecor";

interface LetterReaderProps {
  letter: Letter;
  /** Place in the list being read, for "letter 3 of 12". */
  position: { index: number; total: number };
  onClose: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  /** True when the reader wrote this letter, so they may change its words. */
  canEdit: boolean;
  /** True when this letter may be taken out of the archive. */
  canDelete: boolean;
  onEdit?: () => void;
  onDelete: () => Promise<void>;
  /** Today in the shared zone, so a sealed letter opens on the same morning. */
  today: string;
}

/**
 * A sheet rather than a dialog: scrolls inside, arrows through the collection. Keyed
 * by letter id where it is used, so each letter opens at the top.
 */
export function LetterReader({
  letter,
  position,
  onClose,
  onPrevious,
  onNext,
  isFavorite,
  onToggleFavorite,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  today,
}: LetterReaderProps) {
  const { t, language, locale } = useLanguage();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  /** True once a close has been asked for: the sheet retreats before it leaves. */
  const [leaving, setLeaving] = useState(false);

  const stamps = (letter.decor ?? []).filter((item) => item.kind === "stamp");
  const collage = (letter.decor ?? []).filter((item) => item.kind !== "stamp");
  const paragraphs = letter.content[language].split(/\n{2,}/);
  // A drop cap needs a paragraph to live in; beside a one-word letter it reads
  // as a stray letter rather than as a flourish.
  const showDropCap = paragraphs.length > 1 || (paragraphs[0]?.length ?? 0) > 120;
  const writtenIn = letter.language && letter.language !== language;
  // While the sheet is tied the words are not on it at all, only the knot.
  const sealed = isSealed(letter.sealedUntil, today);
  const sealDays = sealed && letter.sealedUntil ? daysUntil(letter.sealedUntil, today) : 0;

  // Left and right move through the collection; typing in a field is left alone.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;

      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;

      if (event.key === "ArrowLeft" && onPrevious) {
        event.preventDefault();
        onPrevious();
      } else if (event.key === "ArrowRight" && onNext) {
        event.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onPrevious, onNext]);

  /** A letter shorter than the sheet is read in full; measure on mount, resize and growth. */
  const measure = useCallback(() => {
    const node = scrollRef.current;

    if (!node) return;
    const scrollable = node.scrollHeight - node.clientHeight;
    setProgress(scrollable > 8 ? Math.min(1, Math.max(0, node.scrollTop / scrollable)) : 1);
  }, []);

  useEffect(() => {
    measure();
    const node = scrollRef.current;

    if (!node) return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);

    if (node.firstElementChild) observer.observe(node.firstElementChild);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const trackProgress = (event: UIEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    const scrollable = node.scrollHeight - node.clientHeight;
    const next = scrollable > 8 ? Math.min(1, Math.max(0, node.scrollTop / scrollable)) : 1;
    setProgress(next);
  };

  /** One exit path, so Escape, the close control and a deletion all retreat. */
  const requestClose = useCallback(() => setLeaving(true), []);

  // If the exit is interrupted (a background tab, a reduced-motion frame), the
  // reader must still leave rather than strand the page behind it.
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onClose, 700);

    return () => window.clearTimeout(timer);
  }, [leaving, onClose]);

  const remove = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);

      return;
    }

    setDeleteError(false);
    setDeleting(true);

    try {
      await onDelete();
      requestClose();
    } catch (failure) {
      console.error("[letters] delete failed", failure);
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  };

  const percent = Math.round(progress * 100);
  const tone = letterIdentity(letter.category);

  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop fixed inset-0 z-[90] bg-scrim/55 backdrop-blur-[3px]" />
        <Dialog.Popup
          aria-modal="true"
          aria-labelledby="letter-reader-title"
          render={
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.99 }}
              animate={
                leaving
                  ? { opacity: 0, y: 24, scale: 0.99, transition: EFFECTS.item }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              transition={EFFECTS.sheet}
              onAnimationComplete={() => {
                if (leaving) onClose();
              }}
              className={clsx(
                "identity id-sheet fixed inset-0 z-[90] m-auto flex h-[100dvh] max-h-[100dvh] w-full flex-col pt-[env(safe-area-inset-top,0px)] outline-none",
                // `h-fit`: the sheet is as tall as the letter, capped at 92dvh,
                // rather than filling the viewport through `inset-0`.
                "sm:h-fit sm:max-h-[92dvh] sm:max-w-3xl sm:border sm:shadow-panel",
                tone,
              )}
            />
          }
        >
        <div
          role="progressbar"
          aria-label={t.letters.readingProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="relative h-[3px] w-full shrink-0 bg-line/40"
        >
          <span
            className="id-dot t-step block h-full origin-left"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>

        <button
          type="button"
          onClick={requestClose}
          aria-label={t.common.close}
          className="absolute right-3 top-4 z-20 inline-flex h-11 w-11 items-center justify-center border border-line/70 bg-mist/95 text-muted-strong transition-colors hover:border-navy/30 hover:text-ink"
        >
          <X size={15} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <div
          ref={scrollRef}
          onScroll={trackProgress}
          className="sheet-scroll relative"
        >
          <article className="relative px-6 pb-12 pt-14 sm:px-12 sm:pb-16 sm:pt-16">
            <span
              aria-hidden="true"
              className="id-rail absolute inset-y-0 left-0 w-px"
            />

            <div className="flex flex-wrap items-start justify-between gap-4 pr-10">
              <div>
                <span className="label flex items-center gap-2">
                  <span aria-hidden="true" className="id-dot h-1 w-1 rounded-full" />
                  {t.letters.categories[letter.category]}
                </span>
                <p className="mt-2 font-mono text-[10px] tracking-[0.16em] text-muted-strong">
                  {formatDate(letter.date, locale)}
                </p>
                {writtenIn && letter.language && (
                  <p className="mt-1.5 font-mono text-[9px] tracking-[0.16em] text-plum/80">
                    {t.letters.writtenIn(dictionaries[letter.language].languageName)}
                  </p>
                )}
              </div>

              {stamps.length > 0 && (
                <div aria-hidden="true" className="hidden items-start sm:flex">
                  {stamps.slice(0, 2).map((stamp, index) => (
                    <StampMark
                      key={`${stamp.value}-${index}`}
                      id={stamp.value}
                      className={index === 0 ? "-rotate-3" : "-ml-4 rotate-3"}
                    />
                  ))}
                </div>
              )}
            </div>

            {sealed ? (
              /* The reader refuses to open it: no title, no photograph, no
                 words — a knot and the morning it comes free. */
              <div className="mt-10 flex flex-col items-center border-y border-line/60 px-2 py-10 text-center">
                <span aria-hidden="true" className="knot knot-lg text-plum/70" />
                <h2
                  id="letter-reader-title"
                  className="mt-7 font-display text-[clamp(1.5rem,3.4vw,2rem)] leading-tight text-ink"
                >
                  {t.letters.sealedReaderTitle}
                </h2>
                <p className="mt-3 font-mono text-[10px] tracking-[0.18em] text-muted-strong">
                  {t.letters.sealCountdown(sealDays)}
                </p>
                <p className="mt-4 max-w-[32ch] text-[13px] leading-relaxed text-navy/85">
                  {t.letters.sealedHint}
                </p>
                <p className="mt-6 font-mono text-[10px] tracking-[0.14em] text-plum/80">
                  {t.letters.sealedUntil(formatShortDate(letter.sealedUntil ?? "", locale))}
                </p>
              </div>
            ) : (
              <>
                <h2
                  id="letter-reader-title"
                  className="mt-6 font-display text-[clamp(1.9rem,4.4vw,2.6rem)] leading-[1.1] text-ink"
                >
                  {letter.title[language]}
                </h2>

                {collage.length > 0 && <DecorCollage items={collage} className="mt-6" />}

                {letter.image && (
                  <figure className="mt-8">
                    {/* A print mounted on the sheet: wide enough to read, centred so
                    it never leaves a lopsided gap, and never cropped. */}
                    <span className="polaroid mx-auto block w-full max-w-[32rem]">
                      <motion.img
                        layoutId={`letter-photo-${letter.id}`}
                        transition={EFFECTS.sheet}
                        src={letter.image}
                        alt={t.letters.photoAlt}
                        loading="lazy"
                        decoding="async"
                        onLoad={measure}
                        className="block h-auto max-h-[42vh] w-full object-contain"
                      />
                    </span>
                  </figure>
                )}

                <div className="mt-8 max-w-[62ch] space-y-5 sm:space-y-6">
                  {paragraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className={`letter-body text-[1.08rem] leading-[1.95] text-navy/90 [text-wrap:pretty] sm:text-[1.12rem] ${
                        index === 0 && showDropCap
                          ? "id-dropcap first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[3.1rem] first-letter:leading-[0.82]"
                          : ""
                      }`}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                <span
                  aria-hidden="true"
                  className="mt-9 block h-px w-16 bg-gradient-to-r from-periwinkle to-transparent"
                />

                <div className="mt-6 flex items-center justify-end gap-3">
                  <p className="label">{t.letters.from}</p>
                  <span className="id-deep font-serif text-[15px] italic tracking-[0.06em]">
                    {t.letters.signoff}
                  </span>
                </div>
              </>
            )}

            <p className="caption mt-4 text-[13px] text-muted-strong">
              {t.letters.position(position.index, position.total)}
            </p>

            {(canEdit || canDelete) && (
              <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line/70 pt-5">
                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="btn-quiet inline-flex min-h-11 items-center gap-2 px-3 text-[9px] tracking-[0.14em]"
                  >
                    <Pencil size={11} strokeWidth={1.5} aria-hidden="true" />
                    {t.letters.edit}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void remove()}
                  disabled={deleting}
                  className={`btn-quiet inline-flex min-h-11 items-center gap-2 px-3 text-[9px] tracking-[0.14em] disabled:opacity-60 ${
                    confirmDelete ? "text-ember" : ""
                  }`}
                >
                  <Trash2 size={11} strokeWidth={1.5} aria-hidden="true" />
                  {confirmDelete ? t.letters.confirmDelete : t.letters.delete}
                </button>
              </div>
            )}

            {deleteError && (
              <p role="alert" className="mt-3 text-right text-[11px] text-ember">
                {t.letters.deleteError}
              </p>
            )}
          </article>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line/70 bg-mist/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6">
          <button
            type="button"
            onClick={onPrevious}
            disabled={!onPrevious}
            aria-label={t.letters.previousLetter}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 font-mono text-[9px] tracking-[0.14em] text-navy/85 transition-colors hover:text-ink disabled:opacity-30 sm:px-3"
          >
            <ChevronLeft size={14} strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">{t.common.previous}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? t.letters.unfavorite : t.letters.favorite}
            className={`inline-flex min-h-11 items-center gap-2 border px-3 font-mono text-[10px] tracking-[0.14em] transition-colors ${
              isFavorite
                ? "id-seal"
                : "border-line/70 text-navy/85 hover:border-plum/40 hover:text-plum"
            }`}
          >
            <Bookmark
              size={13}
              strokeWidth={1.5}
              aria-hidden="true"
              fill={isFavorite ? "currentColor" : "none"}
            />
            <span className="hidden sm:inline">
              {isFavorite ? t.letters.unfavorite : t.letters.favorite}
            </span>
          </button>

          <span className="hidden font-mono text-[9px] tabular-nums tracking-[0.16em] text-muted-strong md:inline">
            {t.letters.position(position.index, position.total)}
          </span>

          <button
            type="button"
            onClick={onNext}
            disabled={!onNext}
            aria-label={t.letters.nextLetter}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 font-mono text-[9px] tracking-[0.14em] text-navy/85 transition-colors hover:text-ink disabled:opacity-30 sm:px-3"
          >
            <span className="hidden sm:inline">{t.common.next}</span>
            <ChevronRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
