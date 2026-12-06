import type { Track } from "../types";

/** Cover art under `public/assets/covers/`; a track without one shows a plate. */
const cover = (id: string) => `/assets/covers/${id}.jpg`;

/** Audio in the private `music` bucket; signed on load (see `useTracks`). */
const held = (id: string) => `library/${id}.m4a`;

/**
 * All ten songs stream from the bucket instead of the bundle: the library is
 * 94 MB and one Sites deploy carries far less, so the audio is signed for the
 * signed-in member when the page loads.
 */
export const playlist: Track[] = [
  {
    id: "am-i-bothering-you",
    title: "Am I Bothering You?",
    artist: "Reality Club",
    storagePath: held("am-i-bothering-you"),
    duration: 225,
    cover: cover("am-i-bothering-you"),
  },
  {
    id: "love-epiphany",
    title: "Love Epiphany",
    artist: "Reality Club",
    storagePath: held("love-epiphany"),
    duration: 339,
    cover: cover("love-epiphany"),
  },
  {
    id: "anything-you-want",
    title: "Anything You Want",
    artist: "Reality Club",
    storagePath: held("anything-you-want"),
    duration: 236,
    cover: cover("anything-you-want"),
  },
  {
    id: "bad",
    title: "bad",
    artist: "wave to earth",
    storagePath: held("bad"),
    duration: 263,
    cover: cover("bad"),
  },
  {
    id: "love",
    title: "love.",
    artist: "wave to earth",
    storagePath: held("love"),
    duration: 308,
    cover: cover("love"),
  },
  {
    id: "crescendo",
    title: "Crescendo",
    artist: "NMIXX",
    storagePath: held("crescendo"),
    duration: 159,
    cover: cover("crescendo"),
  },
  {
    id: "heavy-serenade",
    title: "Heavy Serenade",
    artist: "NMIXX",
    storagePath: held("heavy-serenade"),
    duration: 180,
    cover: cover("heavy-serenade"),
  },
  {
    id: "loud",
    title: "LOUD",
    artist: "NMIXX",
    storagePath: held("loud"),
    duration: 170,
    cover: cover("loud"),
  },
  {
    id: "say-yes",
    title: "Say Yes",
    artist: "Loco, Punch",
    storagePath: held("say-yes"),
    duration: 219,
    cover: cover("say-yes"),
  },
  {
    id: "suki-dakara",
    title: "好きだから。",
    artist: "『ユイカ』, れん",
    storagePath: held("suki-dakara"),
    duration: 299,
    cover: cover("suki-dakara"),
  },
];