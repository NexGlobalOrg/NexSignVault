import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useGlobalSearchInput } from "@/modules/global-search/presentation/hooks/use-global-search-input.js";

/**
 * Query delay used to observe the input before and after debounce settlement.
 *
 * @remarks Matches the public pause behavior owned by the input hook.
 *
 */
const DEBOUNCE_MS = 250;
/**
 * DOM id the keyboard shortcut focuses when it opens global search.
 *
 * @remarks The component and input hook share this stable accessibility target.
 *
 */
const GLOBAL_SEARCH_INPUT_ID = "nexsignvault-global-search-input";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("normalizes input, settles the debounce, and clears on close", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useGlobalSearchInput(false));

  expect(result.current.isOpen).toBe(false);
  expect(result.current.hasMinimumLength).toBe(false);
  expect(result.current.isQuerySettled).toBe(true);

  act(() => {
    result.current.setQuery("  Árvore  ");
  });

  expect(result.current.normalizedQuery).toBe("arvore");
  expect(result.current.hasMinimumLength).toBe(true);
  expect(result.current.isQuerySettled).toBe(false);

  act(() => {
    vi.advanceTimersByTime(DEBOUNCE_MS);
  });

  expect(result.current.debouncedQuery).toBe("arvore");
  expect(result.current.isQuerySettled).toBe(true);

  act(() => {
    result.current.handleOpenChange(false);
  });

  expect(result.current.query).toBe("");
  expect(result.current.debouncedQuery).toBe("");
  expect(result.current.isQuerySettled).toBe(true);
});

it("opens from Control or Meta+K only when shortcuts are permitted", () => {
  const searchInput = document.createElement("input");
  searchInput.id = GLOBAL_SEARCH_INPUT_ID;
  document.body.append(searchInput);
  const externalInput = document.createElement("input");
  document.body.append(externalInput);
  const { result, unmount } = renderHook(() => useGlobalSearchInput(true));

  try {
    fireEvent.keyDown(externalInput, { ctrlKey: true, key: "k" });
    expect(result.current.isOpen).toBe(false);

    fireEvent.keyDown(window, { ctrlKey: true, shiftKey: true, key: "k" });
    fireEvent.keyDown(window, { metaKey: true, altKey: true, key: "k" });
    fireEvent.keyDown(window, { ctrlKey: true, key: "j" });
    expect(result.current.isOpen).toBe(false);

    fireEvent.keyDown(window, { metaKey: true, key: "K" });

    expect(result.current.isOpen).toBe(true);
    expect(searchInput).toHaveFocus();
  } finally {
    unmount();
    searchInput.remove();
    externalInput.remove();
  }
});

it("does not register an active shortcut when the shell disables it", () => {
  const { result } = renderHook(() => useGlobalSearchInput(false));

  fireEvent.keyDown(window, { ctrlKey: true, key: "k" });

  expect(result.current.isOpen).toBe(false);
});
