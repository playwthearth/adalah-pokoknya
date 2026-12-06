import { ListMusic, Pause, Play, SkipForward } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import { useMusicPlayer } from "../hooks/useMusicPlayer";
import { useTracks } from "../hooks/useTracks";
import { formatDuration } from "../utils/format";

interface MiniPlayerProps {
  onOpenPlaylist: () => void;
}

export function MiniPlayer({ onOpenPlaylist }: MiniPlayerProps) {
  const { t } = useLanguage();
  const { current, isPlaying, toggle, next, progress, duration } = useMusicPlayer();
  // No song and no link is not the same as no song at all: say which it is.
  const { libraryError } = useTracks();
  const percent = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;

  return (
    <div
      data-player=""
      className="fixed inset-x-0 bottom-0 z-40 border border-b-0 border-line/80 bg-mist/92 pb-[env(safe-area-inset-bottom)] shadow-bar backdrop-blur-md"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-line/70">
        <div
          className="t-width relative h-[2px] bg-gradient-to-r from-rose/80 to-sky/80"
          style={{ width: `${percent}%` }}
        >
          {/* The head marks where the needle sits, so the bar reads as a playhead;
              at zero there is no needle yet, only the empty track. */}
          {percent > 0 && (
            <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-ember" />
          )}
        </div>
      </div>

      <div className="mx-auto flex h-[64px] max-w-6xl items-center gap-2.5 px-3 sm:gap-5 sm:px-8">
        <span
          aria-hidden="true"
          className={`relative hidden h-9 w-9 shrink-0 items-center justify-center rounded-full sm:flex ${
            isPlaying ? "vinyl-spin ring-1 ring-line/20" : "ring-1 ring-line/20"
          }`}
        >
          <span className="vinyl-disc absolute inset-0 rounded-full" />
          <span className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-chalk opacity-50" />
        </span>

        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? t.playlist.pause : t.playlist.play}
          className="control control--sm"
        >
          {isPlaying ? (
            <Pause size={13} strokeWidth={1.5} fill="currentColor" />
          ) : (
            <Play size={13} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-normal tracking-wide text-navy">
            {current?.title ?? (libraryError ? t.playlist.libraryError : t.playlist.empty)}
          </p>
          <p className="label truncate text-[9px] tracking-[0.18em]">
            {current?.artist ?? "—"} · {formatDuration(progress)}
          </p>
        </div>

        <span className="hidden shrink-0 font-mono text-[9px] tabular-nums text-muted-strong sm:inline">
          {formatDuration(duration)}
        </span>

        <button
          type="button"
          onClick={next}
          aria-label={t.playlist.next}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center control"
        >
          <SkipForward size={15} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={onOpenPlaylist}
          aria-label={t.playlist.openPlayer}
          className="hidden min-h-11 shrink-0 items-center gap-2 border border-line/80 px-3.5 py-2.5 text-muted-strong transition-colors hover:border-navy/30 hover:text-ink sm:inline-flex"
        >
          <ListMusic size={13} strokeWidth={1.5} aria-hidden="true" />
          <span className="label tracking-[0.18em]">{t.nav.playlist}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPlaylist}
          aria-label={t.playlist.openPlayer}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-line/80 text-muted-strong transition-colors hover:border-navy/30 hover:text-ink sm:hidden"
        >
          <ListMusic size={15} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
