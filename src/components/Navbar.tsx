import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { site } from "../data/site";
import type { Route } from "../hooks/useHashRoute";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useLanguage } from "../hooks/useLanguage";
import { LanguageSelector } from "./LanguageSelector";
import { NotificationBell } from "./NotificationBell";
import { FlowerSeal } from "./Marks";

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
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line/80 bg-mist/92 shadow-[0_10px_30px_-28px_rgba(119,125,170,0.8)] backdrop-blur-md backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="#/dashboard"
            onClick={() => onNavigate("dashboard")}
            aria-label={t.nav.dashboard}
            className="group flex shrink-0 items-center gap-3 text-left"
          >
            <FlowerSeal />
            <span className="leading-none">
              <span className="block whitespace-nowrap font-display text-[13px] uppercase tracking-[0.22em] text-ink">
                Beyond Time
              </span>
              <span className="jp mt-1 hidden whitespace-nowrap text-[9px] tracking-[0.3em] text-muted-strong sm:block">
                {site.jpTitle}
              </span>
            </span>
          </a>

          <nav aria-label={t.nav.primary} className="hidden items-center gap-4 md:flex lg:gap-7">
            {order.map((item, index) => (
              <a
                key={item.route}
                href={`#/${item.route}`}
                onClick={() => onNavigate(item.route)}
                aria-current={route === item.route ? "page" : undefined}
                data-active={route === item.route}
                className="link-underline group relative flex items-baseline gap-1.5 lg:gap-2"
              >
                <span className="font-mono text-[9px] text-muted-strong transition-colors duration-300 group-data-[active=true]:text-rose-deep">
                  0{index + 1}
                </span>
                <span className="text-[10px] uppercase tracking-[0.16em] text-navy/75 transition-colors duration-300 group-hover:text-ink group-data-[active=true]:text-ink lg:text-[11px] lg:tracking-[0.18em]">
                  {t.nav[item.key]}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-rose/40 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                />
                {route === item.route && (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute -bottom-1.5 left-0 h-px w-full bg-gradient-to-r from-rose via-plum to-powder shadow-[0_0_10px_rgba(184,117,140,0.35)]"
                  />
                )}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell onNavigate={onNavigate} />
            <LanguageSelector />
            <a
              href="#/settings"
              onClick={() => onNavigate("settings")}
              aria-label={t.nav.settings}
              aria-current={route === "settings" ? "page" : undefined}
              className={`hidden h-11 w-11 items-center justify-center border transition-colors sm:inline-flex ${
                route === "settings"
                  ? "border-navy/40 text-ink"
                  : "border-line/80 text-muted-strong hover:border-navy/30 hover:text-ink"
              }`}
            >
              <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center border border-line/80 text-navy transition-colors hover:border-navy/30 md:hidden"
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
            className="fixed inset-0 z-[70] flex flex-col bg-mist outline-none lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="flex h-16 items-center justify-between border-b border-line/70 px-5">
              <span className="font-display text-[13px] uppercase tracking-[0.22em] text-ink">
                Beyond Time
              </span>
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
              className="flex flex-1 flex-col justify-center gap-1 px-6 py-10"
            >
              {order.map((item, index) => (
                <motion.a
                  key={item.route}
                  href={`#/${item.route}`}
                  onClick={() => onNavigate(item.route)}
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + index * 0.05, duration: 0.4 }}
                  aria-current={route === item.route ? "page" : undefined}
                  className="group flex items-center justify-between border-b border-line/60 py-4 text-left"
                >
                  <span className="flex items-baseline gap-4">
                    <span
                      className={`font-mono text-[10px] ${
                        route === item.route ? "text-ember" : "text-muted-strong"
                      }`}
                    >
                      0{index + 1}
                    </span>
                    <span
                      className={`font-display text-2xl font-light ${
                        route === item.route ? "text-ink" : "text-navy/80"
                      }`}
                    >
                      {t.nav[item.key]}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="text-muted-strong transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </motion.a>
              ))}
            </nav>

            <div className="flex items-center justify-between gap-4 border-t border-line/70 px-6 py-5">
              <LanguageSelector />
              <div className="flex items-center gap-4">
                <a
                  href="#/settings"
                  onClick={() => onNavigate("settings")}
                  className="btn-quiet min-h-11"
                >
                  <SlidersHorizontal size={13} strokeWidth={1.5} aria-hidden="true" />
                  {t.nav.settings}
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
