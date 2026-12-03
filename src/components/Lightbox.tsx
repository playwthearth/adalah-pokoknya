import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useLanguage } from "../hooks/useLanguage";
import { ENTRY } from "../lib/motion";
import type { Memory } from "../types";
import { formatDate } from "../utils/format";

interface LightboxProps {
  memories: Memory[];
  index: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
}

export function Lightbox({ memories, index, onClose, onChange }: LightboxProps) {
  const { t, locale } = useLanguage();
  const reduceMotion = useReducedMotion();
  const open = index !== null;
  const memory = index !== null ? memories[index] : null;
  const panelRef = useFocusTrap<HTMLDivElement>(open, onClose);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" && index !== null) {
        onChange((index + 1) % memories.length);
      }

      if (event.key === "ArrowLeft" && index !== null) {
        onChange((index - 1 + memories.length) % memories.length);
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, index, memories.length, onChange, onClose]);

  // Portalled to <body>: a filtered ancestor would otherwise capture `fixed`.
  return createPortal(
    <AnimatePresence>
      {open && memory && (
        <motion.div
          ref={panelRef}
          className="sheet-frame z-[90] bg-mist"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : ENTRY.item.duration, ease: ENTRY.item.ease }}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-line/70 px-5 py-3 sm:px-8 sm:py-4">
            <p className="label">
              {String((index ?? 0) + 1).padStart(2, "0")} /{" "}
              {String(memories.length).padStart(2, "0")}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.memories.close}
              className="inline-flex h-11 w-11 items-center justify-center border border-line text-navy transition-colors hover:border-navy/40"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="sheet-scroll flex flex-col px-5 py-6 sm:px-8 sm:py-8 lg:px-14">
            <div className="m-auto flex w-full flex-col items-center gap-6 lg:flex-row lg:items-center lg:gap-14">
            <motion.figure
              key={memory.id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : ENTRY.sheet.duration, ease: ENTRY.sheet.ease }}
              className="m-0 w-full max-w-3xl shrink"
            >
              {memory.image && (
                <img
                  src={memory.image}
                  alt={memory.title}
                  width={1184}
                  height={880}
                  className="mx-auto block max-h-[45vh] w-auto max-w-full border border-line/80 sm:max-h-[58vh]"
                />
              )}
            </motion.figure>

            <div className="w-full max-w-sm shrink-0 lg:max-w-xs">
              <p className="label">{formatDate(memory.date, locale)}</p>
              <h2
                id="lightbox-title"
                className="mt-4 font-display text-3xl font-light text-ink"
              >
                {memory.title}
              </h2>
              {memory.note && (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-strong">
                  {memory.note}
                </p>
              )}

              <div className="mt-8 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChange(((index ?? 0) - 1 + memories.length) % memories.length)}
                  aria-label={t.memories.previous}
                  className="inline-flex h-11 w-11 items-center justify-center border border-line text-navy transition-colors hover:border-navy/40"
                >
                  <ArrowLeft size={15} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(((index ?? 0) + 1) % memories.length)}
                  aria-label={t.memories.next}
                  className="inline-flex h-11 w-11 items-center justify-center border border-line text-navy transition-colors hover:border-navy/40"
                >
                  <ArrowRight size={15} strokeWidth={1.5} />
                </button>
                <span className="label ml-3 hidden text-[10px] tracking-[0.24em] text-muted-strong sm:block">
                  {t.memories.badge}
                </span>
              </div>
            </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
