import { ThemeProvider } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsAppearanceSection } from "@/modules/settings/presentation/SettingsAppearanceSection.js";

/**
 * Translation key for the theme preference label.
 *
 * @remarks
 * The mocked translator returns keys unchanged for accessible-name checks.
 *
 */
const THEME_LABEL_KEY = "common:theme.label";
/**
 * Translation key for the Light theme option.
 *
 * @remarks
 * It is selected in the persistence test.
 *
 */
const LIGHT_OPTION_KEY = "common:theme.light";
/**
 * Translation key for the Dark theme option.
 *
 * @remarks
 * It verifies all supported theme choices are available.
 *
 */
const DARK_OPTION_KEY = "common:theme.dark";
/**
 * Translation key for the System theme option.
 *
 * @remarks
 * It verifies the default provider mode appears as the selected value.
 *
 */
const SYSTEM_OPTION_KEY = "common:theme.system";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SettingsAppearanceSection", () => {
  it("renders a labelled theme row with Light, Dark, and System options", async () => {
    const handleModeChange = vi.fn();
    render(
      <ThemeProvider
        defaultMode="system"
        onModeChange={handleModeChange}
        storage={null}
      >
        <SettingsAppearanceSection />
      </ThemeProvider>,
    );

    expect(
      screen.getByText(THEME_LABEL_KEY, {
        selector: "span.settings-preference-label",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("settings:appearance.themeDescription"),
    ).toBeInTheDocument();
    const trigger = screen.getByRole("combobox", {
      name: new RegExp(THEME_LABEL_KEY),
    });
    expect(trigger).toHaveTextContent(SYSTEM_OPTION_KEY);

    fireEvent.click(trigger);
    expect(
      await screen.findByRole("option", { name: LIGHT_OPTION_KEY }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: DARK_OPTION_KEY }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: SYSTEM_OPTION_KEY }),
    ).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("option", { name: LIGHT_OPTION_KEY }));
    expect(handleModeChange).toHaveBeenCalledWith("light");
    expect(
      screen.getByRole("combobox", { name: new RegExp(THEME_LABEL_KEY) }),
    ).toHaveTextContent(LIGHT_OPTION_KEY);
  });
});
