import { describe, expect, it } from "vitest";
import { en } from "./en";

describe("English counts", () => {
  it("writes one letter in the singular and every other count in the plural", () => {
    expect(en.letters.count(1)).toBe("1 letter");
    expect(en.letters.count(0)).toBe("0 letters");
    expect(en.letters.count(2)).toBe("2 letters");
  });

  it("writes one note in the singular and every other count in the plural", () => {
    expect(en.notes.count(1)).toBe("1 note");
    expect(en.notes.count(0)).toBe("0 notes");
    expect(en.notes.count(2)).toBe("2 notes");
  });
});
