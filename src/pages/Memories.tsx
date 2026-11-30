import { motion } from "framer-motion";
import { Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { Lightbox } from "../components/Lightbox";
import { MemoryCard } from "../components/MemoryCard";
import { MemoryEditor } from "../components/MemoryEditor";
import { Plate } from "../components/Plate";
import { SectionHeader } from "../components/SectionHeader";
import { art } from "../data/art";
import { getHashParam, useHashParam } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";
import { useMemories } from "../hooks/useMemories";
import { useNotifications } from "../hooks/useNotifications";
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
      className="press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-rose/60 px-5 font-mono text-[10px] uppercase tracking-[0.18em] text-navy transition-colors hover:border-rose-deep hover:bg-navy hover:text-mist sm:w-auto"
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

      <div className="mt-6 flex flex-wrap items-center justify-end gap-5">
        <Plate
          src={art.desks}
          caption="an afternoon apart."
          tilt="-1.4deg"
          className="identity id-shared hidden w-28 sm:block sm:w-32"
        />
        {addButton}
      </div>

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
                  className="chip min-h-11"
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
              className="w-full border border-line/80 bg-surface/50 py-2.5 pl-8 pr-3 text-sm text-ink outline-none transition-colors placeholder:text-muted-strong focus:border-navy"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-10 space-y-10" aria-hidden="true">
          {[0, 1].map((row) => (
            <div key={row} className="grid gap-6 md:grid-cols-2">
              <div className="aspect-[4/3] animate-pulse border border-line/60 bg-surface/30" />
              <div className="h-32 animate-pulse border border-line/60 bg-surface/30" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="mt-10 border border-line/80 bg-surface/30 p-6">
          <p className="text-[13px] text-muted-strong">{t.memories.loadError}</p>
          <button type="button" onClick={() => void refresh()} className="btn-quiet mt-3">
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
        <div className="relative mt-12 md:mt-16">
          {/* The spine of the scrapbook: a two-pixel pen stroke, not a hairline. */}
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-[9px] top-2 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-rose/25 via-periwinkle to-sky/30 md:left-1/2"
          />
          <ol className="space-y-14 md:space-y-24">
            {visible.map((memory, index) => (
              <motion.li
                key={memory.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.7,
                  delay: Math.min(index, 4) * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <MemoryCard
                  memory={memory}
                  index={index}
                  onOpen={() => setActive(index)}
                  onEdit={() => setEditing(memory)}
                />
              </motion.li>
            ))}
          </ol>
        </div>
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
