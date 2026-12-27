import { useState } from "react";

import {
  updateBrowserQuery,
  useBrowserLocation,
} from "@/shared/navigation/browser-location.js";

/**
 * Keeps a non-sensitive collection filter in its page URL.
 *
 * @remarks Invalid values use the default without rewriting shared links.
 *
 * @typeParam T - Supported filter value union accepted from the URL.
 *
 * @param path - Canonical collection pathname.
 *
 * @param values - Supported values with the default first.
 *
 * @returns The selected filter and a callback recording user changes.
 *
 */
export function useLocationFilter<T extends string>(
  path: string,
  values: readonly [T, ...T[]],
): readonly [T, (value: T) => void] {
  useBrowserLocation();
  const [localValue, setLocalValue] = useState(values[0]);
  const isCurrentPage = window.location.pathname.replace(/\/$/, "") === path;
  const requestedValue = new URLSearchParams(window.location.search).get(
    "status",
  );
  const supportedValues: readonly string[] = values;
  const isSupported =
    requestedValue !== null && supportedValues.includes(requestedValue);
  const urlValue = isSupported ? (requestedValue as T) : values[0];
  const value = isCurrentPage ? urlValue : localValue;

  /**
   * Selects a supported status and records it in browser history.
   *
   * @remarks Other sections keep independent transient state.
   *
   * @param nextValue - Supported status selected by the user.
   *
   * @returns Nothing; updates the active filter source.
   *
   */
  function setValue(nextValue: T): void {
    const supportedValues: readonly string[] = values;
    const isUnsupported = !supportedValues.includes(nextValue);
    if (isUnsupported) {
      return;
    }
    const isCurrentPage = window.location.pathname.replace(/\/$/, "") === path;
    const isDefault = nextValue === values[0];
    if (isCurrentPage) {
      updateBrowserQuery({ status: isDefault ? null : nextValue }, false);
    } else {
      setLocalValue(nextValue);
    }
  }

  return [value, setValue];
}
