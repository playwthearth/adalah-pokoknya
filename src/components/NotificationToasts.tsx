import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Image as ImageIcon, PenLine, X } from "lucide-react";
import type { Route } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import type { NotificationKind } from "../hooks/useNotifications";
import { useNotifications } from "../hooks/useNotifications";
import { ENTRY } from "../lib/motion";
import { relativeTime } from "../utils/format";

interface NotificationToastsProps {
  onNavigate: (route: Route) => void;
}

/** Live arrivals slide in over the corner and fold away unless opened. */
export function NotificationToasts({ onNavigate }: NotificationToastsProps) {
  const { t, locale } = useLanguage();
  const { toasts, dismissToast, markSeen } = useNotifications();
  const reduceMotion = useReducedMotion();

  const open = (id: string, kind: NotificationKind) => {
    markSeen(kind);
    dismissToast(id);
    onNavigate(kind);
  };

  // Below the header's z-50: an arrival must never paint over the bell panel,
  // which hangs from that same header.
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="toast-stack pointer-events-none fixed inset-x-3 z-[45] flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:w-[23rem]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : ENTRY.item.duration, ease: ENTRY.item.ease }}
            className="toast-card pointer-events-auto flex items-start gap-3 border border-l-2 border-line/80 border-l-plum/70 bg-mist px-3.5 shadow-sheet"
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border border-line/70 bg-lavender/30 text-navy">
              {toast.kind === "notes" ? (
                <PenLine size={14} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <ImageIcon size={14} strokeWidth={1.5} aria-hidden="true" />
              )}
            </span>

            <a
              href={`#/${toast.kind}`}
              onClick={(event) => {
                event.preventDefault();
                open(toast.id, toast.kind);
              }}
              className="min-w-0 flex-1"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="label text-[9px]">
                  {toast.kind === "notes"
                    ? t.notifications.noteTitle
                    : t.notifications.memoryTitle}
                </span>
                <span className="serial shrink-0 text-[8px] text-muted-strong">
                  {relativeTime(toast.createdAt, locale)}
                </span>
              </span>
              <span className="mt-1 line-clamp-2 font-serif text-[15px] leading-snug text-ink">
                {toast.text || t.notifications.untitled}
              </span>
              {toast.author && (
                <span className="toast-author caption mt-0.5 truncate text-[13px] text-muted-strong">
                  {toast.author}
                </span>
              )}
            </a>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t.notifications.close}
              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center text-muted-strong transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:text-ink"
            >
              <X size={13} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
