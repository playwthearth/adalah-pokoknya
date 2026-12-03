import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useLanguage } from "../hooks/useLanguage";
import { ENTRY, panelRise } from "../lib/motion";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  closeLabel?: string;
  wide?: boolean;
  /** id of the heading that names the dialog, when there is one. */
  labelledBy?: string;
}

export function Modal({
  open,
  onClose,
  children,
  label,
  closeLabel,
  wide = false,
  labelledBy,
}: ModalProps) {
  const reduceMotion = useReducedMotion();
  const { t } = useLanguage();
  const panelRef = useFocusTrap<HTMLDivElement>(open, onClose);

  // The dialog covers the page, so the page behind it must not scroll.
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  // Portalled to <body> so `fixed` resolves against the viewport even though
  // the page transition animates a filter on an ancestor.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex h-[100dvh] items-stretch justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : ENTRY.quick.duration, ease: ENTRY.quick.ease }}
        >
          <div
            className="fixed inset-0 bg-scrim/45 backdrop-blur-[3px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={labelledBy ? undefined : label}
            aria-labelledby={labelledBy}
            tabIndex={-1}
            className={`relative flex max-h-full w-full flex-col ${
              wide ? "max-w-4xl" : "max-w-2xl"
            } border border-line bg-surface shadow-panel outline-none`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.995 }}
            transition={reduceMotion ? { duration: 0 } : panelRise}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel ?? t.common.close}
              className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center border border-line bg-surface text-muted-strong transition-colors hover:border-plum hover:text-ink"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
            {/* The panel owns its scroll: the sheet's edge, its close control
                and its footer stay put while the body moves. */}
            <div className="sheet-scroll">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
