import type { Track } from "../types";

/** Drop audio into `public/assets/music/` and add an entry; `duration` is optional. */
const song = (file: string) => encodeURI(`/assets/music/${file}`);

/** Cover art under `public/assets/covers/`; a track without one shows a plate. */
const cover = (id: string) => `/assets/covers/${id}.jpg`;

/** Audio kept in the private `music` bucket; signed on load (see `useTracks`). */
const held = (id: string) => `library/${id}.m4a`;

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
    src: song("Anything You Want - Reality Club.m4a"),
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