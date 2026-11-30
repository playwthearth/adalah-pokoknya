/**
 * Audio rules live here rather than beside the tracks hook: a module that
 * exports both a component and plain functions makes Fast Refresh fall back to
 * a full reload.
 */

export const MAX_TRACK_BYTES = 40 * 1024 * 1024;

/** Everything a browser can usually play, FLAC in Chrome and Safari included. */
const EXTENSIONS = ["mp3", "m4a", "mp4", "aac", "flac", "wav", "ogg", "oga", "opus", "webm"];

const MIME_BY_EXTENSION: Record<string, string> = {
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

export function extensionFor(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (EXTENSIONS.includes(fromName)) return fromName;
  const fromType = file.type.split("/")[1]?.toLowerCase() ?? "";
  return EXTENSIONS.includes(fromType) ? fromType : "mp3";
}

/** Windows often hands over an empty MIME for .m4a and .flac; the name decides. */
export function audioMimeFor(file: File): string {
  if (file.type.startsWith("audio/")) return file.type;
  return MIME_BY_EXTENSION[extensionFor(file)] ?? "audio/mpeg";
}

export function isSupportedAudio(file: File): boolean {
  if (file.size > MAX_TRACK_BYTES) return false;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type.startsWith("audio/") || EXTENSIONS.includes(extension);
}
