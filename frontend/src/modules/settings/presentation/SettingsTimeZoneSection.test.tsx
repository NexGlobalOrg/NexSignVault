import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SessionPreferences } from "@nexsignvault/validation/session";

import { SettingsTimeZoneSection } from "@/modules/settings/presentation/SettingsTimeZoneSection.js";

/**
 * Automatic mode fixture for selector defaults.
 *
 * @remarks It verifies the setting uses the browser zone without saving one.
 *
 */
const AUTOMATIC_PREFERENCE: SessionPreferences["timeZone"] = {
  mode: "automatic",
};
/**
 * Timezone control label returned by the translation test double.
 *
 * @remarks Tests query the trigger by its accessible label.
 *
 */
const TIME_ZONE_LABEL = "settings:timeZone.label";
/**
 * Search input label returned by the translation test double.
 *
 * @remarks Tests query the integrated AsyncSelect search field by this name.
 *
 */
const SEARCH_LABEL = "settings:timeZone.searchLabel";
/**
 * Failed preference update message returned by the translation test double.
 *
 * @remarks The error test confirms failed saves are not announced as success.
 *
 */
const UPDATE_FAILURE = "settings:timeZone.saveFailed";
/**
 * Persisted success status returned by the translation test double.
 *
 * @remarks It appears only after the injected update operation resolves true.
 *
 */
const SAVED_STATUS = "settings:timeZone.saved";
/**
 * IANA identifier selected by the search test.
 *
 * @remarks Intl canonicalizes the historical spelling to this zone identifier.
 *
 */
const KATHMANDU_ZONE = "Asia/Katmandu";
/**
 * Time advanced to exercise the live preview interval.
 *
 * @remarks
 * One minute always advances the formatted local time.
 *
 */
const PREVIEW_ADVANCE_MS = 60_000;

/**
 * Opens timezone search and returns its editable combobox input.
 *
 * @remarks The trigger is a button; the search field is the combobox.
 *
 * @returns Search input inside the anchored options popup.
 *
 */
async function openTimeZoneSearch(): Promise<HTMLElement> {
  const trigger = screen.getByRole("button", {
    name: new RegExp(TIME_ZONE_LABEL),
  });
  fireEvent.click(trigger);
  return screen.findByRole("combobox", { name: SEARCH_LABEL });
}

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

it("searches by IANA identifier and persists a Manual timezone", async () => {
  const updatePreferences = vi.fn().mockResolvedValue(true);
  render(
    <SettingsTimeZoneSection
      preference={AUTOMATIC_PREFERENCE}
      updatePreferences={updatePreferences}
    />,
  );
  const search = await openTimeZoneSearch();
  fireEvent.change(search, { target: { value: KATHMANDU_ZONE } });
  fireEvent.click(await screen.findByRole("option", { name: /Kathmandu/i }));

  expect(await screen.findByText(SAVED_STATUS)).toBeInTheDocument();
  expect(updatePreferences).toHaveBeenCalledWith({
    timeZone: { mode: "manual", zone: KATHMANDU_ZONE },
  });
});

it("persists Automatic mode and reports a failed update without success feedback", async () => {
  const updatePreferences = vi.fn().mockResolvedValue(false);
  render(
    <SettingsTimeZoneSection
      preference={{ mode: "manual", zone: "America/New_York" }}
      updatePreferences={updatePreferences}
    />,
  );
  const search = await openTimeZoneSearch();
  fireEvent.change(search, { target: { value: "Automatic" } });
  fireEvent.click(await screen.findByRole("option", { name: /automatic/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(UPDATE_FAILURE);
  expect(screen.queryByText(SAVED_STATUS)).not.toBeInTheDocument();
  expect(updatePreferences).toHaveBeenCalledWith({
    timeZone: { mode: "automatic" },
  });
});

it("shows a compact localized live preview associated with the timezone control", () => {
  render(
    <SettingsTimeZoneSection
      preference={AUTOMATIC_PREFERENCE}
      updatePreferences={vi.fn().mockResolvedValue(true)}
    />,
  );
  const trigger = screen.getByRole("button", {
    name: new RegExp(TIME_ZONE_LABEL),
  });
  const preview = screen.getByText("settings:timeZone.preview").closest("p");
  expect(preview).not.toBeNull();
  expect(preview).toHaveClass("settings-time-zone-preview");
  expect(trigger).toHaveAttribute("aria-describedby", preview?.id);
  expect(screen.getByRole("time")).toHaveAttribute(
    "dateTime",
    expect.stringMatching(/Z$/),
  );
  expect(screen.getByText(/UTC[+-]\d{2}:\d{2}/)).toBeInTheDocument();
});

it("refreshes the live preview while the settings section remains mounted", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T10:00:00.000Z"));
  render(
    <SettingsTimeZoneSection
      preference={AUTOMATIC_PREFERENCE}
      updatePreferences={vi.fn().mockResolvedValue(true)}
    />,
  );
  const initialTime = screen.getByRole("time").textContent;
  act(() => {
    vi.advanceTimersByTime(PREVIEW_ADVANCE_MS);
  });
  expect(screen.getByRole("time").textContent).not.toBe(initialTime);
});
