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

export function useHashRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setRoute(parse(window.location.hash));
    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    const target = `#/${next}`;

    if (window.location.hash === target) {
      setRoute(next);

      return;
    }

    window.location.hash = target;
    setRoute(next);
  }, []);

  return [route, navigate];
}
