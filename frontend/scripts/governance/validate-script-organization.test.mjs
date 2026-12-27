import { describe, expect, it } from "vitest";

import {
  validateScriptOrganization,
  validateScriptPath,
} from "#scripts/governance/validate-script-organization.mjs";

/**
 * Repository script paths reused across the validation fixtures.
 *
 * @remarks
 * Centralizing them avoids drift between the inventory, its sources, and the
 * configuration references that point at them.
 *
 */
const scriptPaths = {
  cssValidator: "design/validate-css-semantic-colors.mjs",
  skillValidator: "governance/validate-skill-structure.mjs",
  skillValidatorTest: "governance/validate-skill-structure.test.mjs",
  orphanValidator: "governance/validate-orphan.mjs",
  cacheModule: "shared/validation-cache.mjs",
};
/**
 * Finding fragment asserted for generic script names.
 *
 * @remarks
 * Several forbidden names share the same diagnostic, so the fragment is
 * asserted through one constant.
 *
 */
const genericNameFinding = "generic name";
/**
 * Configuration command line naming one repository script.
 *
 * @remarks
 * Both package scripts and Git hooks invoke validators with this shape.
 *
 * @param scriptPath - Script path relative to the `scripts` directory.
 *
 * @returns Command text as it appears in `package.json` or a Git hook.
 *
 */
function commandFor(scriptPath) {
  return `node scripts/${scriptPath}`;
}

describe("validateScriptPath", () => {
  it("accepts categorized kebab-case scripts, tests, and instruction files", () => {
    expect(validateScriptPath(scriptPaths.skillValidator)).toEqual([]);
    expect(validateScriptPath(scriptPaths.cacheModule)).toEqual([]);
    expect(validateScriptPath(scriptPaths.skillValidatorTest)).toEqual([]);
    expect(validateScriptPath("AGENTS.md")).toEqual([]);
  });

  it("rejects executable scripts in the scripts root", () => {
    expect(validateScriptPath("validate-root.mjs").join("\n")).toContain(
      "must not live in the scripts root",
    );
  });

  it("rejects unapproved categories, non-kebab-case directories, and deep nesting", () => {
    expect(validateScriptPath("misc/validate-thing.mjs").join("\n")).toContain(
      "not an approved category",
    );
    expect(
      validateScriptPath("Design/validate-thing.mjs").join("\n"),
    ).toContain("Script directory must use kebab-case");
    expect(
      validateScriptPath("design/nested/validate-thing.mjs").join("\n"),
    ).toContain("Keep script nesting shallow");
  });

  it("rejects non-kebab names, generic names, and unsupported extensions", () => {
    expect(
      validateScriptPath("governance/validate_thing.mjs").join("\n"),
    ).toContain("Script file name must use kebab-case");
    expect(validateScriptPath("governance/utils.mjs").join("\n")).toContain(
      genericNameFinding,
    );
    expect(
      validateScriptPath("governance/check-skills.mjs").join("\n"),
    ).toContain(genericNameFinding);
    expect(validateScriptPath("governance/main.mjs").join("\n")).toContain(
      genericNameFinding,
    );
    expect(
      validateScriptPath("governance/validate-thing.js").join("\n"),
    ).toContain("must end in .mjs or .ts");
  });
});

describe("validateScriptOrganization", () => {
  /**
   * Inventory, sources, and configuration that satisfy the standard.
   *
   * @remarks
   * Each test spreads these values and mutates one aspect to isolate a rule.
   *
   */
  const validFixture = {
    configurationText: [
      commandFor(scriptPaths.cssValidator),
      commandFor(scriptPaths.skillValidator),
    ].join("\n"),
    paths: [
      "AGENTS.md",
      scriptPaths.cssValidator,
      scriptPaths.skillValidator,
      scriptPaths.skillValidatorTest,
      scriptPaths.cacheModule,
    ],
    scriptTexts: new Map([
      [scriptPaths.cssValidator, "export const colors = true;"],
      [scriptPaths.skillValidator, `import "../${scriptPaths.cacheModule}";`],
      [
        scriptPaths.skillValidatorTest,
        `import "#scripts/${scriptPaths.skillValidator}";`,
      ],
      [scriptPaths.cacheModule, "export const cache = true;"],
    ]),
  };

  it("accepts a complete, referenced inventory", () => {
    expect(validateScriptOrganization(validFixture)).toEqual([]);
  });

  it("reports configuration references to missing scripts", () => {
    const findings = validateScriptOrganization({
      ...validFixture,
      configurationText: `${validFixture.configurationText}\n${commandFor("governance/validate-missing.mjs")}`,
    }).join("\n");

    expect(findings).toContain(
      "Configuration references a missing script: scripts/governance/validate-missing.mjs.",
    );
  });

  it("ignores glob patterns and the instruction file when resolving references", () => {
    const findings = validateScriptOrganization({
      ...validFixture,
      configurationText: `${validFixture.configurationText}\nscripts/**/*.mjs\nscripts/AGENTS.md`,
    });

    expect(findings).toEqual([]);
  });

  it("reports orphaned scripts but ignores tests and instruction files", () => {
    const findings = validateScriptOrganization({
      ...validFixture,
      configurationText: commandFor(scriptPaths.cssValidator),
      paths: [...validFixture.paths, scriptPaths.orphanValidator],
      scriptTexts: new Map([
        ...validFixture.scriptTexts,
        [scriptPaths.orphanValidator, "export const orphan = true;"],
      ]),
    }).join("\n");

    expect(findings).toContain(
      `Script is not referenced by configuration or code: scripts/${scriptPaths.orphanValidator}.`,
    );
    expect(findings).not.toContain(scriptPaths.skillValidatorTest);
  });
});
