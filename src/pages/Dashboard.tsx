import { ArrowUpRight, Images, Mail, Music2, SlidersHorizontal } from "lucide-react";
import { useMemo, type ComponentType } from "react";
import { Clock } from "../components/Clock";
import { CountUp } from "../components/CountUp";
import { Blossom, CornerTicks, DuetSeal, VineLines } from "../components/Marks";
import { Plate } from "../components/Plate";
import { Reveal } from "../components/Reveal";
import { TypingText } from "../components/TypingText";
import { art } from "../data/art";
import { site } from "../data/site";
import { useAuth } from "../hooks/useAuth";
import type { Route } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import { useNoteAuthorName } from "../hooks/useNoteAuthorName";
import { useNotes } from "../hooks/useNotes";
import { useNotifications } from "../hooks/useNotifications";
import { useNow } from "../hooks/useNow";
import { useSettings } from "../hooks/useSettings";
import {
  civilMs,
  formatClockInZone,
  formatDate,
  greetingKey,
  parseISODate,
  zonedDateKey,
  zonedParts,
} from "../utils/format";

interface DashboardProps {
  onNavigate: (route: Route) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { t, locale } = useLanguage();
  const { role } = useAuth();
  const { settings } = useSettings();
  // Update every minute (60,000ms): Clock handles its own 1s tick independently,
  // preventing 60 unnecessary full-tree Dashboard re-renders per minute.
  const now = useNow(60_000);
  const { notes, loading: notesLoading, error: notesError } = useNotes();
  const noteAuthor = useNoteAuthorName();
  const { waiting } = useNotifications();
  // The soonest seal is the one worth counting toward; the rest are a count.
  const [nextSeal, ...otherSeals] = waiting;

  // Greet whoever is signed in: the owner seat by one name, the member by another.
  const name = (role && site.greetings[role]) || settings.recipient.trim() || site.names.recipient;
  const start = parseISODate(settings.startDate);
  const validStart = !Number.isNaN(start.getTime());

  // Both people read the same clock: the shared zone decides what day it is,
  // so the counter cannot disagree by a day across devices.
  const zone = settings.timezone;
  const zoneNow = zonedParts(now, zone) ?? {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds(),
  };
  const startParts = validStart
    ? { year: start.getFullYear(), month: start.getMonth() + 1, day: start.getDate() }
    : null;

  const elapsedMs = startParts ? civilMs(zoneNow) - civilMs(startParts) : Number.NaN;
  const started = validStart && elapsedMs > 0;

  const days = started ? Math.floor(elapsedMs / 86_400_000) : 0;
  const hours = started ? Math.floor(elapsedMs / 3_600_000) % 24 : 0;
  const minutes = started ? Math.floor(elapsedMs / 60_000) % 60 : 0;

  // The countdown rolls to next year on the day itself, so the day is caught
  // here: same month and day as the start, at least one year later.
  const isAnniversary =
    started &&
    startParts !== null &&
    zoneNow.month === startParts.month &&
    zoneNow.day === startParts.day;
  const yearsTogether = isAnniversary && startParts ? zoneNow.year - startParts.year : 0;
  const todayKey = zonedDateKey(now, zone);
  // Notes arrive newest first, so the first one written today is the one to open.
  const todayNote = notes.find(
    (note) => zonedDateKey(new Date(note.created_at), zone) === todayKey,
  );
  // One door: read what was written today, or write the first note of the day.
  const openTodayNote = () => {
    if (todayNote) {
      window.location.hash = `#/notes?id=${encodeURIComponent(todayNote.id)}`;
      return;
    }
    onNavigate("notes");
  };

