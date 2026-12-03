import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export type RecoveryLink =
  | { kind: "none" }
  | { kind: "recovery" }
  | { kind: "failed"; detail: string };

/**
 * Read before the client starts: it clears the address bar once it has the
 * tokens, and the intent would go with them.
 */
function readRecoveryLink(): RecoveryLink {
  if (typeof window === "undefined") return { kind: "none" };

  const hash = new URLSearchParams(window.location.hash.replace(/^#\/?/, ""));
  const query = new URLSearchParams(window.location.search);
  const pick = (key: string) => hash.get(key) ?? query.get(key);

  const failure = pick("error_code") ?? pick("error");

  if (failure) {
    const detail = [failure, pick("error_description")].filter(Boolean).join(" · ");
    console.warn("[auth] recovery link rejected:", detail);

    return { kind: "failed", detail };
  }

  // Implicit links say `type=recovery`; PKCE and token-hash links carry the
  // proof in `code` / `token_hash` instead.
  if (pick("type") === "recovery" || pick("token_hash") || pick("code")) {
    return { kind: "recovery" };
  }

  return { kind: "none" };
}

/** What the address bar said on the way in; only set on a recovery landing. */
export const recoveryLink: RecoveryLink = readRecoveryLink();

/** The anon key is public by design; row level security limits what the browser can read. */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
