import { useCallback, useEffect, useState } from "react";

export type Route =
  | "dashboard"
  | "letters"
  | "memories"
  | "playlist"
  | "notes"
  | "settings"
  | "not-found";

export const routes: Route[] = [
  "dashboard",
  "letters",
  "memories",
  "playlist",
  "notes",
  "settings",
];

function isRoute(value: string): value is Route {
  return routes.some((route) => route === value);
}

function parse(hash: string): Route {
  const clean = hash.replace(/^#\/?/, "").split("?")[0];

  if (!clean || clean === "") return "dashboard";

  return isRoute(clean) ? clean : "not-found";
}

export function getHashParam(key: string): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  const qIndex = hash.indexOf("?");

  if (qIndex === -1) return null;
  const search = new URLSearchParams(hash.slice(qIndex + 1));

  return search.get(key);
}

export function setHashParam(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  const hash = window.location.hash;
  const [base, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);

  if (value === null || value === "") {
    params.delete(key);
  } else {
    params.set(key, value);
  }

  const nextQuery = params.toString();
  const nextHash = nextQuery ? `${base}?${nextQuery}` : base;

  if (window.location.hash !== nextHash) {
    window.history.replaceState(null, "", nextHash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}

export function useHashParam(key: string): [string | null, (value: string | null) => void] {
  const [param, setParamState] = useState<string | null>(() => getHashParam(key));

  useEffect(() => {
    const onHashChange = () => {
      setParamState(getHashParam(key));
    };

    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, [key]);

  const updateParam = useCallback(
    (value: string | null) => {
      setHashParam(key, value);
      setParamState(value);
    },
    [key],
  );

  return [param, updateParam];
}

/** +1 when the reader moves forward through the rooms, -1 when they go back. */
function travelDirection(from: Route, to: Route): 1 | -1 {
  const a = routes.indexOf(from);
  const b = routes.indexOf(to);

  return a < 0 || b < 0 || b >= a ? 1 : -1;
}

/**
 * The room the reader is in, a way to move, and which way the last move went.
 * Direction is settled in the same update as the route, so the swap that reads
 * it never has to look back at the previous render.
 */
export function useHashRoute(): [Route, (route: Route) => void, 1 | -1] {
  const [state, setState] = useState<{ route: Route; direction: 1 | -1 }>(() => ({
    route: parse(window.location.hash),
    direction: 1,
  }));

  const apply = useCallback((next: Route) => {
    setState((current) =>
      current.route === next
        ? current
        : { route: next, direction: travelDirection(current.route, next) },
    );
  }, []);

  useEffect(() => {
    const onHashChange = () => apply(parse(window.location.hash));
    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, [apply]);

  const navigate = useCallback(
    (next: Route) => {
      const target = `#/${next}`;

      apply(next);

      if (window.location.hash !== target) window.location.hash = target;
    },
    [apply],
  );

  return [state.route, navigate, state.direction];
}
