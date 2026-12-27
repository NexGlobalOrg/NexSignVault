import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Root stylesheet source inspected by the settings composition contract tests.
 *
 * @remarks
 * Reading the committed stylesheet once lets tests assert shared row alignment,
 * section separators, and responsive stacking declarations.
 *
 */
const stylesheet = readFileSync("src/styles.css", "utf8");
/**
 * Appearance section source inspected by the composition contract.
 *
 * @remarks
 * It must compose the shared row and labelled Nex UI theme selector.
 *
 */
const appearanceSource = readFileSync(
  "src/modules/settings/presentation/SettingsAppearanceSection.tsx",
  "utf8",
);
/**
 * Language section source inspected by the composition contract.
 *
 * @remarks
 * It must use the shared settings row composition.
 *
 */
const languageSource = readFileSync(
  "src/modules/settings/presentation/SettingsLanguageSection.tsx",
  "utf8",
);
/**
 * Timezone section source inspected by the composition contract.
 *
 * @remarks
 * It must use the shared row and associate the compact preview.
 *
 */
const timeZoneSource = readFileSync(
  "src/modules/settings/presentation/SettingsTimeZoneSection.tsx",
  "utf8",
);
/**
 * Shared settings row source inspected by the composition contract.
 *
 * @remarks
 * It owns the common label, description, and control column markup.
 *
 */
const rowSource = readFileSync(
  "src/modules/settings/presentation/SettingsPreferenceRow.tsx",
  "utf8",
);
/**
 * Settings page source inspected by the composition contract.
 *
 * @remarks
 * It must retain the shared page header and section registry.
 *
 */
const pageSource = readFileSync(
  "src/modules/settings/presentation/SettingsPage.tsx",
  "utf8",
);
/**
 * Shared selector token repeated across settings composition assertions.
 *
 * @remarks
 * It identifies the preference row class used by every setting.
 *
 */
const rowSelector = ".settings-preference-row";

/**
 * Extracts one top-level CSS rule block for a literal selector.
 *
 * @remarks
 * Only simple non-nested rule blocks are expected for the inspected selectors.
 *
 * @param selector - Literal selector text to locate.
 *
 * @returns The matching rule text, or an empty string when absent.
 *
 */
function findRule(selector) {
  const start = stylesheet.indexOf(`${selector} {`);
  if (start === -1) return "";
  const openBrace = stylesheet.indexOf("{", start);
  const end = stylesheet.indexOf("}", openBrace);
  if (openBrace === -1 || end === -1) return "";
  return stylesheet.slice(start, end + 1);
}

describe("settings page composition contract", () => {
  it("keeps shared desktop row columns, separators, and mobile stacking", () => {
    const row = findRule(rowSelector);
    expect(row).toContain(
      "grid-template-columns: minmax(0, 1fr) minmax(0, 20rem);",
    );
    expect(row).toContain("column-gap: var(--nex-space-6);");
    expect(row).toContain(
      "border-top: var(--nex-border-width) solid var(--nex-color-border-subtle);",
    );
    expect(findRule(".settings-section")).toContain(
      "border-bottom: var(--nex-border-width) solid var(--nex-color-border-subtle);",
    );
    expect(findRule(".settings-preference-control")).toContain("min-width: 0;");
    expect(stylesheet).toContain(
      ".settings-theme-select,\n.settings-language-select,\n.settings-time-zone-select {\n  width: 100%;\n}",
    );
    const normalized = stylesheet.replaceAll(/\s+/gu, " ");
    expect(normalized).toContain(
      `${rowSelector} { grid-template-columns: minmax(0, 1fr); row-gap: var(--nex-space-3); }`,
    );
    expect(stylesheet).not.toContain(".settings-theme-switcher");
  });

  it("uses the shared labelled row composition and Select theme control", () => {
    expect(rowSource).toContain("settings-preference-row");
    expect(rowSource).toContain("settings-preference-copy");
    expect(rowSource).toContain("settings-preference-label");
    expect(rowSource).toContain("settings-preference-description");
    expect(rowSource).toContain("settings-preference-control");
    for (const source of [appearanceSource, languageSource, timeZoneSource]) {
      expect(source).toContain("SettingsPreferenceRow");
    }
    expect(appearanceSource).toContain("<Select<ThemePreference>");
    expect(appearanceSource).toContain("useTheme()");
    expect(appearanceSource).not.toContain("ThemeSwitcher");
    expect(pageSource).toContain("<PageHeader");
    expect(pageSource).toContain("settingsSections");
  });

  it("keeps the timezone preview compact and associated with its control", () => {
    const previewRule = findRule(".settings-time-zone-preview");

    expect(previewRule).toContain("display: flex;");
    expect(previewRule).toContain("flex-wrap: wrap;");
    expect(timeZoneSource).toContain("aria-describedby={previewId}");
    expect(timeZoneSource).toContain("id={previewId}");
    expect(timeZoneSource).toContain("settings-time-zone-preview-zone");
    expect(timeZoneSource).toContain("window.setInterval(");
  });
});
