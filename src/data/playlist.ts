import type { Track } from "../types";

/** Drop audio into `public/assets/music/` and add an entry; `duration` is optional. */

/** Filenames carry spaces and Japanese characters; the browser needs them escaped. */
const song = (file: string) => encodeURI(`/assets/music/${file}`);

/** Cover art under `public/assets/covers/`; a track without one shows a plate. */
const cover = (id: string) => `/assets/covers/${id}.jpg`;

/**
 * Only the songs that fit inside one Freebuff Sites deploy (its request cap is
 * about 50 MiB, and the whole library is 94 MB). Love Epiphany, bad, love.,
 * Say Yes and 好きだから。 still have their audio in `public/assets/music/` and
 * still play on Vercel; list them again here once the audio lives outside the
 * bundle, so no track in this list points at a file that 404s.
 */
export const playlist: Track[] = [
  {
    id: "am-i-bothering-you",
    title: "Am I Bothering You?",
    artist: "Reality Club",
    src: song("Am I Bothering You - Reality Club.m4a"),
    duration: 225,
    cover: cover("am-i-bothering-you"),
  },
  {
    id: "anything-you-want",
    title: "Anything You Want",
    artist: "Reality Club",
    src: song("Anything You Want - Reality Club.m4a"),
    duration: 236,
    cover: cover("anything-you-want"),
  },
  {
    id: "crescendo",
    title: "Crescendo",
    artist: "NMIXX",
    src: song("Crescendo - NMIXX.m4a"),
    duration: 159,
    cover: cover("crescendo"),
  },
  {
    id: "heavy-serenade",
    title: "Heavy Serenade",
    artist: "NMIXX",
    src: song("Heavy Serenade - NMIXX.m4a"),
    duration: 180,
    cover: cover("heavy-serenade"),
  },
  {
    id: "loud",
    title: "LOUD",
    artist: "NMIXX",
    src: song("LOUD - NMIXX.m4a"),
    duration: 170,
    cover: cover("loud"),
  },
];
