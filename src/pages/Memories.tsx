import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { Lightbox } from "../components/Lightbox";
import { MemoryCard } from "../components/MemoryCard";
import { MemoryEditor } from "../components/MemoryEditor";
import { Plate } from "../components/Plate";
import { SectionHeader } from "../components/SectionHeader";
import { art } from "../data/art";
import { useLanguage } from "../hooks/useLanguage";
import { useMemories } from "../hooks/useMemories";
import { useNotifications } from "../hooks/useNotifications";
import type { Memory } from "../types";

export function Memories() {
  const { t } = useLanguage();
  const { memories, loading, error, refresh, addMemory, saveMemory, deleteMemory } = useMemories();
  const [active, setActive] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Memory | null>(null);
  const { markSeen } = useNotifications();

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
        aside={<span className="label">{t.memories.count(memories.length)}</span>}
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
      ) : (
        <div className="relative mt-12 md:mt-16">
          {/* The spine of the scrapbook: a two-pixel pen stroke, not a hairline. */}
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-[9px] top-2 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-rose/25 via-periwinkle to-sky/30 md:left-1/2"
          />
          <ol className="space-y-14 md:space-y-24">
            {memories.map((memory, index) => (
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
        memories={memories}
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
