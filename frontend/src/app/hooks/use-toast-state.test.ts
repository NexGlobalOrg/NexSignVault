import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useToastState } from "@/app/hooks/use-toast-state.js";

/**
 * Splits the application's toast timeout into replacement and expiry intervals.
 *
 * @remarks
 * The second message is shown before the first timer could expire.
 *
 */
const FIRST_TOAST_AGE_MS = 2000;
/**
 * Advances into the replacement toast's lifetime before expiry.
 *
 * @remarks
 * The interval is shorter than the toast's configured display duration.
 *
 */
const SECOND_TOAST_AGE_MS = 1200;
/**
 * First visible message replaced by the second toast.
 *
 * @remarks
 * Its pending timer must not clear the newer message.
 *
 */
const FIRST_MESSAGE = "First message";
/**
 * Message expected to survive the original toast timer.
 *
 * @remarks
 * It expires only after its own timeout elapses.
 *
 */
const SECOND_MESSAGE = "Second message";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("replaces the toast timer and dismisses only the latest message", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useToastState());

  act(() => {
    result.current.showToast(FIRST_MESSAGE);
  });
  act(() => {
    vi.advanceTimersByTime(FIRST_TOAST_AGE_MS);
    result.current.showToast(SECOND_MESSAGE);
  });

  act(() => {
    vi.advanceTimersByTime(SECOND_TOAST_AGE_MS);
  });
  expect(result.current.message).toBe(SECOND_MESSAGE);

  act(() => {
    vi.advanceTimersByTime(FIRST_TOAST_AGE_MS);
  });
  expect(result.current.message).toBe("");
});

it("cancels the timer on explicit dismissal and unmount", () => {
  vi.useFakeTimers();
  const { result, unmount } = renderHook(() => useToastState());

  act(() => {
    result.current.showToast("Dismiss me");
    result.current.clearToast();
  });
  expect(result.current.message).toBe("");

  act(() => {
    result.current.showToast("Unmount me");
  });
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
