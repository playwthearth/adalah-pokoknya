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
 * One entry in the archive: the photograph on the left, the date and note on
 * the right, separated by a rule. Every entry reads the same way — the date
 * margin is where the eye lands, and the tilt, tape and plate numbers are gone.
 */
export function MemoryCard({ memory, index, onOpen, onEdit }: MemoryCardProps) {
  const { t, locale } = useLanguage();

  return (
    <article className={`identity ${alternateIdentity(index)} group/card grid gap-6 py-8 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] md:gap-10`}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${t.memories.view}: ${memory.title}`}
        className="photo block w-full self-start text-left"
      >
        {memory.image ? (
          /* The print keeps the photograph's own shape: a landscape photo is
             mounted landscape, a portrait one portrait. Nothing is cropped
             away, and a small photograph is never blown up past its own size. */
          <img
            src={memory.image}
            alt={memory.title}
            loading="lazy"
            decoding="async"
            className="mx-auto block h-auto max-h-[70vh] max-w-full object-contain"
          />
        ) : (
          <span className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-cool-wash text-muted-strong">
            <ImageIcon size={22} strokeWidth={1.2} aria-hidden="true" />
            <span className="label">{t.memories.noPhoto}</span>
          </span>
        )}
      </button>

      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-muted-strong">
          <time dateTime={memory.date}>{formatDate(memory.date, locale)}</time>
          {memory.tag && (
            <>
              <span aria-hidden="true" className="text-line">
                /
              </span>
              <span className="font-medium text-ember">{t.memories.tags[memory.tag]}</span>
            </>
          )}
        </p>
        <h2 className="mt-2 font-display text-[clamp(1.5rem,2.2vw,1.9rem)] leading-tight text-ink">
          {memory.title}
        </h2>
        {memory.note && (
          <p className="letter-body mt-3 max-w-[52ch] whitespace-pre-wrap text-[1.0625rem] leading-[1.8] text-navy/85">
            {memory.note}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
          <button type="button" onClick={onOpen} className="btn-quiet min-h-11">
            {t.memories.view}
            <ArrowUpRight
              size={12}
              strokeWidth={1.5}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5"
            />
          </button>
          <button type="button" onClick={onEdit} className="btn-quiet min-h-11">
            <Pencil size={12} strokeWidth={1.5} aria-hidden="true" />
            {t.memories.edit}
          </button>
        </div>
      </div>
    </article>
  );
}
