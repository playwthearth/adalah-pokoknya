import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { playlist } from "../data/playlist";
import { supabase } from "../lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Track } from "../types";
import { audioMimeFor, extensionFor, isSupportedAudio } from "../utils/audio";
import { useAuth } from "./useAuth";

/** Private bucket: songs are read through signed links, like the photos. */
const BUCKET = "music";
const SIGNED_URL_TTL = 60 * 60 * 6;

/**
 * Sign any paths not already cached; updates `signed` in place. Returns false
 * when some paths are still unsigned, so the caller can say so rather than
 * quietly dropping the songs from the list.
 */
async function signPaths(
  client: SupabaseClient,
  paths: string[],
  signed: Map<string, string>,
): Promise<boolean> {
  const missing = paths.filter((path) => !signed.has(path));
  if (missing.length === 0) return true;

  // A sign can fail on a dropped connection as easily as on a real error, so
  // it is tried twice; a path that is still unsigned after that is reported.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 700));

    const unsigned = missing.filter((path) => !signed.has(path));
    if (unsigned.length === 0) break;

    const { data: links, error: failure } = await client.storage
      .from(BUCKET)
      .createSignedUrls(unsigned, SIGNED_URL_TTL);

    if (failure) console.error("[tracks] sign failed", failure);

    for (const item of links ?? []) {
      if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
    }
  }

  const left = missing.filter((path) => !signed.has(path));

  if (left.length > 0) console.error("[tracks] still unsigned", left);

  return left.length === 0;
}

/** Curated songs whose audio sits in the bucket rather than the bundle. */
const kept = playlist.filter((track) => track.storagePath);

/** The playlist in order; a bucket song is left out until its link is signed. */
function shelf(links: Map<string, string>): Track[] {
  return playlist.flatMap<Track>((track) => {
    if (!track.storagePath) return [{ ...track, src: track.src ?? "" }];

    const src = links.get(track.storagePath);

    return src ? [{ ...track, src }] : [];
  });
}

export interface TrackDraft {
  title: string;
  artist: string;
  file: File;
  /** Read from the file before upload; null when the browser could not. */
  duration: number | null;
}

export interface TracksValue {
  /** The curated playlist, with the bucket songs linked once signed. */
  library: Track[];
  /** Songs uploaded by either person, newest last. */
  uploaded: Track[];
  loading: boolean;
  error: boolean;
  /** A curated song could not be linked, so the playlist is missing rows. */
  libraryError: boolean;
  /** Signs the curated songs again after a failure. */
  retryLibrary: () => void;
  addTrack: (draft: TrackDraft) => Promise<Track>;
  removeTrack: (track: Track) => Promise<void>;
}

interface TrackRow {
  id: string;
  title: string | null;
  artist: string | null;
  storage_path: string;
  duration_seconds: number | null;
  created_at: string;
}

/** A row duration is cast, not parsed: only a finite number may reach the player. */
function safeDuration(seconds: number | null): number | undefined {
  return Number.isFinite(seconds) ? Number(seconds) : undefined;
}

const COLUMNS = "id, title, artist, storage_path, duration_seconds, created_at";

const TracksContext = createContext<TracksValue | null>(null);

