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

afterEach(cleanup);

it("closes the sidebar when navigating and toggles the selected overlay", () => {
  const { result } = renderHook(() => useAppNavigationState());

  expect(result.current.section).toBe(AppSections.Overview);
  expect(result.current.isSidebarOpen).toBe(false);

  act(() => {
    result.current.setSidebarOpen(true);
    result.current.changeSection(AppSections.Documents);
  });

  expect(result.current.section).toBe(AppSections.Documents);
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
