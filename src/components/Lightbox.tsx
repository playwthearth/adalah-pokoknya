import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useEffect } from "react";
import { useLanguage } from "../hooks/useLanguage";
import { EFFECTS } from "../lib/motion";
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

  // Left and right move through the collection. Focus, Escape and the scroll
  // lock belong to the dialog primitive now.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" && index !== null) {
        onChange((index + 1) % memories.length);
      }

      if (event.key === "ArrowLeft" && index !== null) {
        onChange((index - 1 + memories.length) % memories.length);
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, index, memories.length, onChange]);

  return (
    <Dialog.Root
      open={open}
      disablePointerDismissal
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop fixed inset-0 z-[90] bg-scrim/55 backdrop-blur-[3px]" />
        <Dialog.Popup
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="dialog-popup sheet-frame z-[90] bg-mist outline-none"
        >
          {memory && (
            <>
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
                    transition={reduceMotion ? { duration: 0 } : EFFECTS.sheet}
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
                    <h2 id="lightbox-title" className="mt-4 font-display text-3xl font-light text-ink">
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
                        onClick={() =>
                          onChange(((index ?? 0) - 1 + memories.length) % memories.length)
                        }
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
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
