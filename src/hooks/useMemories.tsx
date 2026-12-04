import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PHOTO_BUCKET, photos } from "../lib/privatePhotos";
import { supabase } from "../lib/supabase";
import type { Memory, MemoryTag } from "../types";
import { useAuth } from "./useAuth";

/**
 * Safety net under realtime: if the socket drops, a quiet read still brings the
 * other person's change in while the tab is on screen.
 */
const POLL_MS = 60000;

export interface MemoryDraft {
  title: string;
  note: string;
  /** ISO date, e.g. "2026-08-28". */
  date: string;
  photo: File | null;
  tag?: MemoryTag | null;
}

interface MemoryRow {
  id: string;
  title: string | null;
  note: string | null;
  memory_date: string | null;
  image_path: string | null;
  image_url: string | null;
  tag?: string | null;
  created_at?: string | null;
  created_by?: string | null;
}

const COLUMNS = "id, title, note, memory_date, image_path, image_url, tag, created_at, created_by";
const BASE_COLUMNS = "id, title, note, memory_date, image_path, image_url, created_at, created_by";

/** Turns a row into a memory, taking the link the archive already holds. */
function toMemory(row: MemoryRow, signed: string | null): Memory {
  // SAFETY: `tag` comes from the same row as the other fields; the union below is its range.
  return {
    id: row.id,
    title: row.title ?? "",
    note: row.note ?? "",
    date: row.memory_date ?? "",
    image: signed ?? row.image_url ?? null,
    imagePath: row.image_path,
    tag: (row.tag as MemoryTag) || null,
    createdAt: row.created_at ?? undefined,
    createdBy: row.created_by ?? null,
  };
}

function withLinks(rows: MemoryRow[], links: Map<string, string>): Memory[] {
  return rows.map((row) =>
    toMemory(row, row.image_path ? (links.get(row.image_path) ?? null) : null),
  );
}

/** Columns written by `insertPayload`; `tag` is absent while the fallback runs. */
type MemoryInsert = {
  title: string;
  note: string;
  memory_date: string;
  image_path: string | null;
  created_by: string;
  tag?: string;
};

/** Columns written by `patch`; `image_path` only appears when it changed. */
type MemoryPatch = {
  title: string;
  note: string;
  memory_date: string;
  /** Absent once the fallback drops it for projects without the column. */
  tag?: string | null;
  updated_at: string;
  updated_by: string;
  image_path?: string;
};

export interface MemoriesValue {
  memories: Memory[];
  loading: boolean;
  error: boolean;
  refresh: () => Promise<void>;
  addMemory: (draft: MemoryDraft) => Promise<void>;
  saveMemory: (id: string, draft: MemoryDraft) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
}

/**
 * The shared memory archive. Both members can add, edit and delete, and photos
 * come from whichever device they are using.
 */
