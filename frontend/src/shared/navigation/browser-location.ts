import { useSyncExternalStore } from "react";

/**
 * Notification emitted after application-owned history updates.
 *
 * @remarks Native pushState does not emit a popstate event.
 *
 */
export const NAVIGATION_EVENT = "nex:navigate";

/**
 * Subscribes to browser history and application-owned location changes.
 *
 * @remarks Both notifications are needed to observe pushState and back.
 *
 * @param listener - React callback notified of a location change.
 *
 * @returns A cleanup function for the registered listeners.
 *
 */
export function subscribeToLocation(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  window.addEventListener(NAVIGATION_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(NAVIGATION_EVENT, listener);
  };
}

/**
 * Reads the current path and query for the navigation store.
 *
 * @remarks Query-only changes must notify list consumers.
 *
 * @returns The pathname and query string.
 *
 */
function locationSnapshot(): string {
  return window.location.pathname + window.location.search;
}

/**
 * Observes the current path and query through browser history.
 *
 * @remarks Transient fragment changes do not affect list controls.
 *
 * @returns The current pathname and query string.
 *
 */
export function useBrowserLocation(): string {
  return useSyncExternalStore(subscribeToLocation, locationSnapshot);
}

/**
 * Updates query parameters without losing unrelated parameters or the fragment.
 *
 * @remarks User actions add history; server corrections replace the entry.
 *
 * @param updates - Parameter values to write or remove.
 *
 * @param replace - Whether to replace rather than append a history entry.
 *
 * @returns Nothing; subscribers are notified after a real URL change.
 *
 */
export function updateBrowserQuery(
  updates: Readonly<Record<string, string | null>>,
  replace: boolean,
): void {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(updates)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  const destination = url.pathname + url.search + url.hash;
  const current =
    window.location.pathname + window.location.search + window.location.hash;
  const isUnchanged = destination === current;
  if (isUnchanged) return;
  if (replace) window.history.replaceState(null, "", destination);
  else window.history.pushState(null, "", destination);
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
}

/**
 * Parses a positive integer within the given contract bound.
 *
 * @remarks Malformed and unsafe values fall back without rewriting the URL.
 *
 * @param value - Query parameter value.
 *
 * @param fallback - Default for missing or invalid values.
 *
 * @param maximum - Largest permitted integer.
 *
 * @returns The validated value or its default.
 *
 */
export function readPositiveInteger(
  value: string | null,
  fallback: number,
  maximum: number,
): number {
  const parsed = Number(value);
  const isValid =
    value !== null &&
    /^\d+$/.test(value) &&
    Number.isSafeInteger(parsed) &&
    parsed >= 1 &&
    parsed <= maximum;
  return isValid ? parsed : fallback;
}
