/** Kept out of the tracks hook so Fast Refresh does not fall back to a full reload. */

export const MAX_TRACK_BYTES = 40 * 1024 * 1024;

/** Everything a browser can usually play, FLAC in Chrome and Safari included. */
const EXTENSIONS = [
  "mp3",
  "m4a",
  "mp4",
  "aac",
  "flac",
  "wav",
  "ogg",
  "oga",
  "opus",
  "webm",
] as const;

type AudioExtension = (typeof EXTENSIONS)[number];

/** Closed on purpose: every playable extension has a MIME below. */
const MIME_BY_EXTENSION: Record<AudioExtension, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  webm: "audio/webm",
};

function isAudioExtension(value: string): value is AudioExtension {
  return EXTENSIONS.some((known) => known === value);
}

export function extensionFor(file: File): AudioExtension {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (isAudioExtension(fromName)) return fromName;
  const fromType = file.type.split("/")[1]?.toLowerCase() ?? "";

  return isAudioExtension(fromType) ? fromType : "mp3";
}

/** Windows often hands over an empty MIME for .m4a and .flac; the name decides. */
export function audioMimeFor(file: File): string {
  if (file.type.startsWith("audio/")) return file.type;

  return MIME_BY_EXTENSION[extensionFor(file)];
}

export function isSupportedAudio(file: File): boolean {
  if (file.size > MAX_TRACK_BYTES) return false;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  return file.type.startsWith("audio/") || isAudioExtension(extension);
}
