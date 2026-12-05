import { motion } from "framer-motion";
import { Bookmark, Loader2, Plus, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { PendingRows } from "../components/Pending";
import { EnvelopeIntro } from "../components/EnvelopeIntro";
import { LetterCard } from "../components/LetterCard";
import { LetterEditor } from "../components/LetterEditor";
import { LetterReader } from "../components/LetterReader";
import { Reveal } from "../components/Reveal";
import { SectionHeader } from "../components/SectionHeader";
import { letters as keptLetters } from "../data/letters";
import { storageKeys } from "../data/site";
import { useAuth } from "../hooks/useAuth";
import { useFavorites } from "../hooks/useFavorites";
import { getHashParam, useHashParam } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import { useLetters } from "../hooks/useLetters";
import { useNotifications } from "../hooks/useNotifications";
import { useNow } from "../hooks/useNow";
import { useSettings } from "../hooks/useSettings";
import { EFFECTS, stagger } from "../lib/motion";
import type { Letter, LetterCategory } from "../types";
import { zonedDateKey } from "../utils/format";
import { isSealed } from "../utils/seal";

type Filter = "all" | LetterCategory;

/** Long enough to skip a keystroke, short enough to feel immediate. */
const SEARCH_DELAY_MS = 200;

export function Letters() {
  const { t } = useLanguage();
  const { userId } = useAuth();

  const { added, hidden, loading, error, refresh, addLetter, editLetter, deleteLetter } =
    useLetters();

  const favorites = useFavorites();
  const { settings } = useSettings();
  // Both people read the same morning: a seal follows the shared zone, not
  // whichever clock the device happens to be set to.
  const now = useNow(60_000);
  const today = zonedDateKey(now, settings.timezone);
  const { markSeen } = useNotifications();

  // Opening the room clears a letter from the bell, the way reading the archive
  // clears a memory.
  useEffect(() => {
    markSeen("letters");
  }, [markSeen]);

  const [filter, setFilter] = useState<Filter>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [needle, setNeedle] = useState("");
  const [openId, setOpenIdState] = useState<string | null>(() => getHashParam("id"));
  const [paramId, setParamId] = useHashParam("id");
  const [introId, setIntroId] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [editing, setEditing] = useState<Letter | null>(null);
  // The sheet that just came off the desk: the editor was covering the shelf
  // while it landed, so the shelf marks it once the editor is gone.
  const [justAdded, setJustAdded] = useState<string | null>(null);

  useEffect(() => {
    if (!justAdded) return;

    const timer = window.setTimeout(() => setJustAdded(null), 1600);

    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const saveLetter = async (draft: Parameters<typeof addLetter>[0]) => {
    const id = await addLetter(draft);

    setJustAdded(id);
  };

  const setOpenId = useCallback(
    (id: string | null) => {
      setOpenIdState(id);
      setParamId(id);
    },
    [setParamId],
  );

  // Sync hash deep-link when arriving or traversing history
  useEffect(() => {
    if (paramId && paramId !== openId) {
      setOpenIdState(paramId);
    } else if (!paramId && openId) {
      setOpenIdState(null);
    }
  }, [paramId, openId]);

  // Typing filters after a beat, not on every character.
  useEffect(() => {
    const timer = window.setTimeout(() => setNeedle(query.trim().toLowerCase()), SEARCH_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  // The letters kept in the repository come first; anything written in the app
  // is added to the same shelf, newest first.
  const sorted = useMemo(
    () =>
      [...keptLetters, ...added]
        .filter((letter) => !hidden.has(letter.id))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [added, hidden],
  );

  const searching = needle.length > 0;

  const visible = useMemo(
    () =>
      sorted.filter((letter) => {
        if (filter !== "all" && letter.category !== filter) return false;

        if (favoritesOnly && !favorites.ids.has(letter.id)) return false;

        if (!needle) return true;
        // Titles, words and collection names — in every language the letter holds.
        // A sealed letter is findable by its title only: its words are not out yet.
        const sealed = isSealed(letter.sealedUntil, today);

        const haystack = [
          ...Object.values(letter.title),
          ...(sealed ? [] : Object.values(letter.content)),
          t.letters.categories[letter.category],
          letter.category,
        ]
          .join(" ")
          .toLowerCase();

        return haystack.includes(needle);
      }),
    [sorted, filter, favoritesOnly, favorites.ids, needle, t.letters.categories, today],
  );

  const groups = useMemo(() => {
    const byYear = new Map<string, Letter[]>();

    for (const letter of visible) {
      const year = letter.date.slice(0, 4);
      const bucket = byYear.get(year);

      if (bucket) bucket.push(letter);
      else byYear.set(year, [letter]);
    }

    return [...byYear.entries()];
  }, [visible]);

  const active = sorted.find((letter) => letter.id === openId) ?? null;
  const reading = visible.length > 0 ? visible : sorted;
  const readingIndex = active ? reading.findIndex((letter) => letter.id === active.id) : -1;

  const showLetter = useCallback((id: string) => {
    let openedBefore = false;

    try {
      openedBefore = window.sessionStorage.getItem(storageKeys.letterEnvelope) === "1";
    } catch {
      // Storage blocked: the envelope simply opens every time.
    }

    if (openedBefore) setOpenId(id);
    else setIntroId(id);
  }, []);

  const finishIntro = useCallback(() => {
    const pending = introId;

    try {
      window.sessionStorage.setItem(storageKeys.letterEnvelope, "1");
    } catch {
      // Nothing to remember; the animation is harmless either way.
    }

    setIntroId(null);

    if (pending) setOpenId(pending);
  }, [introId]);

  const openLetter = useCallback(
    (id: string) => {
      // A sealed letter has no envelope to unfold: it goes straight to the knot.
      const letter = sorted.find((item) => item.id === id);

      if (letter && isSealed(letter.sealedUntil, today)) {
        setOpenId(id);

        return;
      }

      showLetter(id);
    },
    [showLetter, sorted, today],
  );

  const step = (delta: number) => {
    if (!active || readingIndex < 0) return;
    const next = reading[readingIndex + delta];

    if (next) openLetter(next.id);
  };

  const closeActive = () => setOpenId(null);

  const startEditing = (letter: Letter) => {
    setOpenId(null);
    setEditing(letter);
  };

  const clearSearch = () => setQuery("");

  const resetAll = () => {
    setQuery("");
    setNeedle("");
    setFilter("all");
    setFavoritesOnly(false);
  };

  // SAFETY: the dictionary carries exactly one entry per letter category.
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: t.letters.all, count: sorted.length },
    ...(Object.keys(t.letters.categories) as LetterCategory[]).map((key) => ({
      key,
      label: t.letters.categories[key],
      count: sorted.filter((letter) => letter.category === key).length,
    })),
  ];

  const narrowed = searching || filter !== "all" || favoritesOnly;

  return (
    <div className="page">
      <SectionHeader
        eyebrow={t.letters.eyebrow}
        title={t.letters.title}
        jp="手紙"
        description={t.letters.description}
        aside={<span className="label">{t.letters.count(sorted.length)}</span>}
      />

      {/* The tray: a search line, the shelf of bookmarks, and the pen. */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b border-line/80 pb-4">
        <div className="relative w-full max-w-md">
          <label htmlFor="letter-search" className="sr-only">
            {t.letters.searchLabel}
          </label>
          <Search
            size={13}
            strokeWidth={1.5}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong"
          />
          <input
            id="letter-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.letters.searchPlaceholder}
            className="field pl-9 pr-11 text-base sm:text-sm"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={t.letters.searchClear}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center text-muted-strong transition-colors hover:text-ink"
            >
              <X size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFavoritesOnly((current) => !current)}
            aria-pressed={favoritesOnly}
            className="chip"
          >
            <Bookmark
              size={12}
              strokeWidth={1.5}
              aria-hidden="true"
              fill={favoritesOnly ? "currentColor" : "none"}
            />
            {t.letters.favoritesOnly}
            <span className="chip-count tabular-nums">
              {favorites.loading ? "··" : String(favorites.ids.size).padStart(2, "0")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWriting(true)}
            className="btn-solid"
          >
            <Plus size={12} strokeWidth={1.5} aria-hidden="true" />
            {t.letters.add}
          </button>
        </div>
      </div>

      {/* Collections read as index tabs, each with its count. */}
      <div
        className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"
        role="group"
        aria-label={t.letters.all}
      >
        {filters.map((item) => {
          const isActive = filter === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={isActive}
              className="chip"
            >
              {item.label}
              <span className="chip-count tabular-nums">
                {String(item.count).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>

      {narrowed && !loading && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="label text-[9px]">
            {t.letters.filtered(visible.length)}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-11 items-center text-[12px] text-muted-strong underline decoration-line underline-offset-4 transition-colors hover:text-ink"
          >
            {t.letters.searchClear}
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="notice mt-6"
        >
          <p className="text-[12px] text-muted-strong">{t.letters.loadError}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex min-h-11 items-center gap-2 text-[12px] text-navy underline decoration-line underline-offset-4 hover:text-ink"
          >
            <Loader2 size={11} strokeWidth={1.5} aria-hidden="true" />
            {t.letters.retry}
          </button>
        </div>
      )}

      {favorites.error && (
        <p role="alert" className="mt-4 text-[11px] text-ember">
          {t.letters.favoriteError}
        </p>
      )}

      {loading ? (
        <PendingRows className="mt-8" />
      ) : favorites.loading && favoritesOnly ? (
        // The bookmarks are still being read: an empty shelf here would be a lie.
        <PendingRows rows={2} className="mt-8" />
      ) : visible.length === 0 ? (
        <div className="mt-8">
          {/* Bookmarks alone are their own shelf, not a search that missed:
              asking to show every letter is the way out of it. */}
          {favoritesOnly && !searching && filter === "all" ? (
            <EmptyState
              title={t.letters.noFavorites}
              hint={t.letters.noFavoritesHint}
              action={
                <button type="button" onClick={resetAll} className="btn-line">
                  {t.letters.searchClear}
                </button>
              }
            />
          ) : narrowed ? (
            <EmptyState
              title={t.letters.searchEmpty}
              hint={t.letters.searchEmptyHint}
              action={
                <button
                  type="button"
                  onClick={resetAll}
                  className="btn-line"
                >
                  {t.letters.searchClear}
                </button>
              }
            />
          ) : (
            <EmptyState title={t.letters.empty} hint={t.letters.emptyHint} />
          )}
        </div>
      ) : (
        <div key={`${filter}-${favoritesOnly}`}>
          {groups.map(([year, items]) => (
            <section key={year} className="mt-8" aria-label={year}>
              <div className="flex items-baseline gap-4">
                <h2 className="font-display text-xl leading-none text-navy/80">{year}</h2>
                <span aria-hidden="true" className="duet-rule flex-1 opacity-75" />
                <span className="serial">{String(items.length).padStart(2, "0")}</span>
              </div>

              <ol className="mt-5 space-y-4">
                {items.map((letter, index) => (
                  <motion.li
                    key={letter.id}
                    layout
                    transition={EFFECTS.list}
                    className={justAdded === letter.id ? "arrival" : undefined}
                  >
                    {/* The shelf fills in sequence, like cards laid down one
                        after another, then stops waiting. */}
                    <Reveal delay={stagger(index)}>
                      <LetterCard
                        letter={letter}
                        photoTaken={active?.id === letter.id}
                        onOpen={() => openLetter(letter.id)}
                        isFavorite={favorites.isFavorite(letter.id)}
                        onToggleFavorite={() => void favorites.toggle(letter.id)}
                        today={today}
                      />
                    </Reveal>
                  </motion.li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {active && (
        <LetterReader
          key={active.id}
          letter={active}
          position={{ index: Math.max(1, readingIndex + 1), total: reading.length }}
          onClose={closeActive}
          onPrevious={readingIndex > 0 ? () => step(-1) : undefined}
          onNext={readingIndex >= 0 && readingIndex < reading.length - 1 ? () => step(1) : undefined}
          isFavorite={favorites.isFavorite(active.id)}
          onToggleFavorite={() => void favorites.toggle(active.id)}
          canEdit={Boolean(active.added && active.authorId === userId)}
          canDelete={!active.added || active.authorId === userId}
          onEdit={() => startEditing(active)}
          onDelete={() => deleteLetter(active)}
          today={today}
        />
      )}

      {introId && <EnvelopeIntro onDone={finishIntro} />}

      {writing && <LetterEditor onClose={() => setWriting(false)} onSave={saveLetter} />}

      {editing && (
        <LetterEditor
          letter={editing}
          onClose={() => setEditing(null)}
          onSave={(draft) => editLetter(editing.id, draft)}
        />
      )}
    </div>
  );
}
