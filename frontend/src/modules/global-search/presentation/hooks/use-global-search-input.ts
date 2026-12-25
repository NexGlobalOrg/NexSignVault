import { useEffect, useState } from "react";

import { globalSearchConstraints } from "@nexsignvault/contracts";

import { normalizeSearchText } from "@/modules/global-search/presentation/components/global-search-model.js";

/**
 * Delay before global-search input is submitted to the server.
 *
 * @remarks
 * Input changes settle before they can issue a server query.
 *
 */
const GLOBAL_SEARCH_DEBOUNCE_MS = 250;
/**
 * Input id used to focus global search and recognize its keyboard shortcut.
 *
 * @remarks
 * The shortcut only focuses this feature's own editable input.
 *
 */
const GLOBAL_SEARCH_INPUT_ID = "nexsignvault-global-search-input";

/**
 * Checks whether a keyboard event matches the app search shortcut.
 *
 * @remarks Shift and Alt combinations remain available to the browser.
 *
 * @param event - Window keyboard event received by the feature.
 *
 * @returns Whether Control/Meta+K was pressed without Shift or Alt.
 *
 */
function isGlobalSearchShortcut(event: KeyboardEvent): boolean {
  const hasModifier = event.metaKey || event.ctrlKey;
  const isSearchKey = event.key.toLocaleLowerCase() === "k";
  const hasNoAlternateModifier = !event.altKey && !event.shiftKey;

  return hasModifier && isSearchKey && hasNoAlternateModifier;
}

/**
 * Checks whether typing is active in an editable control.
 *
 * @remarks Search does not steal shortcuts from unrelated inputs or editors.
 *
 * @param target - Event target to inspect.
 *
 * @returns Whether the target is an input, textarea, select, or editor.
 *
 */
function isEditableTarget(target: EventTarget | null): boolean {
  const isHtmlElement = target instanceof HTMLElement;

  if (!isHtmlElement) {
    return false;
  }

  const isEditableControl = target.matches("input, textarea, select");

  return target.isContentEditable || isEditableControl;
}

/**
 * Opens and focuses global search when its keyboard shortcut is available.
 *
 * @remarks The shortcut is disabled while another application overlay is open.
 *
 * @param enabled - Whether the application shell currently permits the shortcut.
 *
 * @param setIsOpen - State setter for the anchored search surface.
 *
 * @returns Registers and cleans up the window keyboard listener.
 *
 */
function useGlobalSearchKeyboardShortcut(
  enabled: boolean,
  setIsOpen: (isOpen: boolean) => void,
): void {
  useEffect(() => {
    /**
     * Opens the search for Control/Meta+K outside unrelated editable controls.
     *
     * @remarks The command-search input may retain focus while the surface is open.
     *
     * @param event - Window keyboard event.
     *
     * @returns Opens and focuses the search when the shortcut is allowed.
     *
     */
    function handleWindowKeyDown(event: KeyboardEvent): void {
      const isInputElement = event.target instanceof HTMLInputElement;
      const isGlobalSearchInput =
        isInputElement && event.target.id === GLOBAL_SEARCH_INPUT_ID;
      const canOpenFromTarget =
        !isEditableTarget(event.target) || isGlobalSearchInput;
      const isShortcut = isGlobalSearchShortcut(event);
      const shouldOpenSearch = enabled && canOpenFromTarget && isShortcut;

      if (shouldOpenSearch) {
        event.preventDefault();
        setIsOpen(true);
        document.getElementById(GLOBAL_SEARCH_INPUT_ID)?.focus();
      }
    }

    window.addEventListener("keydown", handleWindowKeyDown);

    return () => {
      window.removeEventListener("keydown", handleWindowKeyDown);
    };
  }, [enabled, setIsOpen]);
}

/**
 * Delays the query state until the user pauses typing.
 *
 * @remarks Cleanup prevents an obsolete timer from settling stale input.
 *
 * @param query - Current raw input value.
 *
 * @param setDebouncedQuery - Setter for the settled input value.
 *
 * @returns Schedules and cancels the debounce timer.
 *
 */
function useDebouncedQuery(
  query: string,
  setDebouncedQuery: (value: string) => void,
): void {
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setDebouncedQuery(query);
    }, GLOBAL_SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(debounceTimer);
    };
  }, [query, setDebouncedQuery]);
}

/**
 * Owns transient query, debounce, and shortcut state for global search.
 *
 * @remarks Closing the surface clears only global-search input, not list filters.
 *
 * @param keyboardShortcutsEnabled - Whether the shell permits Control/Meta+K.
 *
 * @returns Query values, visibility, and supported state-change callbacks.
 *
 */
export function useGlobalSearchInput(keyboardShortcutsEnabled: boolean) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const normalizedQuery = normalizeSearchText(query);
  const normalizedDebouncedQuery = normalizeSearchText(debouncedQuery);
  const isQuerySettled = normalizedQuery === normalizedDebouncedQuery;
  const hasMinimumLength =
    normalizedQuery.length >= globalSearchConstraints.minimumQueryLength;

  useDebouncedQuery(query, setDebouncedQuery);
  useGlobalSearchKeyboardShortcut(keyboardShortcutsEnabled, setIsOpen);

  /**
   * Resets transient input after the anchored surface closes.
   *
   * @remarks The envelope-list search and its filters remain independent.
   *
   * @param nextOpen - Requested open state from the command-search primitive.
   *
   * @returns Updates visibility and clears input only on dismissal.
   *
   */
  function handleOpenChange(nextOpen: boolean): void {
    setIsOpen(nextOpen);
    const shouldClearQuery = !nextOpen;

    if (shouldClearQuery) {
      setQuery("");
      setDebouncedQuery("");
    }
  }

  return {
    debouncedQuery: normalizedDebouncedQuery,
    handleOpenChange,
    hasMinimumLength,
    isOpen,
    isQuerySettled,
    normalizedQuery,
    query,
    setQuery,
  };
}
