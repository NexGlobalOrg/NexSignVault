import { describe, expect, it } from "vitest";

import { AppSections, isSecondarySection } from "@/app/navigation.js";

describe("isSecondarySection", () => {
  it.each([
    [AppSections.Overview, false],
    [AppSections.Envelopes, false],
    [AppSections.Contacts, true],
    [AppSections.Documents, true],
    [AppSections.Templates, true],
  ] as const)(
    "classifies %s as a secondary section: %s",
    (section, expected) => {
      expect(isSecondarySection(section)).toBe(expected);
    },
  );
});
