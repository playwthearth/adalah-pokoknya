import type { Language } from "../types";

/** Form validation kept out of the auth hook so Fast Refresh keeps state. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True for the languages this app ships a dictionary for. */
export function isLanguage(value: string): value is Language {
  return value === "en" || value === "id" || value === "ja";
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}