  const daysInYear =
    new Date(Date.UTC(zoneNow.year, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
  const dayOfYear =
    Math.floor(
      (civilMs(zoneNow) - civilMs({ year: zoneNow.year, month: 1, day: 1 })) / 86_400_000,
    ) + 1;
  const dailyMessages = t.dashboard.daily.messages;
  const dailyMessage = dailyMessages[(dayOfYear - 1) % dailyMessages.length];

  let nextAnniversaryISO: string | null = null;
  let countdown: string = "—";
  if (validStart && startParts) {
    if (!started) {
      countdown = t.dashboard.anniversary.notStarted(
        Math.max(1, Math.ceil(-elapsedMs / 86_400_000)),
      );
    } else {
      const today = Date.UTC(zoneNow.year, zoneNow.month - 1, zoneNow.day) / 86_400_000;
      let next = Date.UTC(zoneNow.year, startParts.month - 1, startParts.day) / 86_400_000;
      if (next <= today) {
        next = Date.UTC(zoneNow.year + 1, startParts.month - 1, startParts.day) / 86_400_000;
      }
      const left = next - today;
      countdown =
        left <= 0 ? t.dashboard.anniversary.today : t.dashboard.anniversary.daysLeft(left);
      nextAnniversaryISO = new Date(next * 86_400_000).toISOString().slice(0, 10);
    }
  }

  // Look for a throwback note from this exact calendar day in a past year or month
  const throwback = useMemo(() => {
    if (notes.length === 0) return null;
    // 1. Same month and day in a previous year
    for (const note of notes) {
      const parts = zonedParts(new Date(note.created_at), zone);
      if (!parts) continue;
      if (parts.month === zoneNow.month && parts.day === zoneNow.day && parts.year < zoneNow.year) {
        const yearsAgo = zoneNow.year - parts.year;
        return { note, label: t.dashboard.throwback.yearsAgo(yearsAgo) };
      }
    }
    // 2. Same day of month in a previous month
    for (const note of notes) {
      const parts = zonedParts(new Date(note.created_at), zone);
      if (!parts) continue;
      if (parts.day === zoneNow.day && (parts.year < zoneNow.year || parts.month < zoneNow.month)) {
        const monthsDiff = (zoneNow.year - parts.year) * 12 + (zoneNow.month - parts.month);
        if (monthsDiff >= 1) {
          return { note, label: t.dashboard.throwback.monthsAgo(monthsDiff) };
        }
      }
    }
    return null;
  }, [notes, zone, zoneNow.year, zoneNow.month, zoneNow.day, t.dashboard.throwback]);

  const systemRows = [
    [t.dashboard.system.statusLabel, t.dashboard.system.statusValue],
    [t.dashboard.system.signalLabel, t.dashboard.system.signalValue],
    [t.dashboard.system.archiveLabel, t.dashboard.system.archiveValue],
    [t.dashboard.system.locationLabel, t.dashboard.system.locationValue],
  ];

  const quickLinks: {
    route: Route;
    icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
    title: string;
    description: string;
    /** Which of the two voices the door belongs to; nothing for the quiet ones. */
    tone: "id-subaru" | "id-saku" | "id-shared" | "";
  }[] = [
    {
      route: "letters",
      icon: Mail,
      title: t.dashboard.quick.letters,
      description: t.dashboard.quick.lettersDesc,
      tone: "id-subaru",
    },
    {
      route: "memories",
      icon: Images,
      title: t.dashboard.quick.memories,
      description: t.dashboard.quick.memoriesDesc,
      tone: "id-shared",
    },
    {
      route: "playlist",
      icon: Music2,
      title: t.dashboard.quick.playlist,
      description: t.dashboard.quick.playlistDesc,
      tone: "id-saku",
    },
    {
      route: "settings",
      icon: SlidersHorizontal,
      title: t.dashboard.quick.settings,
      description: t.dashboard.quick.settingsDesc,
      tone: "",
    },
  ];

  return (
    <div className="page">
      <section className="duet-ground relative grid gap-9 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-stretch lg:gap-12">
        <VineLines className="pointer-events-none absolute -right-6 -top-16 hidden h-[300px] w-[180px] text-periwinkle/40 xl:block" />
        <div className="hero-halo">
          <p className="label flex items-center gap-2.5">
            <DuetSeal className="h-4 w-8 shrink-0" />
            {t.dashboard.eyebrow}
          </p>

          <h1 className="mt-6 min-h-[1.2em] font-display text-[clamp(2rem,5vw,3.4rem)] font-extralight leading-[1.08] text-ink">
            <TypingText
              text={t.dashboard.greeting[greetingKey(now.getHours())](name)}
              speed={38}
              delay={250}
            />
          </h1>

          <p className="jp mt-2.5 text-sm tracking-[0.32em] text-muted-strong">{t.dashboard.jp}</p>
          {/* A measure the sentence can end in, instead of one orphaned word. */}
          <p className="mt-4 max-w-[46ch] text-[13.5px] leading-[1.9] text-muted-strong">
            {t.dashboard.intro}
          </p>

          {/* Two prints from the archive, left on the desk for today. They sit
              on one baseline, the smaller one nudged up, so the pair reads as
              placed rather than as two images that happen to be next to each
              other. */}
          <div className="mt-7 flex items-end gap-4">
            <div
              className="settle print-lift mb-3 w-[42%] max-w-[156px]"
              style={{ animationDelay: "140ms" }}
            >
              <Plate
                src={art.winter}
                caption="winter, together."
                tilt="-2deg"
                tape
                className="identity id-subaru w-full"
              />
            </div>
            <div
              className="settle print-lift w-[42%] max-w-[156px]"
              style={{ animationDelay: "300ms" }}
            >
              <Plate
                src={art.faces}
                caption="so close."
                tilt="1.6deg"
                tape
                className="identity id-saku w-full"
              />
            </div>
          </div>
          {/* The two voices meet here, across the whole column, rather than
              stopping in mid-air under the prints. */}
          <div aria-hidden="true" className="duet-rule rule-draw mt-7 opacity-80" />
        </div>

        {/* The panel is on the first screen, so it settles on arrival instead
            of waiting for a scroll reveal — one less blurred layer on a phone. */}
        <div className="settle lg:h-full" style={{ animationDelay: "80ms" }}>
          <aside className="identity id-saku surface hud-grid id-hair flex h-full flex-col p-6 sm:p-7">
            <CornerTicks className="inset-0" />
            <div className="flex items-center justify-between">
              <p className="label">{t.dashboard.nowLabel}</p>
              <span aria-hidden="true" className="flex items-center gap-1">
                <span className="signal-dot h-1 w-1 rounded-full bg-cyan" />
                <span className="h-1 w-1 rounded-full bg-cyan/70" />
                <span className="h-1 w-1 rounded-full bg-ember/80" />
              </span>
            </div>

            {/* The dial sits in the middle of whatever height the sheet has:
                the label holds the top, the readouts hold the lower edge, and
                the clock keeps the room between them. */}
            <div
              className="settle flex flex-1 items-center py-6"
              style={{ animationDelay: "240ms" }}
            >
              <Clock size="lg" showDate />
            </div>

            {/* The readouts arrive one after another, like lines printing out. */}
            <div className="pt-2">
              <div
                className="settle flex items-center gap-2.5 border-t border-line/60 pt-4"
                style={{ animationDelay: "360ms" }}
              >
                <span
                  aria-hidden="true"
                  className="signal-dot h-1.5 w-1.5 rounded-full bg-ember/80"
                />
                <p className="label text-[10px] tracking-[0.22em] text-navy/70">
                  {t.dashboard.system.statusLabel}
                </p>
                <span aria-hidden="true" className="h-px flex-1 bg-line/60" />
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-navy/75">
                  {t.dashboard.system.statusValue}
                </p>
              </div>

              <dl className="mt-1 divide-y divide-line/60">
                {systemRows.slice(1).map(([label, value], index) => (
                  <div
                    key={label}
                    className="settle flex items-baseline justify-between gap-4 py-3"
                    style={{ animationDelay: `${450 + index * 70}ms` }}
                  >
                    <dt className="label text-[10px] tracking-[0.16em]">{label}</dt>
                    <dd className="text-right font-mono text-[11px] uppercase tracking-[0.14em] text-navy/85">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Reveal>
          <div className="identity id-subaru id-sheet hover-lift group relative flex h-full flex-col justify-between overflow-hidden p-7 sm:p-8">
            <CornerTicks className="inset-0" />
            <div className="flex items-center justify-between">
              <p className="label">{t.dashboard.daily.label}</p>
              <span className="font-mono text-[10px] tabular-nums tracking-[0.16em] text-muted-strong">
                {String(dayOfYear).padStart(3, "0")} / {daysInYear}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="id-rail absolute inset-y-6 left-0 w-[2px]"
            />

            <blockquote className="mt-7 pl-5 sm:pl-6">
              <span
                aria-hidden="true"
                className="inline-block font-display text-2xl leading-none text-rose/70 transition-colors duration-700 group-hover:text-rose"
              >
                “
              </span>
              <p className="mt-1 font-serif text-[1.45rem] italic leading-[1.45] text-ink sm:text-[1.75rem]">
                <TypingText text={dailyMessage} speed={26} delay={600} />
              </p>
            </blockquote>

            <div className="mt-7 flex items-center gap-3 pl-5 sm:pl-6">
              <span aria-hidden="true" className="h-px w-8 bg-rose/70" />
              <span className="label text-[10px] tracking-[0.22em] text-muted-strong">
                {t.dashboard.daily.signature}
              </span>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="identity id-saku id-sheet relative h-full overflow-hidden p-7">
            <Blossom className="pointer-events-none absolute right-6 top-6 h-7 w-7 text-periwinkle/45" />
            <p className="label">{t.dashboard.together.label}</p>

            <div className="mt-4 flex items-baseline gap-3">
              <CountUp
                value={days}
                className="font-display text-[3.75rem] font-extralight leading-none tabular-nums text-ink"
              />
              <span className="pb-1 text-[11px] uppercase tracking-[0.2em] text-muted-strong">
                {t.dashboard.together.days}
              </span>
            </div>
            <p className="label mt-3 text-[9px]">
              {t.dashboard.together.since(formatDate(settings.startDate, locale))}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line/60 pt-4">
              <div>
                <dt className="label text-[9px]">{t.dashboard.together.hours}</dt>
                <dd className="mt-1 font-display text-2xl font-light tabular-nums text-navy">
                  {String(hours).padStart(2, "0")}
                </dd>
              </div>
              <div>
                <dt className="label text-[9px]">{t.dashboard.together.minutes}</dt>
                <dd className="mt-1 font-display text-2xl font-light tabular-nums text-navy">
                  {String(minutes).padStart(2, "0")}
                </dd>
              </div>
            </dl>

            {nextSeal && (
              <button
                type="button"
                onClick={() => onNavigate("letters")}
                className="group mt-5 block w-full border-t border-line/60 pt-4 text-left"
              >
                <span className="label flex items-center justify-between gap-3 text-[9px]">
                  {t.dashboard.sealed.label}
                  <ArrowUpRight
                    size={11}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-muted-strong transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy"
                  />
                </span>
                <span className="mt-1.5 block truncate font-display text-lg font-light leading-snug text-navy">
                  {nextSeal.title}
                </span>
                <span className="label mt-1 block text-[9px]">
                  {t.dashboard.sealed.opensOn(formatDate(nextSeal.opensOn, locale))}
                  {otherSeals.length > 0
                    ? ` · ${t.dashboard.sealed.more(otherSeals.length)}`
                    : ""}
                </span>
              </button>
            )}

            <span aria-hidden="true" className="duet-rule mt-6 block opacity-80" />

            <div className="pt-5">
              <p className="label">
                {isAnniversary
                  ? t.dashboard.anniversary.dayLabel
                  : t.dashboard.anniversary.label}
              </p>
              {isAnniversary ? (
                <div className="relative mt-3 overflow-hidden border-t border-rose/30 pt-4">
                  <Blossom className="blossom-drift pointer-events-none absolute -right-2 -top-3 h-20 w-20 text-rose/25" />
                  <span className="inline-flex items-center gap-2 border border-rose/45 bg-rose-wash/70 px-3 py-1">
                    <span
                      aria-hidden="true"
                      className="signal-dot h-1 w-1 rounded-full bg-ember"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-rose-deep">
                      {t.dashboard.anniversary.milestone(days)}
                    </span>
                  </span>
                  <p className="mt-3 max-w-[15rem] font-display text-xl font-light leading-snug text-ink">
                    {t.dashboard.anniversary.years(yearsTogether)}
                  </p>
                  <button
                    type="button"
                    onClick={openTodayNote}
                    className="btn-quiet mt-3 min-h-11 text-[9px]"
                  >
                    {todayNote
                      ? t.dashboard.anniversary.openNote
                      : t.dashboard.anniversary.writeNote}
                    <ArrowUpRight size={11} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <>
                  <p className="mt-2 font-display text-xl font-light text-navy">{countdown}</p>
                  {nextAnniversaryISO && started && (
                    <p className="label mt-1.5 text-[9px]">
                      {formatDate(nextAnniversaryISO, locale)}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {throwback && (
        <section className="page-section">
          <Reveal>
            <div className="identity id-shared id-sheet hover-lift group relative overflow-hidden p-6 sm:p-8">
              <CornerTicks className="inset-0" />
              <Blossom className="pointer-events-none absolute right-6 top-6 h-8 w-8 text-periwinkle/30" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="label flex items-center gap-2">
                  <span aria-hidden="true" className="signal-dot h-1.5 w-1.5 rounded-full bg-ember" />
                  {t.dashboard.throwback.label}
                  <span aria-hidden="true" className="h-px w-4 bg-line" />
                  <span className="font-mono text-[9px] text-rose-deep">{throwback.label}</span>
                </p>
                <span className="jp text-[10px] tracking-[0.2em] text-muted-strong">
                  {t.dashboard.throwback.jp}
                </span>
              </div>

              <blockquote className="mt-4 border-l border-rose/50 pl-4 sm:pl-5">
                <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink sm:text-xl">
                  “{throwback.note.body}”
                </p>
                <footer className="label mt-3 text-[9px]">
                  {noteAuthor(throwback.note)} ·{" "}
                  {formatDate(zonedDateKey(new Date(throwback.note.created_at), zone), locale)}
                  {" · "}
                  {formatClockInZone(new Date(throwback.note.created_at), locale, zone)}
                </footer>
              </blockquote>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate("notes")}
                  className="btn-quiet text-[9px]"
                >
                  {t.dashboard.throwback.viewNotes}
                  <ArrowUpRight size={11} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      <section className="page-section">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="label">{t.notes.latest}</p>
          <button
            type="button"
            onClick={() => onNavigate("notes")}
            className="btn-quiet"
          >
            {t.notes.viewAll}
            <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {notesLoading ? (
          <div className="mt-5 grid gap-3 md:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-36 animate-pulse border border-line/60 bg-surface/30"
              />
            ))}
          </div>
        ) : notesError ? (
          <p className="mt-5 text-[12px] text-muted-strong">{t.notes.loadError}</p>
        ) : notes.length === 0 ? (
          <div className="mt-5 border border-dashed border-line/80 bg-surface/25 p-6">
            <p className="font-display text-lg font-light text-ink">{t.notes.empty}</p>
            <p className="mt-1 text-[12px] text-muted-strong">{t.notes.emptyHint}</p>
            <button
              type="button"
              onClick={() => onNavigate("notes")}
              className="btn-quiet mt-4"
            >
              {t.notes.composerTitle}
              <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {notes.slice(0, 3).map((note) => (
              <article
                key={note.id}
                className={`identity ${
                  note.kind === "love" ? "id-subaru" : "id-saku"
                } id-sheet hover-lift rail flex flex-col justify-between p-5`}
              >
                <div>
                  <p className="label flex items-center gap-2 text-[9px]">
                    <span
                      aria-hidden="true"
                      className="id-dot h-1 w-1 rounded-full"
                    />
                    {note.kind === "love" ? t.notes.kindLove : t.notes.kindDaily}
                  </p>
                  <p className="mt-4 line-clamp-4 whitespace-pre-wrap text-[13px] leading-relaxed text-navy/85">
                    {note.body}
                  </p>
                </div>
                <p className="label mt-5 text-[9px]">
                  {noteAuthor(note)} ·{" "}
                  {formatDate(zonedDateKey(new Date(note.created_at), zone), locale)}
                  {" · "}
                  {formatClockInZone(new Date(note.created_at), locale, zone)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="page-section">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="label">{t.dashboard.quick.label}</p>
          <p className="text-xs text-muted-strong">{t.dashboard.quick.subtitle}</p>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link, index) => {
            const Icon = link.icon;
            return (
              <Reveal key={link.route} delay={index * 0.06}>
                <button
                  type="button"
                  onClick={() => onNavigate(link.route)}
                  className={`identity ${link.tone} id-sheet hover-lift sheen press rail group flex h-full w-full flex-col justify-between p-5 text-left`}
                >
                  <span className="flex items-start justify-between">
                    <Icon
                      size={16}
                      strokeWidth={1.4}
                      className="text-navy/70 transition-colors group-hover:text-ink"
                    />
                    <span aria-hidden="true" className="serial id-deep">
                      0{index + 1}
                    </span>
                  </span>
                  <span className="mt-7 block">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-light text-ink">
                        {link.title}
                      </span>
                      <ArrowUpRight
                        size={13}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="shrink-0 text-muted-strong transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy"
                      />
                    </span>
                    <span className="mt-1.5 block text-[11px] leading-relaxed text-muted-strong">
                      {link.description}
                    </span>
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}