export function TracksProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const [uploaded, setUploaded] = useState<Track[]>([]);
  const [library, setLibrary] = useState<Track[]>(() => shelf(new Map()));
  const [libraryLoading, setLibraryLoading] = useState(kept.length > 0);
  const [libraryError, setLibraryError] = useState(false);
  /** Bumped to sign the curated songs again after a failure. */
  const [libraryAttempt, setLibraryAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  /** Link kept for the visit: a new URL would restart a song already playing. */
  const signed = useRef(new Map<string, string>());
  /** One read at a time; a focus during a read is dropped, not queued. */
  const reading = useRef(false);

  // The curated songs kept in the bucket need a signed link before they can
  // play. The shelf waits for them, so the list never shows a row and then
  // loses it — or loses the song the player had already been pointed at.
  useEffect(() => {
    if (kept.length === 0) return;

    const client = supabase;
    const paths = [...new Set(kept.map((track) => track.storagePath ?? ""))].filter(Boolean);

    if (!client || !userId) {
      setLibrary(shelf(signed.current));
      setLibraryError(false);
      setLibraryLoading(false);

      return;
    }

    let live = true;
    setLibraryLoading(true);

    void (async () => {
      try {
        await signPaths(client, paths, signed.current);
      } finally {
        if (live) {
          const linked = shelf(signed.current);
          setLibrary(linked);
          // Rows already linked stay in place, so a retry after a failure
          // never takes a song away; it only adds the ones that were missing.
          setLibraryError(linked.length < kept.length);
          setLibraryLoading(false);
        }
      }
    })();

    return () => {
      live = false;
    };
  }, [userId, libraryAttempt]);

  const retryLibrary = useCallback(() => setLibraryAttempt((count) => count + 1), []);

  const read = useCallback(
    async (silent: boolean) => {
      const client = supabase;

      if (!client || !userId) {
        if (!silent) {
          setUploaded([]);
          setLoading(false);
        }

        return;
      }

      if (reading.current) return;
      reading.current = true;

      if (!silent) {
        setLoading(true);
        setError(false);
      }

      try {
        const { data, error: failure } = await client
          .from("tracks")
          .select(COLUMNS)
          .order("created_at", { ascending: true });

        if (failure) {
          console.error("[tracks] load failed", failure);

          if (!silent) setError(true);

          return;
        }

        // SAFETY: `.select(COLUMNS)` returns exactly the columns `TrackRow` names.
        const rows = (data ?? []) as TrackRow[];

        await signPaths(
          client,
          [...new Set(rows.map((row) => row.storage_path))],
          signed.current,
        );

        setUploaded((previous) => {
          const known = new Map(previous.map((track) => [track.id, track]));

          const next = rows
            .map((row) => {
              const src = signed.current.get(row.storage_path) ?? "";

              const title =
                row.title?.trim() || row.storage_path.split("/").pop() || "Untitled";

              const artist = row.artist?.trim() || "";
              const duration = safeDuration(row.duration_seconds);
              const existing = known.get(row.id);

              // Same song, same link, same words: keep the object the player
              // already holds, so nothing reloads or re-renders for it.
              if (
                existing &&
                existing.src === src &&
                existing.title === title &&
                existing.artist === artist &&
                existing.duration === duration &&
                existing.storagePath === row.storage_path
              ) {
                return existing;
              }

              return {
                id: row.id,
                title,
                artist,
                src,
                duration,
                uploaded: true,
                storagePath: row.storage_path,
              } satisfies Track;
            })
            .filter((track) => track.src);

          // Nothing moved: hand back the same array and skip the render.
          if (
            next.length === previous.length &&
            next.every((track, index) => track === previous[index])
          ) {
            return previous;
          }

          return next;
        });

        if (!silent) setError(false);
      } finally {
        reading.current = false;

        if (!silent) setLoading(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    void read(false);
  }, [read]);

  // A song the other person adds is picked up when the tab comes back into
  // view — no reload, and the song that is playing never stops.
  useEffect(() => {
    if (!userId) return;

    let lastRead = 0;

    const refresh = () => {
      const now = Date.now();

      // Focus and visibility both fire for one return: read once.
      if (now - lastRead < 4000) return;
      lastRead = now;
      void read(true);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };

    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [read, userId]);

  const addTrack = useCallback(
    async (draft: TrackDraft): Promise<Track> => {
      const client = supabase;

      if (!client || !userId) throw new Error("not signed in");

      if (!isSupportedAudio(draft.file)) throw new Error("unsupported audio");

      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(draft.file)}`;
      const path = `${userId}/${name}`;

      const { error: uploadFailure } = await client.storage
        .from(BUCKET)
        .upload(path, draft.file, {
          cacheControl: "86400",
          contentType: audioMimeFor(draft.file),
          upsert: false,
        });

      if (uploadFailure) throw uploadFailure;

      const { data, error: insertFailure } = await client
        .from("tracks")
        .insert({
          title: draft.title.trim(),
          artist: draft.artist.trim(),
          storage_path: path,
          duration_seconds:
            draft.duration && Number.isFinite(draft.duration)
              ? Math.round(draft.duration)
              : null,
          created_by: userId,
        })
        .select(COLUMNS)
        .single();

      if (insertFailure) {
        void client.storage.from(BUCKET).remove([path]);
        throw insertFailure;
      }

      // SAFETY: `.select(COLUMNS)` returns exactly the columns `TrackRow` names.
      const row = data as TrackRow;

      const { data: link } = await client.storage
        .from(BUCKET)
        .createSignedUrl(path, SIGNED_URL_TTL);

      // Cached, so the next focus re-read reuses this link instead of signing
      // a new one and restarting the song that was just added.
      if (link?.signedUrl) signed.current.set(path, link.signedUrl);

      const track: Track = {
        id: row.id,
        title: draft.title.trim() || draft.file.name.replace(/\.[^.]+$/, ""),
        artist: draft.artist.trim(),
        src: link?.signedUrl ?? "",
        duration: safeDuration(row.duration_seconds),
        uploaded: true,
        storagePath: path,
      };

      setUploaded((current) => [...current, track]);

      return track;
    },
    [userId],
  );

  const removeTrack = useCallback(async (track: Track) => {
    const client = supabase;

    if (!client) throw new Error("not signed in");

    const { error: failure } = await client.from("tracks").delete().eq("id", track.id);

    if (failure) throw failure;

    setUploaded((current) => current.filter((item) => item.id !== track.id));

    if (track.storagePath) {
      signed.current.delete(track.storagePath);
      void client.storage.from(BUCKET).remove([track.storagePath]);
    }
  }, []);

  const value = useMemo<TracksValue>(
    () => ({
      library,
      uploaded,
      loading: loading || libraryLoading,
      error,
      libraryError,
      retryLibrary,
      addTrack,
      removeTrack,
    }),
    [
      library,
      uploaded,
      loading,
      libraryLoading,
      error,
      libraryError,
      retryLibrary,
      addTrack,
      removeTrack,
    ],
  );

  return <TracksContext.Provider value={value}>{children}</TracksContext.Provider>;
}

export function useTracks(): TracksValue {
  const context = useContext(TracksContext);

  if (!context) throw new Error("useTracks must be used inside TracksProvider");

  return context;
}
