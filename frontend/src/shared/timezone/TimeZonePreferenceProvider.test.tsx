import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TimeZonePreference } from "@nexsignvault/validation/session";

import type * as timeZoneModule from "@/shared/timezone/time-zone.js";
import {
  TimeZonePreferenceProvider,
  useEffectiveTimeZone,
} from "@/shared/timezone/TimeZonePreferenceProvider.js";

/**
 * New mocked browser zone after an Automatic-mode focus event.
 *
 * @remarks It is intentionally distinct from the original default zone.
 *
 */
const TRAVEL_BROWSER_ZONE = "Asia/Tokyo";
/**
 * Mutable test-only value returned by the browser timezone detector mock.
 *
 * @remarks The provider observes focus/visibility events and resolves it again.
 *
 */
const detectedZone = vi.hoisted(() => ({ value: "America/New_York" }));
/**
 * Default mocked browser zone in Automatic mode tests.
 *
 * @remarks This is changed per test to emulate switching browser/device locale.
 *
 */
const DEFAULT_BROWSER_ZONE = detectedZone.value;

/**
 * Saved manual preference used by the provider test.
 *
 * @remarks It remains stable while the mocked browser zone changes.
 *
 */
const MANUAL_TEST_ZONE = "America/Sao_Paulo";

vi.mock("@/shared/timezone/time-zone.js", async (importOriginal) => {
  const actual = await importOriginal<typeof timeZoneModule>();
  return {
    ...actual,
    detectBrowserTimeZone: () => detectedZone.value,
  };
});

/**
 * Renders the effective zone to observe provider updates through React.
 *
 * @remarks It intentionally contains no formatter or state of its own.
 *
 * @returns The provider's currently resolved IANA timezone.
 *
 */
function EffectiveZoneText() {
  const { zone } = useEffectiveTimeZone();
  return <span data-testid={EFFECTIVE_ZONE_TEST_ID}>{zone}</span>;
}

/**
 * Stable test id used to read the provider's resolved zone.
 *
 * @remarks The same selector verifies Automatic refresh and Manual stability.
 *
 */
const EFFECTIVE_ZONE_TEST_ID = "effective-time-zone";

afterEach(() => {
  cleanup();
  detectedZone.value = DEFAULT_BROWSER_ZONE;
});

describe("TimeZonePreferenceProvider", () => {
  it("follows a changed browser zone in Automatic mode without remounting", () => {
    const preference: TimeZonePreference = { mode: "automatic" };
    render(
      <TimeZonePreferenceProvider preference={preference}>
        <EffectiveZoneText />
      </TimeZonePreferenceProvider>,
    );
    expect(screen.getByTestId(EFFECTIVE_ZONE_TEST_ID)).toHaveTextContent(
      DEFAULT_BROWSER_ZONE,
    );

    detectedZone.value = TRAVEL_BROWSER_ZONE;
    fireEvent.focus(window);

    expect(screen.getByTestId(EFFECTIVE_ZONE_TEST_ID)).toHaveTextContent(
      TRAVEL_BROWSER_ZONE,
    );
  });

  it("retains a valid Manual zone when the browser timezone changes", () => {
    const preference: TimeZonePreference = {
      mode: "manual",
      zone: MANUAL_TEST_ZONE,
    };
    render(
      <TimeZonePreferenceProvider preference={preference}>
        <EffectiveZoneText />
      </TimeZonePreferenceProvider>,
    );
    detectedZone.value = TRAVEL_BROWSER_ZONE;
    fireEvent.focus(window);

    expect(screen.getByTestId(EFFECTIVE_ZONE_TEST_ID)).toHaveTextContent(
      MANUAL_TEST_ZONE,
    );
  });
});
