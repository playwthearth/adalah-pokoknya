import { ArrowUpRight, Images, Mail, Music2, SlidersHorizontal } from "lucide-react";
import { useMemo, type ComponentType } from "react";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { Clock } from "../components/Clock";
import { EmptyState } from "../components/EmptyState";
import { PendingRows } from "../components/Pending";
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
  formatLongDate,
  greetingKey,
  isAnniversaryDate,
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
    started && startParts !== null && isAnniversaryDate(zoneNow, startParts);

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

    // Same month and day in a past year, else the same day a month back.
    for (const note of notes) {
      const parts = zonedParts(new Date(note.created_at), zone);

      if (!parts) continue;

      if (parts.month === zoneNow.month && parts.day === zoneNow.day && parts.year < zoneNow.year) {
        const yearsAgo = zoneNow.year - parts.year;

        return { note, label: t.dashboard.throwback.yearsAgo(yearsAgo) };
      }
    }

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
  }[] = [
    {
      route: "letters",
      icon: Mail,
      title: t.dashboard.quick.letters,
      description: t.dashboard.quick.lettersDesc,
    },
    {
      route: "memories",
      icon: Images,
      title: t.dashboard.quick.memories,
      description: t.dashboard.quick.memoriesDesc,
    },
    {
      route: "playlist",
      icon: Music2,
      title: t.dashboard.quick.playlist,
      description: t.dashboard.quick.playlistDesc,
    },
    {
      route: "settings",
      icon: SlidersHorizontal,
      title: t.dashboard.quick.settings,
      description: t.dashboard.quick.settingsDesc,
    },
  ];

  return (
    <div className="page stagger-page">
      <div className="dateline">
        <time dateTime={todayKey}>{formatLongDate(now, locale)}</time>
        <span className="jp text-[12px] text-muted-strong">{t.dashboard.jp}</span>
      </div>

      <section className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)] lg:gap-16 lg:pt-12">
        <div>
          <p className="label">{t.dashboard.eyebrow}</p>
          <h1 className="mt-4 max-w-[18ch] text-[clamp(2.4rem,5.4vw,4.1rem)] font-normal leading-[0.98] tracking-[-0.02em] text-ink">
            {t.dashboard.greeting[greetingKey(now.getHours())](name)}
          </h1>
          <p className="mt-6 max-w-[48ch] text-[15px] leading-[1.75] text-muted-strong">
            {t.dashboard.intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={openTodayNote} className="btn-solid group">
              {todayNote
                ? t.dashboard.anniversary.openNote
                : t.dashboard.anniversary.writeNote}
              <ArrowUpRight
                size={14}
                strokeWidth={1.6}
                aria-hidden="true"
                className="t-move group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </button>
            <button type="button" onClick={() => onNavigate("notes")} className="btn-line">
              {t.notes.viewAll}
            </button>
          </div>
        </div>

                    <aside className="surface p-6 sm:p-7">
          <p className="label">{t.dashboard.nowLabel}</p>
          <Clock size="lg" showDate className="mt-5" />
          <dl className="mt-6 border-t border-line/80 bg-surface/40">
            {systemRows.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 border-b border-line/80 py-2.5 last:border-b-0"
              >
                <dt className="label">{label}</dt>
                <dd className="text-right text-[12px] font-medium text-navy">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <section className="page-section grid gap-10 border-t border-line pt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
        <div>
          <p className="label">{t.dashboard.daily.label}</p>
          <blockquote className="mt-4 max-w-[30ch] font-display text-[clamp(1.6rem,2.6vw,2.15rem)] italic leading-[1.35] text-ink">
            “{dailyMessage}”
          </blockquote>
          <p className="mt-5 text-[12.5px] text-muted-strong">
            {t.dashboard.daily.signature}
            <span aria-hidden="true" className="px-2 text-line">
              /
            </span>
            <span className="tabular-nums">
              {dayOfYear} / {daysInYear}
            </span>
          </p>
        </div>

        <div className="border-line lg:border-l lg:pl-10">
          <p className="label">{t.dashboard.together.label}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="font-display text-[clamp(3.5rem,7vw,5rem)] leading-[0.9] tabular-nums text-ink">
              <AnimatedNumber value={days} />
            </p>
            <div>
              <p className="text-[13px] font-medium text-navy">{t.dashboard.together.days}</p>
              <p className="label mt-1">
                {t.dashboard.together.since(formatDate(settings.startDate, locale))}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div>
              <p className="label">{t.dashboard.together.hours}</p>
              <p className="mt-1 font-display text-[1.75rem] leading-none tabular-nums text-navy">
                {String(hours).padStart(2, "0")}
              </p>
            </div>
            <div>
              <p className="label">{t.dashboard.together.minutes}</p>
              <p className="mt-1 font-display text-[1.75rem] leading-none tabular-nums text-navy">
                {String(minutes).padStart(2, "0")}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <p className="label">
              {isAnniversary
                ? t.dashboard.anniversary.dayLabel
                : t.dashboard.anniversary.label}
            </p>
            {isAnniversary ? (
              <div className="mt-2">
                <p className="font-display text-[1.55rem] leading-snug text-ink">
                  {t.dashboard.anniversary.years(yearsTogether)}
                </p>
                <p className="mt-1 text-[12.5px] text-ember">
                  {t.dashboard.anniversary.milestone(days)}
                </p>
                <button type="button" onClick={openTodayNote} className="btn-quiet mt-3 min-h-11">
                  {todayNote
                    ? t.dashboard.anniversary.openNote
                    : t.dashboard.anniversary.writeNote}
                  <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <p className="font-display text-[1.55rem] leading-snug text-ink">{countdown}</p>
                {nextAnniversaryISO && started && (
                  <p className="label">{formatDate(nextAnniversaryISO, locale)}</p>
                )}
              </div>
            )}
          </div>

          {nextSeal && (
            <button
              type="button"
              onClick={() => onNavigate("letters")}
              className="group mt-6 flex w-full items-start justify-between gap-4 border-t border-line pt-5 text-left"
            >
              <span className="min-w-0">
                <span className="label block">{t.dashboard.sealed.label}</span>
                <span className="mt-1 block truncate font-display text-[1.2rem] text-ink">
                  {nextSeal.title}
                </span>
                <span className="mt-1 block text-[12px] text-muted-strong">
                  {t.dashboard.sealed.opensOn(formatDate(nextSeal.opensOn, locale))}
                  {otherSeals.length > 0 ? `, ${t.dashboard.sealed.more(otherSeals.length)}` : ""}
                </span>
              </span>
              <ArrowUpRight
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className="mt-1 shrink-0 text-muted-strong transition-colors group-hover:text-ink"
              />
            </button>
          )}
        </div>
      </section>

      {throwback && (
        <section className="page-section">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="label">
              {t.dashboard.throwback.label}
              <span aria-hidden="true" className="px-2 text-line">
                /
              </span>
              <span className="text-navy">{throwback.label}</span>
            </p>
            <span className="jp text-[11px] text-muted-strong">{t.dashboard.throwback.jp}</span>
          </div>

          <blockquote className="mt-4 border-l-2 border-ember pl-5">
            <p className="max-w-[62ch] whitespace-pre-wrap font-display text-[1.2rem] leading-[1.6] text-ink">
              {throwback.note.body}
            </p>
            <footer className="mt-3 text-[12px] text-muted-strong">
              {noteAuthor(throwback.note)},{" "}
              {formatDate(zonedDateKey(new Date(throwback.note.created_at), zone), locale)},{" "}
              {formatClockInZone(new Date(throwback.note.created_at), locale, zone)}
            </footer>
          </blockquote>

          <button
            type="button"
            onClick={() => onNavigate("notes")}
            className="btn-quiet mt-4 min-h-11"
          >
            {t.dashboard.throwback.viewNotes}
            <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </section>
      )}

      <section className="page-section">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="font-display text-[1.45rem] text-ink">{t.notes.latest}</h2>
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
          <PendingRows rows={3} height="row" className="mt-4" />
        ) : notesError ? (
          <p className="notice mt-4">{t.notes.loadError}</p>
        ) : notes.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={t.notes.empty}
              hint={t.notes.emptyHint}
              action={
                <button type="button" onClick={() => onNavigate("notes")} className="btn-line">
                  {t.notes.composerTitle}
                  <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
                </button>
              }
            />
          </div>
        ) : (
          <ul>
            {notes.slice(0, 3).map((note) => (
              <li key={note.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => onNavigate("notes")}
                  className="rail group grid w-full gap-x-6 gap-y-1.5 py-4 pl-4 text-left sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-baseline"
                >
                  <span className="label">
                    {note.kind === "love" ? t.notes.kindLove : t.notes.kindDaily}
                    <span className="mt-1 block font-normal text-muted-strong">
                      {formatDate(
                        zonedDateKey(new Date(note.created_at), zone),
                        locale,
                      )}
                    </span>
                  </span>
                  <span className="line-clamp-2 min-w-0 text-[14px] leading-relaxed text-navy">
                    {note.body}
                  </span>
                  <ArrowUpRight
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="hidden shrink-0 text-muted-strong transition-colors group-hover:text-ink sm:block"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="page-section border-t border-line pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-[1.45rem] text-ink">{t.dashboard.quick.label}</h2>
          <p className="label">{t.dashboard.quick.subtitle}</p>
        </div>

        <div className="mt-4 grid gap-x-12 sm:grid-cols-2">
          {quickLinks.map((link) => {
            const Icon = link.icon;

            return (
              <button
                key={link.route}
                type="button"
                onClick={() => onNavigate(link.route)}
                className="rail group flex items-start gap-4 border-b border-line py-5 pl-4 text-left"
              >
                <Icon
                  size={17}
                  strokeWidth={1.4}
                  aria-hidden="true"
                  className="mt-1 shrink-0 text-muted-strong transition-colors group-hover:text-ink"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.2rem] leading-tight text-ink">
                    {link.title}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-muted-strong">
                    {link.description}
                  </span>
                </span>
                <ArrowUpRight
                  size={14}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="mt-1 shrink-0 text-muted-strong transition-colors group-hover:text-ink"
                />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
