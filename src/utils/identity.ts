import type { LetterCategory, NoteKind } from "../types";

/** The two voices: Subaru's warmth, Saku's calm, and the shared tone between. */
export type Identity = "id-subaru" | "id-saku" | "id-shared";

/** Love and birthday are warm, encouragement and thoughts cool, the rest shared. */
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
