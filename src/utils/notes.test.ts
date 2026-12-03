import { describe, expect, it } from "vitest";
import type { Note } from "../types";
import { withIncomingNote } from "./notes";

function note(id: string, created_at: string): Note {
  return {
    id,
    author_id: "user-1",
    author_email: "one@example.com",
    author_name: "One",
    kind: "love",
    body: `body ${id}`,
    created_at,
  };
}

describe("withIncomingNote", () => {
  it("puts a newer note first", () => {
    const current = [note("b", "2026-11-30T10:00:00Z"), note("a", "2026-11-30T09:00:00Z")];
    const next = withIncomingNote(current, note("c", "2026-11-30T11:00:00Z"), 60);
    expect(next.map((item) => item.id)).toEqual(["c", "b", "a"]);
  });

  it("sorts an older arrival into place", () => {
    const current = [note("a", "2026-11-30T09:00:00Z")];
    const next = withIncomingNote(current, note("old", "2026-11-30T08:00:00Z"), 60);
    expect(next.map((item) => item.id)).toEqual(["a", "old"]);
  });

  it("ignores the realtime echo of a note that is already listed", () => {
    const current = [note("a", "2026-11-30T09:00:00Z")];
    const next = withIncomingNote(current, note("a", "2026-11-30T09:00:00Z"), 60);
    expect(next).toBe(current);
  });

  it("keeps loaded history when one note arrives", () => {
    // 90 notes on screen after "load earlier", while the page size is still 60.
    const base = Date.UTC(2026, 10, 30, 12, 0, 0);

    const current = Array.from({ length: 90 }, (_, index) =>
      note(`n${index}`, new Date(base - index * 60_000).toISOString()),
    );

    const next = withIncomingNote(current, note("new", new Date(base + 60_000).toISOString()), 60);
    expect(next).toHaveLength(91);
    expect(next[0]?.id).toBe("new");
    expect(next.at(-1)?.id).toBe("n89");
  });

  it("does not pad the list up to the page size", () => {
    const current = [note("a", "2026-11-30T09:00:00Z")];
    const next = withIncomingNote(current, note("b", "2026-11-30T10:00:00Z"), 60);
    expect(next).toHaveLength(2);
  });
});
