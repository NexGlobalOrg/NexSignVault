import { ThemeProvider } from "@nex-ui/react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsPage } from "@/modules/settings/presentation/SettingsPage.js";
import { SettingsPreferenceRow } from "@/modules/settings/presentation/SettingsPreferenceRow.js";

/**
 * Translation key for the theme preference label.
 *
 * @remarks
 * It confirms the appearance row renders the shared theme selector.
 *
 */
const THEME_LABEL_KEY = "common:theme.label";
/**
 * Expected page title translation key.
 *
 * @remarks
 * The mocked translator returns translation keys unchanged.
 *
 */
const SETTINGS_TITLE_KEY = "settings:title";
/**
 * Expected appearance section title key.
 *
 * @remarks
 * Used to verify the registered section heading.
 *
 */
const APPEARANCE_TITLE_KEY = "settings:appearance.title";
/**
 * Expected language section title key.
 *
 * @remarks
 * Used to verify the registered section heading.
 *
 */
const LANGUAGE_TITLE_KEY = "settings:languageRegion.title";
/**
 * Expected English choice label key.
 *
 * @remarks
 * Used to verify the active language control state.
 *
 */
const ENGLISH_LABEL_KEY = "common:language.english";
/**
 * Translation key for the System theme option.
 *
 * @remarks
 * It confirms the default theme provider mode is shown as the selected value.
 *
 */
const SYSTEM_THEME_KEY = "common:theme.system";
/**
 * Number of preference rows on the default settings page.
 *
 * @remarks
 * Appearance, language, and timezone rows share one composition.
 *
 */
const DEFAULT_SETTING_ROW_COUNT = 3;
/**
 * Number of registered sections on the default settings page.
 *
 * @remarks
 * Appearance and language/region are the current sections.
 *
 */
const DEFAULT_SECTION_COUNT = 2;
/**
 * Number of direct children in every shared preference row.
 *
 * @remarks
 * Each row contains one copy column and one control column.
 *
 */
const ROW_COLUMN_COUNT = 2;
/**
 * Selector for the shared preference label copy element.
 *
 * @remarks
 * Shared assertions keep row composition checks consistent.
 *
 */
const preferenceLabelSelector = ".settings-preference-label";
/**
 * Selector for the shared preference description copy element.
 *
 * @remarks
 * Shared assertions keep row composition checks consistent.
 *
 */
const preferenceDescriptionSelector = ".settings-preference-description";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
    language: "en",
    changeLanguage: vi.fn().mockResolvedValue(true),
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Renders the default settings page with an isolated preference port.
 *
 * @remarks The fixture models English language and browser-following timezone mode.
 *
 * @returns The settings page rendered with English and Automatic defaults.
 *
 */
function renderDefaultSettingsPage() {
  return render(
    <ThemeProvider defaultMode="system" storage={null}>
      <SettingsPage
        preferences={{ language: "en", timeZone: { mode: "automatic" } }}
        updatePreferences={vi.fn().mockResolvedValue(true)}
      />
    </ThemeProvider>,
  );
}

describe("SettingsPage", () => {
  it("renders the default modular sections with their headings and controls", () => {
    renderDefaultSettingsPage();

    expect(
      screen.getByRole("heading", { name: SETTINGS_TITLE_KEY }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: APPEARANCE_TITLE_KEY }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("settings:appearance.description"),
    ).toBeInTheDocument();
    const themeSelect = screen.getByRole("combobox", {
      name: new RegExp(THEME_LABEL_KEY),
    });
    expect(themeSelect).toHaveTextContent(SYSTEM_THEME_KEY);
    expect(
      screen.getByRole("heading", { name: LANGUAGE_TITLE_KEY }),
    ).toBeInTheDocument();
    const languageSelect = screen.getByRole("combobox", {
      name: new RegExp(ENGLISH_LABEL_KEY),
    });
    expect(languageSelect).toHaveTextContent(ENGLISH_LABEL_KEY);
    expect(languageSelect).toBeEnabled();
    expect(
      screen.getByRole("button", { name: /settings:timeZone.label/ }),
    ).toBeInTheDocument();
  });
});

describe("SettingsPage composition", () => {
  it("renders every setting in one shared label-description-control row structure", () => {
    const { container } = renderDefaultSettingsPage();
    const rows = [
      ...container.querySelectorAll<HTMLElement>(".settings-preference-row"),
    ];

    expect(rows).toHaveLength(DEFAULT_SETTING_ROW_COUNT);
    for (const row of rows) {
      const copy = row.querySelector(".settings-preference-copy");
      const control = row.querySelector(".settings-preference-control");
      expect(copy?.querySelector(preferenceLabelSelector)).not.toBeNull();
      expect(copy?.querySelector(preferenceDescriptionSelector)).not.toBeNull();
      expect(control).not.toBeNull();
      expect(row.children).toHaveLength(ROW_COLUMN_COUNT);
    }
    expect(container.querySelectorAll(".settings-section")).toHaveLength(
      DEFAULT_SECTION_COUNT,
    );
  });

  it("accepts additional registered sections without changing the page layout", () => {
    render(
      <ThemeProvider defaultMode="system" storage={null}>
        <SettingsPage
          sections={[
            {
              id: "future",
              titleKey: SETTINGS_TITLE_KEY,
              descriptionKey: "settings:description",
              component: () => <p>Future setting content</p>,
            },
          ]}
          preferences={{ language: "en", timeZone: { mode: "automatic" } }}
          updatePreferences={vi.fn().mockResolvedValue(true)}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("Future setting content")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: SETTINGS_TITLE_KEY, level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: new RegExp(ENGLISH_LABEL_KEY) }),
    ).not.toBeInTheDocument();
  });
});

describe("SettingsPreferenceRow", () => {
  it("omits the description copy when no description is supplied", () => {
    const { container } = render(
      <SettingsPreferenceRow label="Custom setting">
        <span>Control</span>
      </SettingsPreferenceRow>,
    );

    expect(container.querySelector(preferenceLabelSelector)).toHaveTextContent(
      "Custom setting",
    );
    expect(container.querySelector(preferenceDescriptionSelector)).toBeNull();
  });
});
