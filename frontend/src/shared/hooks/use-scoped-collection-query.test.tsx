import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useScopedCollectionQuery } from "@/shared/hooks/use-scoped-collection-query.js";

/**
 * Minimal collection payload for isolated query-state tests.
 *
 * @remarks
 * These strings stand in for feature-owned records.
 *
 */
interface TestCollection {
  /**
   * Records returned for the requested scope.
   *
   * @remarks Empty arrays represent a successful empty collection.
   *
   */
  readonly items: string[];
}

it("preserves a loaded empty collection during a refresh", async () => {
  const load = vi
    .fn<(signal: AbortSignal) => Promise<TestCollection>>()
    .mockResolvedValueOnce({ items: [] })
    .mockImplementation(() => new Promise(() => undefined));
  const { result } = renderHook(() => useScopedCollectionQuery("scope", load));
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });
  act(() => {
    void result.current.reload();
  });
  await waitFor(() => {
    expect(result.current.isPending).toBe(true);
  });
  expect(result.current.hasData).toBe(true);
  expect(result.current.items).toEqual([]);
});

it("exposes a failed initial request without fabricating empty data", async () => {
  const load = vi
    .fn<(signal: AbortSignal) => Promise<TestCollection>>()
    .mockRejectedValue(new Error("unavailable"));
  const { result } = renderHook(() => useScopedCollectionQuery("scope", load));
  await waitFor(() => {
    expect(result.current.hasError).toBe(true);
  });
  expect(result.current.hasData).toBe(false);
  expect(result.current.isPending).toBe(false);
});