function useMemoriesState(): MemoriesValue {
  const { userId } = useAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  /** Bumped by every local change and every realtime event. */
  const changes = useRef(0);

  /** Signs the photos a read brought back, then maps the rows. */
  const readMemories = useCallback(async (rows: MemoryRow[]) => {
    const links = await photos.sign(
      rows.flatMap((row) => (row.image_path ? [row.image_path] : [])),
    );

    return withLinks(rows, links);
  }, []);

  /**
   * `silent` reads run in the background: no skeleton, no error flag, and a
   * read that a change overtook is dropped instead of blinking it away.
   */
  const load = useCallback(async (silent: boolean) => {
    const client = supabase;

    if (!client) {
      setLoading(false);

      return;
    }

    if (!silent) {
      setLoading(true);
      setError(false);
    }

    const before = changes.current;
    let data: unknown[] | null = null;

    const { data: fullData, error: failure } = await client
      .from("memories")
      .select(COLUMNS)
      .order("memory_date", { ascending: true });

    if (failure) {
      // Fallback if tag column has not been added to supabase yet
      const { data: baseData, error: baseFailure } = await client
        .from("memories")
        .select(BASE_COLUMNS)
        .order("memory_date", { ascending: true });

      if (baseFailure) {
        console.error("[memories] load failed", failure);

        if (!silent) {
          setError(true);
          setLoading(false);
        }

        return;
      }

      data = baseData;
    } else {
      data = fullData;
    }

    if (silent && changes.current !== before) return;

    // SAFETY: `.select(COLUMNS)` returns exactly the columns `MemoryRow` names.
    const next = await readMemories((data ?? []) as MemoryRow[]);
    setMemories(next);

    if (!silent) setLoading(false);
  }, [readMemories]);

  const refresh = useCallback(() => load(false), [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // A memory the other person adds or edits should appear on its own.
  useEffect(() => {
    const client = supabase;

    if (!client || !userId) return;

    const applyRow = async (row: MemoryRow) => {
      const [memory] = await readMemories([row]);
      changes.current += 1;
      setMemories((current) =>
        [...current.filter((item) => item.id !== memory.id), memory].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      );
    };

    const channel = client
      .channel(`memories-live-${Math.random().toString(36).slice(2, 10)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "memories" },
        (payload) => {
          // SAFETY: a postgres_changes payload carries the full inserted or updated row.
          void applyRow(payload.new as MemoryRow);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "memories" },
        (payload) => {
          // SAFETY: a postgres_changes payload carries the full inserted or updated row.
          void applyRow(payload.new as MemoryRow);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "memories" },
        (payload) => {
          // SAFETY: a DELETE payload carries the row's primary key, which is all this reads.
          const removed = (payload.old as { id?: string }).id;

          if (!removed) return;
          changes.current += 1;
          setMemories((current) => current.filter((item) => item.id !== removed));
        },
      )
      .subscribe();

    const tick = () => {
      if (document.visibilityState === "visible") void load(true);
    };

    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      void client.removeChannel(channel);
    };
  }, [userId, load, readMemories]);

  const addMemory = useCallback(
    async (draft: MemoryDraft) => {
      const client = supabase;

      if (!client || !userId) throw new Error("not signed in");

      const path = draft.photo ? await photos.upload(draft.photo, { owner: userId }) : null;

      const insertPayload: MemoryInsert = {
        title: draft.title.trim(),
        note: draft.note.trim(),
        memory_date: draft.date,
        image_path: path,
        created_by: userId,
      };

      if (draft.tag) insertPayload.tag = draft.tag;

      let rowData: MemoryRow;

      const { data, error: failure } = await client
        .from("memories")
        .insert(insertPayload)
        .select(COLUMNS)
        .single();

      if (failure) {
        // Fallback without tag if column doesn't exist
        delete insertPayload.tag;

        const { data: baseData, error: baseFailure } = await client
          .from("memories")
          .insert(insertPayload)
          .select(BASE_COLUMNS)
          .single();

        if (baseFailure) {
          if (path) void client.storage.from(PHOTO_BUCKET).remove([path]);
          throw baseFailure;
        }

        rowData = baseData;
      } else {
        rowData = data;
      }

      const [memory] = await readMemories([rowData]);
      changes.current += 1;
      // The realtime echo of this insert is deduplicated by id.
      setMemories((current) =>
        [...current.filter((item) => item.id !== memory.id), memory].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      );
    },
    [readMemories, userId],
  );

  const saveMemory = useCallback(
    async (id: string, draft: MemoryDraft) => {
      const client = supabase;

      if (!client || !userId) throw new Error("not signed in");

      const previous = memories.find((memory) => memory.id === id);
      const path = draft.photo ? await photos.upload(draft.photo, { owner: userId }) : null;

      const patch: MemoryPatch = {
        title: draft.title.trim(),
        note: draft.note.trim(),
        memory_date: draft.date,
        tag: draft.tag ?? null,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      };

      if (path) patch.image_path = path;

      let rowData: MemoryRow;

      const { data, error: failure } = await client
        .from("memories")
        .update(patch)
        .eq("id", id)
        .select(COLUMNS)
        .single();

      if (failure) {
        delete patch.tag;

        const { data: baseData, error: baseFailure } = await client
          .from("memories")
          .update(patch)
          .eq("id", id)
          .select(BASE_COLUMNS)
          .single();

        if (baseFailure) {
          if (path) void client.storage.from(PHOTO_BUCKET).remove([path]);
          throw baseFailure;
        }

        rowData = baseData;
      } else {
        rowData = data;
      }

      if (path && previous?.imagePath) {
        void client.storage.from(PHOTO_BUCKET).remove([previous.imagePath]);
      }

      const [memory] = await readMemories([rowData]);
      changes.current += 1;
      setMemories((current) =>
        [...current.filter((item) => item.id !== id), memory].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      );
    },
    [memories, readMemories, userId],
  );

  const deleteMemory = useCallback(
    async (id: string) => {
      const client = supabase;

      if (!client) throw new Error("not configured");

      const { error: failure } = await client.from("memories").delete().eq("id", id);

      if (failure) throw failure;

      const removed = memories.find((memory) => memory.id === id);

      if (removed?.imagePath) {
        void client.storage.from(PHOTO_BUCKET).remove([removed.imagePath]);
      }

      changes.current += 1;
      setMemories((current) => current.filter((memory) => memory.id !== id));
    },
    [memories],
  );

  return { memories, loading, error, refresh, addMemory, saveMemory, deleteMemory };
}

const MemoriesContext = createContext<MemoriesValue | null>(null);

/**
 * One archive for the whole app: the memories room and the bell read the same
 * query, socket and photo links instead of each keeping their own.
 */
export function MemoriesProvider({ children }: { children: ReactNode }) {
  const value = useMemoriesState();

  return <MemoriesContext.Provider value={value}>{children}</MemoriesContext.Provider>;
}

export function useMemories(): MemoriesValue {
  const context = useContext(MemoriesContext);

  if (!context) throw new Error("useMemories must be used inside MemoriesProvider");

  return context;
}
