import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useAppNavigationState } from "@/app/hooks/use-app-navigation-state.js";
import { AppSections } from "@/app/navigation.js";
import {
  EnvelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Display-ready record used to confirm the detail overlay selection.
 *
 * @remarks
 * Opening this envelope must select it and switch the current overlay.
 *
 */
const envelope: Envelope = {
  id: "NX-2025-084",
  title: "Services agreement",
  recipient: "Mariana Costa",
  initials: "MC",
  status: EnvelopeDisplayStatuses.AwaitingSignature,
  updatedAt: "Há 12 min",
};

/**
 * Canonical document route used by navigation assertions.
 *
 * @remarks It is one of the shell's implemented sections.
 *
 */
const DOCUMENTS_PATH = "/documents";

/**
 * Unknown destination retained when displaying the not-found state.
 *
 * @remarks Its query and fragment must remain unchanged.
 *
 */
const UNKNOWN_URL = "/unknown?keep=1#section";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it.each([
  ["/", AppSections.Overview],
  ["/dashboard", AppSections.Overview],
  ["/envelopes", AppSections.Envelopes],
  [DOCUMENTS_PATH, AppSections.Documents],
  ["/templates", AppSections.Templates],
  ["/contacts", AppSections.Contacts],
  ["/settings", AppSections.Settings],
] as const)(
  "restores %s without modifying its query or fragment",
  (path, section) => {
    const url = `${path}?page=2&view=grid#details`;
    window.history.replaceState(null, "", url);
    const { result } = renderHook(() => useAppNavigationState());
    expect(result.current.section).toBe(section);
    expect(result.current.isNotFound).toBe(false);
    expect(
      window.location.pathname + window.location.search + window.location.hash,
    ).toBe(url);
  },
);

it("follows history changes and identifies unknown paths without redirecting", () => {
  window.history.replaceState(null, "", "/documents?filter=recent#preview");
  const { result } = renderHook(() => useAppNavigationState());
  act(() => {
    window.history.pushState(null, "", UNKNOWN_URL);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current.isNotFound).toBe(true);
  expect(window.location.href).toContain(UNKNOWN_URL);
  act(() => {
    window.history.replaceState(null, "", "/templates?view=grid#top");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current.section).toBe(AppSections.Templates);
  expect(result.current.isNotFound).toBe(false);
});

it("closes the sidebar when navigating and toggles the selected overlay", () => {
  const { result } = renderHook(() => useAppNavigationState());

  expect(result.current.section).toBe(AppSections.Overview);
  expect(result.current.isSidebarOpen).toBe(false);

  act(() => {
    result.current.setSidebarOpen(true);
    result.current.changeSection(AppSections.Documents);
  });

  expect(result.current.section).toBe(AppSections.Documents);
  expect(window.location.pathname).toBe(DOCUMENTS_PATH);
  expect(result.current.isSidebarOpen).toBe(false);

  act(() => {
    result.current.toggleOverlay("profile");
  });
  expect(result.current.overlay).toBe("profile");

  act(() => {
    result.current.toggleOverlay("profile");
  });
  expect(result.current.overlay).toBeNull();
});

it("selects an envelope before opening its detail overlay", () => {
  const { result } = renderHook(() => useAppNavigationState());

  act(() => {
    result.current.openEnvelope(envelope);
  });

  expect(result.current.selectedEnvelope).toBe(envelope);
  expect(result.current.overlay).toBe("detail");
});
