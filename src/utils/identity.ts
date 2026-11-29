import type { LetterCategory, NoteKind } from "../types";

/**
 * The two voices the design is built from: Subaru's warmth, Saku's calm, and
 * the shared tone where the two meet. Every content surface picks one of these
 * instead of choosing a colour of its own.
 */
export type Identity = "id-subaru" | "id-saku" | "id-shared";

/**
 * Letters take the voice that fits what they are: an anniversary is warm, an
 * encouragement is cool, and a piece about the two of them carries both.
 */
export function letterIdentity(category: LetterCategory): Identity {
  switch (category) {
    case "love":
    case "birthday":
      return "id-subaru";
    case "encouragement":
    case "thoughts":
      return "id-saku";
    default:
      return "id-shared";
  }
}

/** A note left for the other person is warm; a daily note is quiet and cool. */
export function noteIdentity(kind: NoteKind): Identity {
  return kind === "love" ? "id-subaru" : "id-saku";
}

/** Memories and tracks alternate, so a list carries both voices down the page. */
export function alternateIdentity(index: number): Identity {
  return index % 2 === 0 ? "id-subaru" : "id-saku";
}
