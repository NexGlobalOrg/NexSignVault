import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

it("blocks concurrent calls and releases the guard when work settles", async () => {
  const { result } = renderHook(usePendingAction);
  let resolve: (() => void) | undefined;
  const operation = vi.fn(
    () =>
      new Promise<void>((complete) => {
        resolve = complete;
      }),
  );
  let pending: Promise<void> | undefined;
  act(() => {
    pending = result.current.run("save", operation);
    void result.current.run("save", operation);
  });
  expect(operation).toHaveBeenCalledOnce();
  expect(result.current.pending).toBe("save");
  await act(async () => {
    resolve?.();
    await pending;
  });
  expect(result.current.pending).toBeNull();
  await act(async () => {
    await result.current.run("retry", async () => Promise.resolve());
  });
  expect(result.current.pending).toBeNull();
});

it("releases the guard after an operation fails", async () => {
  const { result } = renderHook(usePendingAction);
  /**
   * Provides a rejected action to verify guard cleanup on failure.
   *
   * @remarks The hook must release the guard even when work rejects.
   *
   * @returns A rejected promise representing the failed operation.
   *
   */
  const failedOperation = () => Promise.reject(new Error("failed"));
  await act(async () => {
    await expect(result.current.run("save", failedOperation)).rejects.toThrow(
      "failed",
    );
  });
  expect(result.current.pending).toBeNull();
});
