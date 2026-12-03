import { parseISODate } from "./format";

/** Civil dates: the morning a letter is due it opens with no row change. */
export function isSealed(sealedUntil: string | null | undefined, todayISO: string): boolean {
  if (!sealedUntil) return false;

  return sealedUntil > todayISO;
}

/** Whole days until a sealed letter opens; 1 means tomorrow. */
export function daysUntil(sealedUntil: string, todayISO: string): number {
  const today = parseISODate(todayISO);
  const due = parseISODate(sealedUntil);

  if (Number.isNaN(today.getTime()) || Number.isNaN(due.getTime())) return 0;

  return Math.max(0, Math.round((due.getTime() - today.getTime()) / 86_400_000));
}
