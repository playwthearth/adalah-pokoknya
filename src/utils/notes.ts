import type { Note } from "../types";

/**
 * Folds a realtime insert into the list. Kept pure so the rule that loaded
 * history survives an arriving note can be tested without a socket.
 *
 * `limit` is the current page size; history already on screen may exceed it
 * after "load earlier notes", and a single arrival must not cut it back.
 */
export function withIncomingNote(current: Note[], incoming: Note, limit: number): Note[] {
  if (current.some((note) => note.id === incoming.id)) return current;
  return [incoming, ...current]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, Math.max(current.length + 1, limit));
}
