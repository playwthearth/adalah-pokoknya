import { useCallback, useSyncExternalStore } from "react";

/** True while the viewport matches, for layouts that must move one element rather than draw two. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);

      // A programmatic resize or zoom can cross the breakpoint with no media event,
      // so the document width is watched as well.
      let width = window.innerWidth;

      const observer = new ResizeObserver(() => {
        if (window.innerWidth === width) return;
        width = window.innerWidth;
        onChange();
      });

      observer.observe(document.documentElement);

      return () => {
        list.removeEventListener("change", onChange);
        observer.disconnect();
      };
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
