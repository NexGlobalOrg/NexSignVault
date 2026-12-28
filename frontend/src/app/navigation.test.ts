import { describe, expect, it } from "vitest";

import { AppSections, isResourceSection } from "@/app/navigation.js";

describe("isResourceSection", () => {
  it.each([
    [AppSections.Overview, false],
    [AppSections.Settings, false],
    [AppSections.Envelopes, false],
    [AppSections.Contacts, true],
    [AppSections.Documents, true],
    [AppSections.Templates, true],
  ] as const)(
    "classifies %s as a resource section: %s",
    (section, expected) => {
      expect(isResourceSection(section)).toBe(expected);
    },
  );
});
