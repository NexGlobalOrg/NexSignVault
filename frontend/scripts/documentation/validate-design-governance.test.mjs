import { describe, expect, it, vi } from "vitest";

import {
  designGovernancePaths,
  inspectDesignGovernance,
  requiredDesignQualitySections,
  requiredExampleSections,
  runCheck,
} from "#scripts/documentation/validate-design-governance.mjs";

/**
 * Fixture document headings and references reused across valid snapshots.
 *
 * @remarks
 * Centralized strings avoid drift between test scenarios.
 *
 */
const fixtureDocuments = {
  antiPatternsHeading: "## Other examples",
  frontendInstructionsHeading: "# Web application instructions",
  qualityHeading: "## Frontend accessibility workflow",
  uxAntiPatternsReference: "docs/ux/anti-patterns.md",
  uxGuidelinesReference: "docs/ux/guidelines.md",
  uxArchetypesReference: "docs/ux/page-archetypes.md",
  uxReadmeReference: "docs/ux/README.md",
};

/**
 * Shared evidence sentence stated in the valid preview documents.
 *
 * @remarks
 * Both the UX index and guidelines must carry this exact evidence phrasing.
 *
 */
const evidenceSentence =
  "Record before-and-after screenshots, compare Storybook examples, and mark visually unverified runs.";
/**
 * Shared settings composition reference used by valid fixture skills.
 *
 * @remarks
 * Tests remove it to verify the skill reference requirement.
 *
 */
const settingsCompositionFixture =
  "Settings page composition standard guides preference rows.";

/**
 * Builds a complete document map that satisfies every design governance rule.
 *
 * @remarks
 * Tests remove or mutate one value at a time to exercise a single boundary.
 *
 * @returns Repository-relative design governance documents keyed by path.
 *
 */
function createValidDocuments() {
  return {
    [designGovernancePaths.uxIndex]: [
      "# UX governance",
      "",
      "[guidelines](./guidelines.md)",
      "[archetypes](./page-archetypes.md)",
      "[anti-patterns](./anti-patterns.md)",
      "",
      "Complete the visual self-review before completion.",
      evidenceSentence,
    ].join("\n"),
    [designGovernancePaths.guidelines]: [
      "# UX guidelines",
      "",
      ...requiredDesignQualitySections.flatMap((heading) => [heading, ""]),
      "Resend is a visual quality reference.",
      "AI-generated patterns are rejected by the visual quality gate.",
      evidenceSentence,
    ].join("\n"),
    [designGovernancePaths.archetypes]:
      "# Page archetypes\n\nShared page frame.",
    [designGovernancePaths.antiPatterns]: [
      fixtureDocuments.antiPatternsHeading,
      "",
      ...requiredExampleSections.flatMap((heading) => [heading, ""]),
    ].join("\n"),
    [designGovernancePaths.visualQualitySkill]: [
      fixtureDocuments.qualityHeading,
      "",
      fixtureDocuments.uxReadmeReference,
      fixtureDocuments.uxGuidelinesReference,
      fixtureDocuments.uxArchetypesReference,
      fixtureDocuments.uxAntiPatternsReference,
      "Inspect existing design patterns before composing.",
      settingsCompositionFixture,
      "Record the visual self-review.",
      "measurable visual standards, AI-generated UI anti-patterns, visual quality gate, browser inspection.",
      "Capture before-and-after screenshots when available, compare Storybook examples, and mark visually unverified runs.",
    ].join("\n"),
    [designGovernancePaths.frontendAgents]: [
      fixtureDocuments.frontendInstructionsHeading,
      "",
      fixtureDocuments.uxReadmeReference,
      "frontend-accessibility/SKILL.md",
      "visual self-review",
      "measurable visual standards AI-generated UI anti-patterns visual quality gate browser inspection",
      "before-and-after screenshots Storybook examples visually unverified",
    ].join("\n"),
  };
}

