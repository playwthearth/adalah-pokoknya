import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { site } from "../data/site";
import type { Route } from "../hooks/useHashRoute";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useLanguage } from "../hooks/useLanguage";
import { DUR, EASE_OUT, ENTRY, stagger } from "../lib/motion";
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
  // The drawer covers the page, so focus stays inside it and Escape closes it.
  const menuRef = useFocusTrap<HTMLDivElement>(menuOpen, () => setMenuOpen(false));

  // Close the mobile drawer when the route changes, on Escape, and lock scroll.
  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [menuOpen]);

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
                  className={`nav-link inline-block text-[13px] font-medium max-w-full ${
                    active ? "data-active" : ""
                  }`}
                  data-active={active}
                >
                  {/* The pill is one shared element, so it travels from the room
                      you left to the one you opened. */}
                  {active && (
                    <motion.span
                      layoutId="nav-room-pill"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-ink"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: DUR.base, ease: EASE_OUT }
                      }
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
              className={`hidden h-11 w-11 items-center justify-center border transition-colors sm:inline-flex ${
                route === "settings"
                  ? "border-ink text-ink"
                  : "border-line text-muted-strong hover:border-plum hover:text-ink"
              }`}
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

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={menuRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.primary}
            tabIndex={-1}
            className="sheet-frame z-[70] bg-mist outline-none lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : ENTRY.item.duration, ease: ENTRY.item.ease }}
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
              className="sheet-scroll px-6 py-6"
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
                  transition={{
                    delay: reduceMotion ? 0 : stagger(index, 0.05),
                    duration: reduceMotion ? 0 : DUR.base,
                    ease: EASE_OUT,
                  }}
                  aria-current={route === item.route ? "page" : undefined}
                  className="group flex items-center justify-between border-b border-line py-5 text-left first:border-t"
                >
                  <span
                    className={`font-display text-[1.75rem] leading-none ${
                      route === item.route ? "text-ink" : "text-navy"
                    }`}
                  >
                    {t.nav[item.key]}
                  </span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={`transition-colors ${
                      route === item.route ? "text-ember" : "text-muted-strong"
                    }`}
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
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
