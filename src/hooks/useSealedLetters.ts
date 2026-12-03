import { useCallback, useEffect, useMemo, useState } from "react";
import { letters as keptLetters } from "../data/letters";
import { supabase } from "../lib/supabase";
import { zonedDateKey } from "../utils/format";
import { useAuth } from "./useAuth";
import { useLanguage } from "./useLanguage";
import { useNow } from "./useNow";
import { useSettings } from "./useSettings";

/** Only id, title and `sealed_until` are read, so sealed words never reach the bell. */
const COLUMNS = "id, title, sealed_until";

/** A new seal is not urgent; the day itself turns over without a request. */
const POLL_MS = 3 * 60 * 1000;

interface SealRow {
  id: string;
  title: string | null;
  sealed_until: string | null;
}

export interface SealedLetter {
  id: string;
  /** The title in the language on screen. */
  title: string;
  /** The morning it opens, e.g. "2027-02-14". */
  opensOn: string;
}

export interface SealedLettersValue {
  /** Every letter carrying a seal, soonest first; open ones are included. */
  sealed: SealedLetter[];
  /** The shared civil date, so both people agree on what "today" is. */
  today: string;
}

/** Fetched once by the notifications provider; the bell and dashboard share it. */
export function useSealedLetters(): SealedLettersValue {
  const { userId } = useAuth();
  const { language } = useLanguage();
  const { settings } = useSettings();
  // The same minute tick the Letters room keeps: only the day boundary matters.
  const now = useNow(60_000);
  const today = zonedDateKey(now, settings.timezone);

  const [rows, setRows] = useState<SealRow[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  const load = useCallback(async () => {
    const client = supabase;

    if (!client || !userId) return;

    const [sealResult, hiddenResult] = await Promise.all([
      client.from("letters").select(COLUMNS).not("sealed_until", "is", null),
      // Built-in letters have no row of their own; this lists the ones removed.
      client.from("letter_hidden").select("letter_id"),
    ]);

    if (sealResult.error) {
      console.error("[sealed] load failed", sealResult.error);

      return;
    }

    // SAFETY: `.select(COLUMNS)` returns exactly the columns `SealRow` names.
    setRows((sealResult.data ?? []) as SealRow[]);

    if (hiddenResult.error) {
      console.error("[sealed] hidden load failed", hiddenResult.error);
    } else {
      // SAFETY: `.select("letter_id")` returns only that column, one string per row.
      setHidden(
        new Set(
          (hiddenResult.data ?? [])
            .map((row) => (row as { letter_id: string }).letter_id)
            .filter(Boolean),
        ),
      );
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  // A seal the other person sets should reach the countdown without a reload.
  useEffect(() => {
    if (!supabase || !userId) return;

    const tick = () => {
      if (document.visibilityState === "visible") void load();
    };

    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [userId, load]);

  const sealed = useMemo<SealedLetter[]>(() => {
    const kept = keptLetters.flatMap((letter) =>
      letter.sealedUntil && !hidden.has(letter.id)
        ? [
            {
              id: letter.id,
              title: letter.title[language] || letter.title.en,
              opensOn: letter.sealedUntil,
            },
          ]
        : [],
    );

    const written = rows
      .filter((row): row is SealRow & { sealed_until: string } => Boolean(row.sealed_until))
      .map((row) => ({
        id: row.id,
        title: row.title ?? "",
        opensOn: row.sealed_until,
      }));

    return [...kept, ...written].sort((a, b) => a.opensOn.localeCompare(b.opensOn));
  }, [rows, hidden, language]);

  return { sealed, today };
}
