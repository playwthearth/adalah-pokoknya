import type { Note } from "../types";

/** Pure so the rule can be tested without a socket. `limit` is the page size;
 * history already on screen may exceed it and must not be cut back. */
export function withIncomingNote(current: Note[], incoming: Note, limit: number): Note[] {
  if (current.some((note) => note.id === incoming.id)) return current;

  return [incoming, ...current]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, Math.max(current.length + 1, limit));
}
