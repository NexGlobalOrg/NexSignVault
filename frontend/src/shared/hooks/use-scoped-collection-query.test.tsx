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

/**
 * Creates a collection response controlled by the test.
 *
 * @remarks The promise executor initializes its resolver synchronously.
 *
 * @returns A pending promise and its resolver.
 *
 * @throws {Error} If the resolver was not initialized.
 *
 */
function deferredCollection() {
  let resolveResult: ((value: TestCollection) => void) | undefined;
  const promise = new Promise<TestCollection>((resolve) => {
    resolveResult = resolve;
  });
  const resolve = resolveResult;
  const isMissingResolver = resolve === undefined;
  if (isMissingResolver) throw new Error("Missing collection resolver.");
  return { promise, resolve };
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

it("isolates a late manual refresh from a new query scope", async () => {
  const oldResponse = deferredCollection();
  const newResponse = deferredCollection();
  const expectedRequestCount = 3;
  const load = vi
    .fn<(signal: AbortSignal) => Promise<TestCollection>>()
    .mockResolvedValueOnce({ items: ["original"] })
    .mockReturnValueOnce(oldResponse.promise)
    .mockReturnValueOnce(newResponse.promise);
  const { result, rerender } = renderHook(
    ({ scope }) => useScopedCollectionQuery(scope, load),
    { initialProps: { scope: "old" } },
  );
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });
  const oldReload = result.current.reload;
  act(() => {
    void oldReload();
  });
  rerender({ scope: "new" });
  await waitFor(() => {
    expect(load).toHaveBeenCalledTimes(expectedRequestCount);
  });
  await act(async () => {
    oldResponse.resolve({ items: ["stale"] });
    await oldReload();
  });
  expect(result.current.isPending).toBe(true);
  expect(result.current.hasData).toBe(false);
  expect(load).toHaveBeenCalledTimes(expectedRequestCount);
  await act(async () => {
    newResponse.resolve({ items: ["current"] });
    await newResponse.promise;
  });
  expect(result.current.items).toEqual(["current"]);
  expect(result.current.isPending).toBe(false);
});

it("ignores older responses when refreshes of the same scope overlap", async () => {
  const firstResponse = deferredCollection();
  const secondResponse = deferredCollection();
  const load = vi
    .fn<(signal: AbortSignal) => Promise<TestCollection>>()
    .mockResolvedValueOnce({ items: ["original"] })
    .mockReturnValueOnce(firstResponse.promise)
    .mockReturnValueOnce(secondResponse.promise);
  const { result } = renderHook(() => useScopedCollectionQuery("scope", load));
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });
  act(() => {
    void result.current.reload();
    void result.current.reload();
  });
  await act(async () => {
    secondResponse.resolve({ items: ["newest"] });
    firstResponse.resolve({ items: ["outdated"] });
    await Promise.all([firstResponse.promise, secondResponse.promise]);
  });
  expect(result.current.items).toEqual(["newest"]);
  expect(result.current.isPending).toBe(false);
});

it("evicts old search scopes rather than growing the cache indefinitely", async () => {
  const load = vi
    .fn<(signal: AbortSignal) => Promise<TestCollection>>()
    .mockResolvedValue({ items: ["loaded"] });
  const { result, rerender } = renderHook(
    ({ scope }) => useScopedCollectionQuery(scope, load),
    { initialProps: { scope: "0" } },
  );
  const scopeCount = 21;
  for (let index = 0; index < scopeCount; index += 1) {
    rerender({ scope: String(index) });
    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
  }
  load.mockReturnValueOnce(new Promise(() => undefined));
  rerender({ scope: "0" });
  expect(result.current.hasData).toBe(false);
  expect(result.current.isPending).toBe(true);
});
