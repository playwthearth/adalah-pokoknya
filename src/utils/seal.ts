import { parseISODate } from "./format";

/**
 * A letter is tied shut while today is still before the day it opens. The
 * comparison uses civil dates ("YYYY-MM-DD"), so the morning it is due it
 * opens on its own without anyone having to change a row.
 */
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
