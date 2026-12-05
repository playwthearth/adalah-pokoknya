import { Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { Lightbox } from "../components/Lightbox";
import { MemoryCard } from "../components/MemoryCard";
import { MemoryEditor } from "../components/MemoryEditor";
import { Reveal } from "../components/Reveal";
import { SectionHeader } from "../components/SectionHeader";
import { getHashParam, useHashParam } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import { useMemories } from "../hooks/useMemories";
import { useNotifications } from "../hooks/useNotifications";
import { stagger } from "../lib/motion";
import type { Memory, MemoryTag } from "../types";

type MemoryFilter = "all" | MemoryTag;

const SEARCH_DELAY_MS = 200;

export function Memories() {
  const { t } = useLanguage();
  const { memories, loading, error, refresh, addMemory, saveMemory, deleteMemory } = useMemories();
  const [paramId, setParamId] = useHashParam("id");

  const [active, setActiveState] = useState<number | null>(() => {
    const hashId = getHashParam("id");

    if (!hashId) return null;
    const idx = memories.findIndex((m) => m.id === hashId);

    return idx >= 0 ? idx : null;
  });

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Memory | null>(null);
  const [filter, setFilter] = useState<MemoryFilter>("all");
  const [query, setQuery] = useState("");
  const [needle, setNeedle] = useState("");
  const { markSeen } = useNotifications();

  useEffect(() => {
    const timer = window.setTimeout(() => setNeedle(query.trim().toLowerCase()), SEARCH_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  const visible = useMemo(() => {
    return memories.filter((memory) => {
      if (filter !== "all" && memory.tag !== filter) return false;

      if (!needle) return true;

      return (
        memory.title.toLowerCase().includes(needle) ||
        memory.note.toLowerCase().includes(needle) ||
        (memory.tag && t.memories.tags[memory.tag].toLowerCase().includes(needle))
      );
    });
  }, [memories, filter, needle, t.memories.tags]);

  const filterOptions: { key: MemoryFilter; label: string }[] = [
    { key: "all", label: t.memories.tags.all },
    { key: "everyday", label: t.memories.tags.everyday },
    { key: "journey", label: t.memories.tags.journey },
    { key: "milestone", label: t.memories.tags.milestone },
    { key: "special", label: t.memories.tags.special },
  ];

  const setActive = useCallback(
    (index: number | null) => {
      setActiveState(index);
      const memory = index !== null && visible[index] ? visible[index] : null;
      setParamId(memory ? memory.id : null);
    },
    [visible, setParamId],
  );

  // Sync hash deep-link when arriving or traversing history
  useEffect(() => {
    if (paramId) {
      const idx = visible.findIndex((m) => m.id === paramId);

      if (idx >= 0 && idx !== active) {
        setActiveState(idx);
      }
    } else if (!paramId && active !== null) {
      setActiveState(null);
    }
  }, [paramId, visible, active]);

  // Reading the archive is what clears the bell for memories.
  useEffect(() => {
    markSeen("memories");
  }, [markSeen]);

  const addButton = (
    <button
      type="button"
      onClick={() => setCreating(true)}
      className="btn-solid w-full sm:w-auto"
    >
      <Plus size={12} strokeWidth={1.5} aria-hidden="true" />
      {t.memories.add}
    </button>
  );

  return (
    <div className="page">
      <SectionHeader
        eyebrow={t.memories.eyebrow}
        title={t.memories.title}
        jp="記憶"
        description={t.memories.description}
        aside={
          <span className="label">
            {filter === "all" && !needle
              ? t.memories.count(memories.length)
              : t.memories.filtered(visible.length)}
          </span>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-end gap-5">{addButton}</div>

      {memories.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.memories.eyebrow}>
            {filterOptions.map((item) => {
              const activeFilter = filter === item.key;

              const count =
                item.key === "all"
                  ? memories.length
                  : memories.filter((m) => m.tag === item.key).length;

              if (item.key !== "all" && count === 0) return null;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  aria-pressed={activeFilter}
                  className="chip"
                >
                  {item.label}
                  <span className="chip-count tabular-nums">
                    {String(count).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-[240px]">
            <label htmlFor="memory-search" className="sr-only">
              {t.memories.searchPlaceholder}
            </label>
            <Search
              size={13}
              strokeWidth={1.5}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong"
            />
            <input
              id="memory-search"
              type="search"
              value={query}
              placeholder={t.memories.searchPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
              className="field pl-9 pr-3 text-base sm:text-sm"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-10 space-y-10" aria-busy="true">
          <span className="sr-only" role="status">
            {t.common.loading}
          </span>
          <div aria-hidden="true" className="space-y-10">
            {[0, 1].map((row) => (
              <div key={row} className="grid gap-6 md:grid-cols-2">
                <div className="pending aspect-[4/3]" />
                <div className="pending h-32" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="notice mt-10">
          <p className="text-[13px] text-muted-strong">{t.memories.loadError}</p>
          <button type="button" onClick={() => void refresh()} className="btn-quiet min-h-11">
            {t.memories.retry}
          </button>
        </div>
      ) : memories.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={t.memories.empty}
            hint={t.memories.emptyHint}
            action={addButton}
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={t.memories.searchEmpty}
            hint={t.memories.emptyHint}
          />
        </div>
      ) : (
        <ol className="mt-10 border-t border-line">
          {visible.map((memory, index) => {
            const year = memory.date.slice(0, 4);
            // A year opens a band the first time it appears, so the archive
            // reads as a chronology instead of one undivided column.
            const opensYear = index === 0 || visible[index - 1].date.slice(0, 4) !== year;
            const inYear = visible.filter((entry) => entry.date.slice(0, 4) === year).length;

            return (
            <li key={memory.id} className="border-b border-line">
              {opensYear && (
                <div className="flex items-baseline gap-4 pb-1 pt-7">
                  <span className="font-display text-[15px] leading-none text-ink">{year}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-line" />
                  <span className="serial text-[10px] text-muted-strong">
                    {String(inYear).padStart(2, "0")}
                  </span>
                </div>
              )}
              {/* Prints arrive in order, a beat apart, never all at once. */}
              <Reveal delay={stagger(index)} distance={14}>
                <MemoryCard
                  memory={memory}
                  index={index}
                  onOpen={() => setActive(index)}
                  onEdit={() => setEditing(memory)}
                />
              </Reveal>
            </li>
            );
          })}
        </ol>
      )}

      <Lightbox
        memories={visible}
        index={active}
        onClose={() => setActive(null)}
        onChange={setActive}
      />

      {creating && (
        <MemoryEditor
          memory={null}
          onClose={() => setCreating(false)}
          onSave={addMemory}
        />
      )}

      {editing && (
        <MemoryEditor
          memory={editing}
          onClose={() => setEditing(null)}
          onSave={(draft) => saveMemory(editing.id, draft)}
          onDelete={() => deleteMemory(editing.id)}
        />
      )}
    </div>
  );
}
