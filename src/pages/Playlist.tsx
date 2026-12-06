import { motion } from "framer-motion";
import { Loader2, Pause, Play, Plus, RotateCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { MusicPlayer } from "../components/MusicPlayer";
import { PendingRows } from "../components/Pending";
import { Reveal } from "../components/Reveal";
import { SectionHeader } from "../components/SectionHeader";
import { SongUpload } from "../components/SongUpload";
import { useLanguage } from "../hooks/useLanguage";
import { useMusicPlayer } from "../hooks/useMusicPlayer";
import { useTracks } from "../hooks/useTracks";
import { EFFECTS, phase } from "../lib/motion";
import type { Track } from "../types";
import { formatDuration } from "../utils/format";
import { alternateIdentity } from "../utils/identity";

export function Playlist() {
  const { t } = useLanguage();
  const { tracks, currentIndex, isPlaying, playTrack, toggle, progress, duration } = useMusicPlayer();
  // The row that is playing draws its own progress along the bottom edge.
  const percent = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const { removeTrack, loading, libraryError, retryLibrary } = useTracks();
  const [adding, setAdding] = useState(false);
  /** Two taps to remove an uploaded song: the first arms it, the second acts. */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = async (track: Track) => {
    if (removing) return;

    if (confirming !== track.id) {
      setConfirming(track.id);
      setError(null);

      return;
    }

    setRemoving(track.id);
    setError(null);

    try {
      await removeTrack(track);
      setConfirming(null);
    } catch (failure) {
      console.error("[tracks] remove failed", failure);
      setError(t.playlist.removeError);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="page">
      <SectionHeader
        eyebrow={t.playlist.eyebrow}
        title={t.playlist.title}
        jp="音楽"
        description={t.playlist.description}
        aside={
          <span className="label tabular-nums">
            {String(tracks.length).padStart(2, "0")} {t.playlist.tracksLabel}
          </span>
        }
      />

      <Reveal className="mt-9" immediate>
        {loading ? (
          <PendingRows rows={2} />
        ) : tracks.length === 0 && libraryError ? (
          <EmptyState
            title={t.playlist.libraryError}
            hint={t.playlist.libraryErrorHint}
            action={
              <button type="button" onClick={retryLibrary} className="btn-solid">
                <RotateCw size={12} strokeWidth={1.5} aria-hidden="true" />
                {t.playlist.retry}
              </button>
            }
          />
        ) : tracks.length === 0 ? (
          <EmptyState
            title={t.playlist.empty}
            hint={t.playlist.emptyHint}
            action={
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="btn-solid"
              >
                <Plus size={12} strokeWidth={1.5} aria-hidden="true" />
                {t.playlist.add}
              </button>
            }
          />
        ) : (
          <MusicPlayer />
        )}
      </Reveal>

      <section className="page-section" aria-label={t.playlist.playlistLabel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="label">{t.playlist.playlistLabel}</p>
          <div className="flex items-center gap-3">
            <span className="text-[12px] tabular-nums text-muted-strong">
              {String(tracks.length).padStart(2, "0")} {t.playlist.tracksLabel}
            </span>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="btn-line"
            >
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
              {t.playlist.add}
            </button>
          </div>
        </div>

        <ol className="mt-4 border-b border-line/70">
          {tracks.map((track, index) => {
            const active = index === currentIndex;
            const playing = active && isPlaying;

            return (
              <li
                key={track.id}
                className={`identity ${alternateIdentity(index)} flex items-stretch border-t border-line/70`}
              >
                <button
                  type="button"
                  onClick={() => (active ? toggle() : playTrack(track.id))}
                  aria-label={`${t.playlist.select}: ${track.title}`}
                  aria-current={active ? "true" : undefined}
                  className={`group relative flex min-w-0 flex-1 items-center gap-3.5 overflow-hidden px-2 py-3.5 text-left transition-colors sm:gap-5 sm:px-3 ${
                    active ? "id-wash" : "hover:bg-surface"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`id-rail absolute inset-y-0 left-0 w-[2px] t-draw ${
                      active ? "scale-y-100" : "scale-y-0"
                    }`}
                  />
                  <span className="flex w-7 shrink-0 items-center justify-center">
                    {playing ? (
                      <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                        {[0, 1, 2].map((bar) => (
                          <span
                            key={bar}
                            className="eq-bar id-dot h-full w-[2px] opacity-80"
                            style={{ animationDelay: `${phase(bar, 3)}s` }}
                          />
                        ))}
                      </span>
                    ) : (
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? "id-deep" : "text-muted-strong"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate font-display text-[1.05rem] leading-snug font-light ${
                        active ? "text-ink" : "text-navy/85"
                      }`}
                    >
                      {track.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 truncate text-[12px] text-muted-strong">
                      <span className="truncate">{track.artist || "—"}</span>
                      {track.uploaded && <span className="shrink-0 text-plum">{t.playlist.uploaded}</span>}
                      {active && <span className="id-deep shrink-0">{t.playlist.nowPlaying}</span>}
                    </span>
                  </span>

                  <span className="hidden w-10 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-strong sm:block">
                    {formatDuration(track.duration ?? 0)}
                  </span>

                  <span
                    className={`control ${
                      active
                        ? "border-navy bg-navy text-mist"
                        : "text-muted-strong group-hover:border-navy group-hover:bg-surface group-hover:text-ink"
                    }`}
                  >
                    {playing ? (
                      <Pause size={12} strokeWidth={1.5} fill="currentColor" />
                    ) : (
                      <Play size={12} strokeWidth={1.5} fill="currentColor" />
                    )}
                  </span>

                  {/* A hairline of oxide across the row's foot: how much of
                      this track is left, without a second timeline. */}
                  {active && (
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-ember/20">
                      <span
                        className="block h-px bg-ember transition-[width] duration-500 ease-linear"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                  )}
                </button>

                {track.uploaded && (
                  <button
                    type="button"
                    onClick={() => void remove(track)}
                    disabled={removing === track.id}
                    aria-label={`${
                      confirming === track.id ? t.playlist.confirmRemove : t.playlist.removeSong
                    }: ${track.title}`}
                    className={`ml-1 inline-flex w-11 shrink-0 items-center justify-center transition-colors disabled:opacity-60 ${
                      confirming === track.id
                        ? "text-ember"
                        : "text-muted-strong hover:text-ember"
                    }`}
                  >
                    {removing === track.id ? (
                      <Loader2 size={14} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {error && (
          <p role="alert" className="notice mt-3 text-[11px] text-ember">
            {error}
          </p>
        )}

        {libraryError && tracks.length > 0 && (
          <p role="alert" className="notice mt-3 flex flex-wrap items-center gap-2 text-[11px] text-ember">
            {t.playlist.libraryErrorHint}
            <button
              type="button"
              onClick={retryLibrary}
              className="underline underline-offset-4 hover:text-ink"
            >
              {t.playlist.retry}
            </button>
          </p>
        )}

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={EFFECTS.pageDelayed}
          className="mt-6 max-w-xl text-[11.5px] leading-relaxed text-muted-strong"
        >
          {t.playlist.placeholderNote}
        </motion.p>
      </section>

      <SongUpload open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