describe("inspectDesignGovernance", () => {
  it("accepts canonical documents that state every requirement", () => {
    const findings = inspectDesignGovernance(createValidDocuments());

    expect(findings).toEqual([]);
  });

  it("reports a missing or empty required document", () => {
    const documents = createValidDocuments();
    delete documents[designGovernancePaths.archetypes];
    documents[designGovernancePaths.guidelines] = "   ";

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.archetypes} is missing or empty; preserve the canonical design governance documents.`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.guidelines} is missing or empty; preserve the canonical design governance documents.`,
    );
  });

  it("reports missing and duplicated design quality requirement sections", () => {
    const documents = createValidDocuments();
    const heading = "### Information density";
    documents[designGovernancePaths.guidelines] = documents[
      designGovernancePaths.guidelines
    ]
      .replace(`${heading}\n`, "")
      .replace(
        "### Visual hierarchy",
        "### Visual hierarchy\n### Visual hierarchy",
      );

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.guidelines} is missing the required design governance section "${heading}".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.guidelines} duplicates the design governance section "### Visual hierarchy".`,
    );
  });

  it("reports missing acceptable and unacceptable example sections", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.antiPatterns] =
      fixtureDocuments.antiPatternsHeading;

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.antiPatterns} is missing the required design governance section "### Acceptable composition".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.antiPatterns} is missing the required design governance section "### Unacceptable composition".`,
    );
  });

  it("reports a skill that drops pattern inspection and self-review", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.visualQualitySkill] = [
      fixtureDocuments.qualityHeading,
      fixtureDocuments.uxReadmeReference,
      fixtureDocuments.uxGuidelinesReference,
      fixtureDocuments.uxArchetypesReference,
      fixtureDocuments.uxAntiPatternsReference,
    ].join("\n");

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.visualQualitySkill} is missing the required design governance reference "existing design patterns".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.visualQualitySkill} is missing the required design governance reference "visual self-review".`,
    );
  });

  it("reports a skill that omits screenshot evidence and visually unverified reporting", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.visualQualitySkill] = documents[
      designGovernancePaths.visualQualitySkill
    ]
      .replace("before-and-after screenshots", "")
      .replace("visually unverified", "");

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.visualQualitySkill} is missing the required design governance reference "before-and-after screenshots".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.visualQualitySkill} is missing the required design governance reference "visually unverified".`,
    );
  });

  it("reports frontend instructions that omit Storybook comparison evidence", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.frontendAgents] = documents[
      designGovernancePaths.frontendAgents
    ].replace("Storybook examples", "");

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.frontendAgents} is missing the required design governance reference "Storybook examples".`,
    );
  });

  it("reports an AGENTS file that omits the canonical design gate", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.frontendAgents] =
      fixtureDocuments.frontendInstructionsHeading;

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.frontendAgents} is missing the required design governance reference "docs/ux/README.md".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.frontendAgents} is missing the required design governance reference "frontend-accessibility/SKILL.md".`,
    );
  });
});

describe("settings composition standard", () => {
  it("requires the settings page composition section and skill reference", () => {
    const documents = createValidDocuments();
    documents[designGovernancePaths.guidelines] = documents[
      designGovernancePaths.guidelines
    ].replace("### Settings page composition\n", "");
    documents[designGovernancePaths.visualQualitySkill] = documents[
      designGovernancePaths.visualQualitySkill
    ].replace(settingsCompositionFixture, "");

    const findings = inspectDesignGovernance(documents);

    expect(findings).toContain(
      `${designGovernancePaths.guidelines} is missing the required design governance section "### Settings page composition".`,
    );
    expect(findings).toContain(
      `${designGovernancePaths.visualQualitySkill} is missing the required design governance reference "Settings page composition".`,
    );
  });
});

describe("design governance checker process", () => {
  it("returns a failing code and prints findings for an invalid snapshot", () => {
    const errorMessage = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const result = runCheck(new Map());

    expect(result).toBe(1);
    expect(errorMessage).toHaveBeenCalledWith(
      "Design governance violations were found:",
    );
    errorMessage.mockRestore();
  });

  it("validates the current repository documents", () => {
    const successMessage = vi
      .spyOn(console, "log")
      .mockImplementation(() => undefined);

    const result = runCheck();

    expect(result).toBe(0);
    expect(successMessage).toHaveBeenCalledOnce();
    expect(successMessage).toHaveBeenCalledWith(
      expect.stringContaining("design quality requirements"),
    );
    successMessage.mockRestore();
  });
});
