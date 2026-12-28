import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useLocationFilter } from "@/shared/hooks/use-location-filter.js";

/**
 * Active filter query retaining an unrelated parameter.
 *
 * @remarks Used to verify history updates do not alter unrelated state.
 *
 */
const activeStatusQuery = "?status=active&keep=1";

/**
 * Unsupported status reaching the setter without compile-time validation.
 *
 * @remarks
 * The cast models an unchecked runtime caller so the test can prove the hook
 * ignores values outside its supported set instead of applying them.
 *
 */
const unsupportedStatus = "unknown" as "all" | "active";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it.each(["/contacts", "/templates"])(
  "restores and updates the collection status at %s",
  (path) => {
    window.history.replaceState(null, "", `${path}?status=archived&keep=1#top`);
    const { result } = renderHook(() =>
      useLocationFilter(path, ["all", "active", "archived"]),
    );
    expect(result.current[0]).toBe("archived");
    act(() => {
      result.current[1]("active");
    });
    expect(window.location.search).toBe(activeStatusQuery);
    expect(window.location.hash).toBe("#top");
    act(() => {
      window.history.replaceState(null, "", `${path}?status=archived#top`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current[0]).toBe("archived");
  },
);

it("uses the default for an unknown status without changing the URL", () => {
  window.history.replaceState(null, "", "/contacts?status=unknown#top");
  const { result } = renderHook(() =>
    useLocationFilter("/contacts", ["all", "active"]),
  );
  expect(result.current[0]).toBe("all");
  expect(window.location.search).toBe("?status=unknown");
});

it("ignores unsupported changes and removes the default status only", () => {
  window.history.replaceState(null, "", "/contacts?status=active&keep=1#top");
  const { result } = renderHook(() =>
    useLocationFilter("/contacts", ["all", "active"]),
  );
  act(() => {
    result.current[1](unsupportedStatus);
  });
  expect(result.current[0]).toBe("active");
  expect(window.location.search).toBe(activeStatusQuery);
  act(() => {
    result.current[1]("all");
  });
  expect(result.current[0]).toBe("all");
  expect(window.location.search).toBe("?keep=1");
  expect(window.location.hash).toBe("#top");
});
