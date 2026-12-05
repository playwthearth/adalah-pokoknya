import { Dialog } from "@base-ui/react/dialog";
import clsx from "clsx";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useLanguage } from "../hooks/useLanguage";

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
  const { t } = useLanguage();

  // Base UI owns the focus trap, Escape, the scroll lock and the return of
  // focus to whatever opened the dialog; the sheet only names its contents.
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop fixed inset-0 z-[90] bg-scrim/45 backdrop-blur-[3px]" />
        <Dialog.Popup
          aria-modal="true"
          aria-label={labelledBy ? undefined : label}
          aria-labelledby={labelledBy}
          className={clsx(
            "dialog-popup fixed inset-0 z-[90] m-auto flex max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] flex-col border border-line bg-surface shadow-panel outline-none",
            // `h-fit` keeps a short sheet the height of its contents; without it
            // the `inset-0` box fills the viewport and a two-line note sits in a
            // nine-hundred-pixel sheet.
            "sm:h-fit sm:max-h-[calc(100dvh_-_4rem)]",
            wide ? "sm:max-w-4xl" : "sm:max-w-2xl",
          )}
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
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
