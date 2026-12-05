import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { lazy, Suspense, useEffect, useState } from "react";
import { Ambient } from "./components/Ambient";
import { AuthGate } from "./components/AuthGate";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ScrollProgress } from "./components/ScrollProgress";
import { Footer } from "./components/Footer";
import { MiniPlayer } from "./components/MiniPlayer";
import { NotificationToasts } from "./components/NotificationToasts";
import { Navbar } from "./components/Navbar";
import { site } from "./data/site";
import { AuthProvider } from "./hooks/useAuth";
import { useHashRoute } from "./hooks/useHashRoute";
import { LanguageProvider, useLanguage } from "./hooks/useLanguage";
import { MemoriesProvider } from "./hooks/useMemories";
import { MusicPlayerProvider } from "./hooks/useMusicPlayer";
import { TracksProvider } from "./hooks/useTracks";
import { NotesProvider } from "./hooks/useNotes";
import { NotificationsProvider } from "./hooks/useNotifications";
import { SettingsProvider } from "./hooks/useSettings";
import { roomChange } from "./lib/motion";
import { recoveryLink } from "./lib/supabase";
import { Dashboard } from "./pages/Dashboard";
import { Landing } from "./pages/Landing";
import { NotFound } from "./pages/NotFound";

// The dashboard is the room you land in, so it stays in the entry bundle. The
// other sections load the first time they are opened.
const Letters = lazy(() => import("./pages/Letters").then((m) => ({ default: m.Letters })));
const Memories = lazy(() => import("./pages/Memories").then((m) => ({ default: m.Memories })));
const Notes = lazy(() => import("./pages/Notes").then((m) => ({ default: m.Notes })));
const Playlist = lazy(() => import("./pages/Playlist").then((m) => ({ default: m.Playlist })));
const Settings = lazy(() => import("./pages/Settings").then((m) => ({ default: m.Settings })));

/** The threshold is shown once per tab, not once per reload. */
const ENTERED_KEY = "abt.entered";


/** A password link opens onto the form itself, not the threshold page. */
const arrivedFromLink = recoveryLink.kind !== "none";

function readEntered(): boolean {
  try {
    return window.sessionStorage.getItem(ENTERED_KEY) === "1";
  } catch {
    return false;
  }
}

function PageFallback() {
  return (
    <div className="page" aria-busy="true">
      {/* A room being set in type: the running head first, then the sheets. */}
      <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
        <span className="h-2.5 w-28 bg-line/60" />
        <span className="h-2.5 w-14 bg-line/45" />
      </div>
      <div className="mt-9 h-2.5 w-20 bg-line/50" />
      <div className="mt-4 h-9 w-2/3 max-w-md bg-line/40" />
      <div className="pending mt-10 h-32" />
      <div className="pending mt-3 h-32" />
    </div>
  );
}

function Experience() {
  const [entered, setEntered] = useState(() => readEntered() || arrivedFromLink);
  const [route, navigate, direction] = useHashRoute();
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!entered) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route, entered]);

  // Each room names itself in the tab and in history.
  useEffect(() => {
    if (!entered) {
      document.title = site.title;

      return;
    }

    document.title =
      route === "dashboard"
        ? site.title
        : route === "not-found"
          ? `${t.notFound.title} — ${site.title}`
          : `${t.nav[route]} — ${site.title}`;
  }, [entered, route, t]);

  // Both sheets of one change get the same instructions, so they turn together.
  const swap = { direction, reduced: Boolean(reduceMotion) };
  // The cover only ever opens forward, into the archive.
  const opening = { direction: 1, reduced: Boolean(reduceMotion) };

  const enter = () => {
    setEntered(true);

    try {
      window.sessionStorage.setItem(ENTERED_KEY, "1");
    } catch {
      // Still entered for this render; the flag only helps across reloads.
    }
  };

  // The cover and the archive are two leaves of the same volume. Leaving the
  // cover, it lifts away to the left and the archive is set down from the
  // right; `mode="wait"` lets the cover finish leaving before the rooms mount,
  // and reduced motion keeps the crossfade with no offsets at all.
  return (
    <AnimatePresence mode="wait" initial={false} custom={opening}>
      {!entered ? (
        <motion.div
          key="cover"
          data-leaf="cover"
          custom={opening}
          variants={roomChange}
          initial={false}
          animate="center"
          exit="leave"
        >
          <Landing onEnter={enter} />
        </motion.div>
      ) : (
        <motion.div
          key="archive"
          data-leaf="archive"
          custom={opening}
          variants={roomChange}
          initial="enter"
          animate="center"
          className="relative flex min-h-[100svh] flex-col"
        >
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById("main");
          main?.focus();
          main?.scrollIntoView({ block: "start" });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border focus:border-ink focus:bg-surface focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-medium focus:text-ink"
      >
        {t.common.skipToContent}
      </a>

      <Ambient />
      <ScrollProgress />
      <div className="relative z-10 flex flex-1 flex-col">
        <AuthGate>
          <MemoriesProvider>
            <NotesProvider>
              <NotificationsProvider>
                <Navbar route={route} onNavigate={navigate} />
                <NotificationToasts onNavigate={navigate} />

                <main id="main" tabIndex={-1} className="app-main flex-1 outline-none">
                  {/* A room leaves before the next is set down: it lifts away
                      the way the reader came, and the new sheet settles from
                      the way they are going. `custom` is passed to the exit
                      too, so both leaves turn the same way. */}
                  <AnimatePresence mode="wait" initial={false} custom={swap}>
                  <motion.div
                    key={route}
                    custom={swap}
                    variants={roomChange}
                    initial="enter"
                    animate="center"
                    exit="leave"
                  >
                    <ErrorBoundary>
                      <Suspense fallback={<PageFallback />}>
                        {route === "dashboard" && <Dashboard onNavigate={navigate} />}
                        {route === "letters" && <Letters />}
                        {route === "memories" && <Memories />}
                        {route === "playlist" && <Playlist />}
                        {route === "notes" && <Notes />}
                        {route === "settings" && <Settings />}
                        {route === "not-found" && <NotFound onNavigate={navigate} />}
                      </Suspense>
                    </ErrorBoundary>
                  </motion.div>
                  </AnimatePresence>
                </main>

                <Footer />
                <div
                  aria-hidden="true"
                  className="h-[calc(4rem+env(safe-area-inset-bottom,0px))]"
                />
                <MiniPlayer onOpenPlaylist={() => navigate("playlist")} />
              </NotificationsProvider>
            </NotesProvider>
          </MemoriesProvider>
        </AuthGate>
      </div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <AuthProvider>
          <SettingsProvider>
            <TracksProvider>
              <MusicPlayerProvider>
                <ErrorBoundary>
                  <Experience />
                </ErrorBoundary>
              </MusicPlayerProvider>
            </TracksProvider>
          </SettingsProvider>
        </AuthProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
