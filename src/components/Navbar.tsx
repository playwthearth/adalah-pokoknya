import { Dialog } from "@base-ui/react/dialog";
import clsx from "clsx";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { site } from "../data/site";
import type { Route } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import { EFFECTS, SPRING, stagger } from "../lib/motion";
import { LanguageSelector } from "./LanguageSelector";
import { NotificationBell } from "./NotificationBell";

interface NavbarProps {
  route: Route;
  onNavigate: (route: Route) => void;
}

const order: {
  route: Route;
  key: "dashboard" | "letters" | "memories" | "playlist" | "notes";
}[] = [
  { route: "dashboard", key: "dashboard" },
  { route: "letters", key: "letters" },
  { route: "memories", key: "memories" },
  { route: "playlist", key: "playlist" },
  { route: "notes", key: "notes" },
];

/** Name, rooms, instruments; the active room is marked by one oxide rule. */
export function Navbar({ route, onNavigate }: NavbarProps) {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  // The drawer closes itself when the room changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  return (
    <>
      <header className="sticky-head fixed inset-x-0 top-0 z-50 border-b border-line bg-mist/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <a
            href="#/dashboard"
            onClick={() => onNavigate("dashboard")}
            aria-label={t.nav.dashboard}
            className="group flex shrink-0 items-baseline gap-3 py-3.5 text-left"
          >
            <span className="whitespace-nowrap font-display text-[17px] leading-none text-ink">
              {site.title}
            </span>
            <span className="jp mt-1 hidden whitespace-nowrap text-[10px] text-muted-strong sm:inline">
              {site.jpTitle}
            </span>
          </a>

          {/* The drawer runs to `lg`; the running head may not appear before the
              room to hold it does. */}
          <nav aria-label={t.nav.primary} className="hidden items-center gap-6 lg:flex lg:gap-8">
            {order.map((item) => {
              const active = route === item.route;

              return (
                <a
                  key={item.route}
                  href={`#/${item.route}`}
                  onClick={() => onNavigate(item.route)}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "nav-link inline-block max-w-full text-[13px] font-medium",
                    active && "data-active",
                  )}
                  data-active={active}
                >
                  {/* The pill is one shared element, so it travels from the room
                      you left to the one you opened. */}
                  {active && (
                    <motion.span
                      layoutId="nav-room-pill"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-ink shadow-[0_10px_22px_-14px_rgba(27,38,32,0.6)]"
                      transition={reduceMotion ? { duration: 0 } : SPRING.pill}
                    />
                  )}
                  {t.nav[item.key]}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell onNavigate={onNavigate} />
            {/* On a phone the language lives in the drawer and in Settings;
                three controls plus the menu would crowd the title. */}
            <div className="hidden sm:block">
              <LanguageSelector />
            </div>
            <a
              href="#/settings"
              onClick={() => onNavigate("settings")}
              aria-label={t.nav.settings}
              aria-current={route === "settings" ? "page" : undefined}
              className={clsx(
                "hidden h-11 w-11 items-center justify-center border transition-colors sm:inline-flex",
                route === "settings"
                  ? "border-ink text-ink"
                  : "border-line/80 text-muted-strong hover:border-navy/30 hover:text-ink",
              )}
            >
              <SlidersHorizontal size={15} strokeWidth={1.5} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center border border-line text-navy transition-colors hover:border-plum lg:hidden"
            >
              <Menu size={17} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <Dialog.Root
        open={menuOpen}
        disablePointerDismissal
        onOpenChange={(next) => setMenuOpen(next)}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="dialog-backdrop fixed inset-0 z-[70] bg-scrim/45 backdrop-blur-[3px] lg:hidden" />
          <Dialog.Popup
            id="mobile-menu"
            aria-modal="true"
            aria-label={t.nav.primary}
            className="dialog-popup sheet-frame z-[70] bg-mist outline-none lg:hidden"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
              <span className="font-display text-[17px] text-ink">{site.title}</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label={t.nav.closeMenu}
                className="inline-flex h-11 w-11 items-center justify-center border border-line text-navy"
              >
                <X size={17} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label={t.nav.primary}
              className="sheet-scroll flex flex-col px-6 py-6"
            >
              {/* `my-auto` centres the rooms when they fit and starts them at
                  the top when a short landscape screen cannot hold them. */}
              <div className="my-auto">
              {order.map((item, index) => (
                <motion.a
                  key={item.route}
                  href={`#/${item.route}`}
                  onClick={() => onNavigate(item.route)}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduceMotion ? { duration: 0 } : { ...EFFECTS.item, delay: stagger(index, 0.05) }
                  }
                  aria-current={route === item.route ? "page" : undefined}
                  className="group flex items-center justify-between border-b border-line py-5 text-left first:border-t"
                >
                  <span className="flex items-baseline gap-4">
                    {/* The rooms are numbered like the archive's pages. */}
                    <span aria-hidden="true" className="serial text-[10px] text-muted-strong">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={clsx(
                        "font-display text-[1.75rem] leading-none",
                        route === item.route ? "text-ink" : "text-navy",
                      )}
                    >
                      {t.nav[item.key]}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={clsx(
                      "transition-colors",
                      route === item.route ? "text-ember" : "text-muted-strong",
                    )}
                  />
                </motion.a>
              ))}
              </div>
            </nav>

            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line px-6 py-5">
              <LanguageSelector />
              <a
                href="#/settings"
                onClick={() => onNavigate("settings")}
                className="btn-quiet min-h-11"
              >
                <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />
                {t.nav.settings}
              </a>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
