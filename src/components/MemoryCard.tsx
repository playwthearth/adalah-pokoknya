import { ArrowUpRight, Image as ImageIcon, Pencil } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import type { Memory } from "../types";
import { formatDate } from "../utils/format";
import { alternateIdentity } from "../utils/identity";

interface MemoryCardProps {
  memory: Memory;
  index: number;
  onOpen: () => void;
  onEdit: () => void;
}

/**
 * One page of the scrapbook: a print taped to the sheet, the date in the
 * margin, and the note beside it. Entries alternate sides on a wide screen and
 * lean a little, so the timeline reads by hand rather than by grid.
 */
export function MemoryCard({ memory, index, onOpen, onEdit }: MemoryCardProps) {
  const { t, locale } = useLanguage();
  const flipped = index % 2 === 1;
  const tilt = flipped ? "rotate-[1.4deg]" : "-rotate-[1.4deg]";

  return (
    <article
      className={`identity ${alternateIdentity(index)} group/card relative pl-8 md:grid md:grid-cols-2 md:items-center md:gap-12 md:pl-0 lg:gap-16`}
    >
      {/* The entry's mark on the timeline: a small seal on the pen stroke. */}
      <span
        aria-hidden="true"
        className="absolute left-[9px] top-4 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-mist md:left-1/2 md:top-1/2 md:-translate-y-1/2"
      >
        <span className="id-dot h-2.5 w-2.5 rounded-full ring-4 ring-mist transition-transform duration-500 group-hover/card:scale-110" />
      </span>

      <div className={flipped ? "md:order-2" : "md:order-1"}>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${t.memories.view}: ${memory.title}`}
          className={`polaroid frame-mark group relative mx-auto block w-full max-w-[420px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-0 ${tilt}`}
        >
          {/* Taped twice, the second strip shorter and leaning the other way. */}
          <span
            aria-hidden="true"
            className={`tape -top-3 ${flipped ? "right-7 rotate-[3deg]" : "left-7 -rotate-[3deg]"}`}
          />
          <span
            aria-hidden="true"
            className={`tape tape-short -top-2 ${
              flipped ? "left-9 -rotate-[8deg]" : "right-9 rotate-[8deg]"
            }`}
          />
          {memory.image ? (
            /* The print keeps the photograph's own shape: a landscape photo is
               mounted landscape, a portrait one portrait. Only a print taller
               than the window is held back, and then it is fitted rather than
               cut; a small photograph is never blown up past its own size.
               Nothing of the picture is cropped away. */
            <img
              src={memory.image}
              alt={memory.title}
              loading="lazy"
              decoding="async"
              className="mx-auto block h-auto max-h-[70vh] max-w-full object-contain"
            />
          ) : (
            <span className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 bg-lavender/40 text-muted-strong">
              <ImageIcon size={22} strokeWidth={1.2} aria-hidden="true" />
              <span className="label text-[9px]">{t.memories.noPhoto}</span>
            </span>
          )}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-baseline justify-between gap-3"
          >
            <span className="caption truncate text-[15px]">{memory.title}</span>
            <span className="label plate-no shrink-0 text-[8px]">
              {String(index + 1).padStart(2, "0")}
            </span>
          </span>
        </button>
      </div>

      <div className={`mt-6 md:mt-0 ${flipped ? "md:order-1 md:text-right" : "md:order-2"}`}>
        <p
          className={`label flex items-center gap-2.5 ${flipped ? "md:justify-end" : ""}`}
        >
          <span aria-hidden="true" className="serial id-deep">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span aria-hidden="true" className="h-px w-6 bg-line" />
          {formatDate(memory.date, locale)}
          {memory.tag && (
            <>
              <span aria-hidden="true" className="h-px w-3 bg-line" />
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-rose-deep">
                {t.memories.tags[memory.tag]}
              </span>
            </>
          )}
        </p>
        <h2 className="mt-2 font-display text-2xl leading-tight text-ink sm:text-[1.9rem]">
          {memory.title}
        </h2>
        {memory.note && (
          <p className="letter-body mt-3 max-w-md whitespace-pre-wrap text-[1.1rem] leading-[1.85] text-navy/80 md:inline-block">
            {memory.note}
          </p>
        )}
        <div
          className={`mt-4 ${flipped ? "md:justify-end" : ""} flex flex-wrap items-center gap-x-6 gap-y-1`}
        >
          <button type="button" onClick={onOpen} className="btn-quiet group min-h-11">
            {t.memories.view}
            <ArrowUpRight
              size={12}
              strokeWidth={1.5}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </button>
          <button type="button" onClick={onEdit} className="btn-quiet group min-h-11">
            <Pencil size={11} strokeWidth={1.5} aria-hidden="true" />
            {t.memories.edit}
          </button>
        </div>
      </div>
    </article>
  );
}
