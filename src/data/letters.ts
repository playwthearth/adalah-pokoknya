import type { Letter } from "../types";

/**
 * Letters live here, away from the components.
 * Add, edit or remove an entry — the interface updates itself.
 * Separate paragraphs with a blank line ("\n\n").
 *
 * The archive is empty on purpose: the kept letters were removed, so the room
 * now shows its empty state until a letter is written in the app.
 */
export const letters: Letter[] = [];
