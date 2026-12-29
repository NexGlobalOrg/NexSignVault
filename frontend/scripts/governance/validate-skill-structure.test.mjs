import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  inspectDiscoveryConfiguration,
  inspectSkillDocument,
  inspectSkillIndex,
  runCheck,
} from "#scripts/governance/validate-skill-structure.mjs";

/**
 * Builds an isolated environment for fixture Git commands.
 *
 * @remarks
 * Fixture repositories invoked from Husky hooks must not inherit the parent
 * repository's Git hook variables.
 *
 * @returns Environment object suitable for isolated fixture Git commands.
 *
 */
function isolatedGitEnvironment() {
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) {
    if (key.startsWith("GIT_")) delete environment[key];
  }
  return environment;
}

/**
 * Stable identifiers and paths used to construct skill-checker scenarios.
 *
 * @remarks
 * Keeping test fixture names centralized avoids accidental string drift.
 *
 */
const fixtureNames = {
  activationMatrixPath: ".agents/skills/SKILL_ACTIVATION.md",
  demo: "frontend-demo-skill",
  mismatch: "frontend-other-skill",
  stale: "old",
  descriptionLine: "description: Demonstrate a valid skill.",
  activationHeading: "## When to activate",
  catalogPath: ".agents/skills/README.md",
};
/**
 * Frontmatter and workflow fixture for an otherwise valid skill document.
 *
 * @remarks
 * Tests mutate its path or line count to exercise each validation boundary.
 *
 */
/**
 * Validation command shared by valid and mutated skill fixtures.
 *
 * @remarks
 * It must match a script declared in the fixture package manifest.
 *
 */
const validValidationCommand = "Run `pnpm test` and fix checks.";
/**
 * Demo activation text shared by valid and mutated skill fixtures.
 *
 * @remarks
 * Mutations replace it to exercise obsolete-path and FlowGraph detection.
 *
 */
const demoActivationText = "Use for the demo workflow.";
/**
 * Expected finding for obsolete skill paths in skill content.
 *
 * @remarks
 * Shared by direct and subprocess validation assertions.
 *
 */
const obsoleteSkillPathFinding = "references an obsolete skill path";
/**
 * Expected finding for retired FlowGraph guidance in skill content.
 *
 * @remarks
 * Shared by direct and subprocess validation assertions.
 *
 */
const obsoleteFlowGraphFinding =
  "must not reference obsolete FlowGraph guidance.";
/**
 * Required evidence heading shared by valid and mutated fixtures.
 *
 * @remarks
 * Mutations remove this heading to verify structural enforcement.
 *
 */
const evidenceHeading = "## Evidence";
/**
 * Final lifecycle phase used in matrix completeness tests.
 *
 * @remarks
 * Removing it proves missing-phase detection.
 *
 */
const finalLifecyclePhase = "Post-merge verification";
/**
 * Reference declaration lines shared by valid and mutated skill fixtures.
 *
 * @remarks
 * Mutations remove or invalidate these lines to verify reference governance.
 *
 */
const validationScriptsLine =
  "Validation scripts: `frontend/scripts/sample.mjs`.";
/**
 * Valid configuration reference declaration shared by skill fixtures.
 *
 * @remarks
 * Mutations remove it to prove missing-declaration detection.
 *
 */
const configurationFilesLine = "Configuration files: `frontend/package.json`.";
/**
 * Valid regression test reference declaration shared by skill fixtures.
 *
 * @remarks
 * Mutations remove it to prove missing-declaration detection.
 *
 */
const regressionTestsLine =
  "Regression tests: `frontend/tests/sample.test.mjs`.";
/**
 * Minimal module source written into fixture script and test files.
 *
 * @remarks
 * Shared by the sample validation script and regression test fixtures.
 *
 */
const sampleModuleSource = "export {};\n";
/**
 * Valid skill fixture containing every required section and command.
 *
 * @remarks
 * Tests mutate individual sections, commands, and paths.
 *
 */
const validSkill = [
  "---",
  `name: ${fixtureNames.demo}`,
  fixtureNames.descriptionLine,
  "---",
  "",
  "# Demo skill",
  "",
  fixtureNames.activationHeading,
  "",
  demoActivationText,
  "",
  "## Prerequisites",
  "",
  "Read the canonical documentation.",
  "",
  "## Implementation workflow",
  "",
  "Follow the implementation steps.",
  "",
  "## Prohibited patterns",
  "",
  "Do not suppress gates.",
  "",
  "## Related skills",
  "",
  "Use a related skill when boundaries change.",
  "",
  "## Validation and remediation",
  "",
  validValidationCommand,
  "",
  validationScriptsLine,
  "",
  configurationFilesLine,
  "",
  regressionTestsLine,
  "",
  "## Boundaries",
  "",
  "Use another skill for other work.",
  "",
  "## Definition of done",
  "",
  "Applicable checks pass and evidence is recorded.",
  "",
  evidenceHeading,
  "",
  "Record commands, results, and limitations.",
].join("\n");
/**
 * Lifecycle phases required in the activation matrix fixture.
 *
 * @remarks
 * The matrix fixture derives its rows from this list.
 *
 */
const lifecyclePhases = [
  "Initial analysis",
  "Architecture discovery",
  "Implementation planning",
  "Independent plan review",
  "Branch preparation",
  "Implementation",
  "Unit testing",
  "Independent implementation review",
  "Documentation",
  "Security review",
  "Canonical quality validation",
  "Commit preparation",
  "Pull request creation",
  "Independent PR review",
  "CI validation",
  finalLifecyclePhase,
];
/**
 * Valid activation matrix fixture including every lifecycle phase.
 *
 * @remarks
 * The catalog link and lifecycle rows keep the fixture self-consistent.
 *
 */
const validActivationMatrix = `[Demo](./${fixtureNames.demo}/SKILL.md)\n\n## Lifecycle activation\n${lifecyclePhases.map((phase) => `- ${phase}`).join("\n")}\n`;
/**
 * Valid traceability document fixture containing required matrix markers.
 *
 * @remarks
 * Tests replace it with incomplete content to verify marker enforcement.
 *
 */
const validTraceabilityDocument = [
  "| Requirement | Owning skill | Enforcement | Positive and negative tests |",
  "## Automated vs semantic validation",
].join("\n");
/**
 * Repository-relative path to the traceability fixture file.
 *
 * @remarks
 * The path mirrors the canonical frontend documentation location.
 *
 */
const traceabilityFixturePath =
  "node_modules/.skill-check-fixture/frontend/docs/engineering/skill-validation-traceability.md";
/**
 * Repository path used to verify metadata-to-directory consistency.
 *
 * @remarks
 * Its different directory name deliberately disagrees with `validSkill`.
 *
 */
const mismatchedSkillPath = `.agents/skills/${fixtureNames.mismatch}/SKILL.md`;
/**
 * Expected finding for a skill that exceeds the physical line limit.
 *
 * @remarks
 * The line limit remains explicit in this regression assertion.
 *
 */
const lineLimitFinding = `${mismatchedSkillPath} exceeds the 200-physical-line limit.`;
/**
 * Expected finding for frontmatter whose name disagrees with its directory.
 *
 * @remarks
 * This assertion confirms that the directory is the authoritative location.
 *
 */
const nameMismatchFinding = `${mismatchedSkillPath} metadata name must match its directory (${fixtureNames.mismatch}).`;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("inspectSkillDocument", () => {
  it("accepts valid metadata, sections, and a compliant line count", () => {
    const inspection = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      validSkill,
    );

    expect(inspection.findings).toEqual([]);
    expect(inspection.metadata.name).toBe(fixtureNames.demo);
  });

  it("rejects a mismatched directory name and files over 200 lines", () => {
    const oversizedSkill = `${validSkill}\n${"\n".repeat(200)}`;
    const inspection = inspectSkillDocument(
      mismatchedSkillPath,
      oversizedSkill,
    );

    expect(inspection.findings).toContain(lineLimitFinding);
    expect(inspection.findings).toContain(nameMismatchFinding);
  });

  it.each([
    ["missing", "# No frontmatter", "is missing YAML frontmatter"],
    ["sequence", "---\n- item\n---", "frontmatter must be a YAML mapping"],
    ["malformed", "---\nname: [broken\n---", "has invalid YAML frontmatter"],
  ])("reports %s frontmatter", (_label, content, diagnostic) => {
    const { findings, metadata } = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      content,
    );

    expect(metadata).toBeUndefined();
    expect(findings.join("\n")).toContain(diagnostic);
    expect(findings.join("\n")).toContain(fixtureNames.activationHeading);
  });

  it.each(["Demo", "-demo", "demo-", "demo--skill", "demo_skill"])(
    "rejects invalid skill name %s and a blank description",
    (name) => {
      const content = validSkill
        .replace(`name: ${fixtureNames.demo}`, `name: ${name}`)
        .replace(fixtureNames.descriptionLine, 'description: " "');
      const findings = inspectSkillDocument("wrong/SKILL.md", content).findings;

      expect(findings.join("\n")).toContain("must declare a kebab-case name");
      expect(findings.join("\n")).toContain(
        "must declare a non-empty description",
      );
      expect(findings.join("\n")).toContain("must be stored at");
    },
  );

  it("requires approved ownership prefixes for skill names", () => {
    const unprefixed = validSkill.replace(
      `name: ${fixtureNames.demo}`,
      "name: legacy-skill",
    );
    const unprefixedFindings = inspectSkillDocument(
      ".agents/skills/legacy-skill/SKILL.md",
      unprefixed,
    ).findings.join("\n");
    expect(unprefixedFindings).toContain(
      "must use a frontend-, repository-, or backend- kebab-case prefix",
    );

    const repositorySkill = validSkill.replace(
      `name: ${fixtureNames.demo}`,
      "name: repository-demo",
    );
    expect(
      inspectSkillDocument(
        ".agents/skills/repository-demo/SKILL.md",
        repositorySkill,
      ).findings,
    ).toEqual([]);
  });

  it("rejects obsolete paths and FlowGraph guidance in skill documents", () => {
    const content = validSkill.replace(
      demoActivationText,
      "Use .github/skills and FlowGraph.",
    );
    const findings = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      content,
    ).findings.join("\n");

    expect(findings).toContain(obsoleteSkillPathFinding);
    expect(findings).toContain(obsoleteFlowGraphFinding);
  });

  it("requires the complete standardized section contract", () => {
    const content = validSkill.replace(evidenceHeading, "## Other");
    const findings = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      content,
    ).findings;

    expect(findings).toContain(
      `.agents/skills/${fixtureNames.demo}/SKILL.md is missing the required section "${evidenceHeading}".`,
    );
  });

  it("requires validation, configuration and regression test declarations", () => {
    const content = validSkill.replace(configurationFilesLine, "");
    const findings = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      content,
    ).findings;

    expect(findings).toContain(
      `.agents/skills/${fixtureNames.demo}/SKILL.md is missing Configuration files declarations.`,
    );
  });

  it("rejects metadata without a description value", () => {
    const content = validSkill.replace(`${fixtureNames.descriptionLine}\n`, "");
    const findings = inspectSkillDocument(
      `.agents/skills/${fixtureNames.demo}/SKILL.md`,
      content,
    ).findings;

    expect(findings).toContain(
      `.agents/skills/${fixtureNames.demo}/SKILL.md must declare a non-empty description.`,
    );
  });

  it("counts a final newline correctly at the 200-line boundary", () => {
    const path = `.agents/skills/${fixtureNames.demo}/SKILL.md`;
    const lineCount = validSkill.split("\n").length;
    const exactly200 = `${validSkill}\n${"extra\n".repeat(200 - lineCount)}`;

    expect(inspectSkillDocument(path, exactly200).findings).toEqual([]);
    expect(
      inspectSkillDocument(path, `${exactly200}extra\n`).findings,
    ).toContain(`${path} exceeds the 200-physical-line limit.`);
  });
});

describe("inspectDiscoveryConfiguration", () => {
  it("rejects non-string, duplicate, conflicting, and remote skill entries", () => {
    const canonicalSource = "./.agents/skills";
    const findings = inspectDiscoveryConfiguration(
      JSON.stringify({
        skills: [
          123,
          canonicalSource,
          canonicalSource,
          "./skills",
          "https://example.invalid/skills",
        ],
      }),
    ).join("\n");

    expect(findings).toContain(
      "Root opencode.jsonc skills entries must be strings.",
    );
    expect(findings).toContain(
      `Root opencode.jsonc has duplicate skill source: ${canonicalSource}`,
    );
    expect(findings).toContain(
      "Root opencode.jsonc has conflicting local skill source: ./skills",
    );
    expect(findings).not.toContain(
      "conflicting local skill source: https://example.invalid/skills",
    );
  });

  it("reports missing skills arrays and malformed JSON", () => {
    expect(inspectDiscoveryConfiguration("{}").join("\n")).toContain(
      "Root opencode.jsonc must declare a skills array.",
    );
    expect(inspectDiscoveryConfiguration("{").join("\n")).toContain(
      "Root opencode.jsonc has invalid JSON:",
    );
  });
});

describe("inspectSkillIndex", () => {
  it("accepts a complete catalog or activation matrix", () => {
    expect(
      inspectSkillIndex(
        fixtureNames.catalogPath,
        `[${fixtureNames.demo}](./${fixtureNames.demo}/SKILL.md)`,
        [fixtureNames.demo],
      ),
    ).toEqual([]);
  });

  describe("skill checker process", () => {
    let created = false;
    const root = "node_modules/.skill-check-fixture";
    const scriptPath =
      "node_modules/.skill-check-fixture/frontend/scripts/governance/validate-skill-structure.mjs";
    const catalogPath =
      "node_modules/.skill-check-fixture/.agents/skills/README.md";
    const matrixPath =
      "node_modules/.skill-check-fixture/.agents/skills/SKILL_ACTIVATION.md";
    const skillPath =
      "node_modules/.skill-check-fixture/.agents/skills/frontend-demo-skill/SKILL.md";
    const discoveryConfigPath =
      "node_modules/.skill-check-fixture/opencode.jsonc";
    const packageManifestPath =
      "node_modules/.skill-check-fixture/frontend/package.json";

    afterEach(() => {
      if (created) rmSync(root, { recursive: true, force: true });
      created = false;
    });

    /**
     * Creates an isolated Git repository with one untracked skill.
     *
     * @remarks
     * The checker resolves its repository root relative to its copied path.
     * The fixture lives under node_modules so documentation scans ignore it.
     *
     * @returns Absolute path to the copied checker.
     *
     */
    function createFixture() {
      rmSync(root, { recursive: true, force: true });
      created = true;
      mkdirSync(
        "node_modules/.skill-check-fixture/frontend/scripts/governance",
        {
          recursive: true,
        },
      );
      mkdirSync(
        "node_modules/.skill-check-fixture/.agents/skills/frontend-demo-skill",
        { recursive: true },
      );
      const git = spawnSync("git", ["init", "--quiet"], {
        cwd: root,
        env: isolatedGitEnvironment(),
      });
      expect(git.status).toBe(0);
      copyFileSync(
        "scripts/governance/validate-skill-structure.mjs",
        scriptPath,
      );
      const index = `[Demo](./${fixtureNames.demo}/SKILL.md)\n`;
      writeFileSync(catalogPath, index);
      writeFileSync(matrixPath, validActivationMatrix);
      writeFileSync(skillPath, validSkill);
      writeFileSync(discoveryConfigPath, '{"skills":["./.agents/skills"]}\n');
      mkdirSync("node_modules/.skill-check-fixture/frontend", {
        recursive: true,
      });
      writeFileSync(packageManifestPath, '{"scripts":{"test":"vitest run"}}\n');
      writeFileSync(
        "node_modules/.skill-check-fixture/frontend/scripts/sample.mjs",
        sampleModuleSource,
      );
      mkdirSync("node_modules/.skill-check-fixture/frontend/tests", {
        recursive: true,
      });
      writeFileSync(
        "node_modules/.skill-check-fixture/frontend/tests/sample.test.mjs",
        sampleModuleSource,
      );
      mkdirSync("node_modules/.skill-check-fixture/frontend/docs/engineering", {
        recursive: true,
      });
      writeFileSync(traceabilityFixturePath, validTraceabilityDocument);
      return resolve(scriptPath);
    }

    /**
     * Runs the copied checker as a separate Node process.
     *
     * @remarks
     * The fixture Git root keeps repository discovery independent of the host.
     *
     * @param script - Absolute checker path.
     *
     * @returns Captured exit status and output.
     *
     */
    function run(script) {
      return spawnSync(process.execPath, [script], {
        cwd: root,
        encoding: "utf8",
      });
    }

    it("discovers untracked skills and validates both indexes", () => {
      const result = run(createFixture());

      expect(result.status).toBe(0);
      expect(result.stdout).toContain(
        "Validated 1 skills, catalog, activation matrix",
      );
      expect(result.stderr).toBe("");
    });

    it("fails for invalid skills and index drift without hiding either finding", () => {
      const script = createFixture();
      writeFileSync(
        skillPath,
        validSkill.replace(fixtureNames.activationHeading, "## Other"),
      );
      writeFileSync(matrixPath, "");
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Skill system violations were found:");
      expect(result.stderr).toContain(
        `missing the required section "${fixtureNames.activationHeading}"`,
      );
      expect(result.stderr).toContain('is missing skill "frontend-demo-skill"');
    });

    it("rejects unknown validation commands, obsolete paths, and FlowGraph guidance", () => {
      const script = createFixture();
      writeFileSync(
        skillPath,
        validSkill
          .replace(
            validValidationCommand,
            "Run `pnpm missing-gate`. See .github/skills and FlowGraph.",
          )
          .replace(evidenceHeading, "## Other"),
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        'references unknown validation command "pnpm missing-gate".',
      );
      expect(result.stderr).toContain(obsoleteSkillPathFinding);
      expect(result.stderr).toContain(obsoleteFlowGraphFinding);
      expect(result.stderr).toContain(
        `missing the required section "${evidenceHeading}"`,
      );
    });

    it("rejects incomplete lifecycle activation and traceability markers", () => {
      const script = createFixture();
      writeFileSync(
        matrixPath,
        validActivationMatrix.replace(finalLifecyclePhase, "Done"),
      );
      writeFileSync(traceabilityFixturePath, "Documentation only.\n");
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        `missing lifecycle phase "${finalLifecyclePhase}"`,
      );
      expect(result.stderr).toContain(
        'frontend/docs/engineering/skill-validation-traceability.md is missing "Owning skill"',
      );
      expect(result.stderr).toContain(
        'frontend/docs/engineering/skill-validation-traceability.md is missing "Automated vs semantic validation"',
      );
    });

    it("rejects missing or nonexistent skill reference declarations", () => {
      const script = createFixture();
      writeFileSync(
        skillPath,
        validSkill
          .replace(
            validationScriptsLine,
            "Validation scripts: `frontend/scripts/missing.mjs`.",
          )
          .replace(configurationFilesLine, ""),
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        ".agents/skills/frontend-demo-skill/SKILL.md references missing validation scripts path frontend/scripts/missing.mjs.",
      );
      expect(result.stderr).toContain(
        ".agents/skills/frontend-demo-skill/SKILL.md is missing Configuration files declarations.",
      );
    });

    it("fails when no skills are discovered even if both indexes are empty", () => {
      const script = createFixture();
      rmSync(skillPath);
      writeFileSync(catalogPath, "");
      writeFileSync(matrixPath, "");
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "No skills were discovered under .agents/skills/.",
      );
    });

    it("rejects reserved backend- skill names before a backend application exists", () => {
      const script = createFixture();
      mkdirSync(
        "node_modules/.skill-check-fixture/.agents/skills/backend-example",
      );
      writeFileSync(
        "node_modules/.skill-check-fixture/.agents/skills/backend-example/SKILL.md",
        validSkill.replace(
          `name: ${fixtureNames.demo}`,
          "name: backend-example",
        ),
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        'Skill name "backend-example" uses the reserved backend- prefix before a backend application exists.',
      );
    });

    it("reports duplicated metadata names across different skill directories", () => {
      const script = createFixture();
      mkdirSync(
        "node_modules/.skill-check-fixture/.agents/skills/frontend-other-skill",
      );
      writeFileSync(
        "node_modules/.skill-check-fixture/.agents/skills/frontend-other-skill/SKILL.md",
        validSkill,
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Skill metadata names must be unique.");
      expect(result.stderr).toContain(
        "metadata name must match its directory (frontend-other-skill)",
      );
    });

    it("rejects conflicting skill definitions outside canonical .agents/skills", () => {
      const script = createFixture();
      mkdirSync(
        "node_modules/.skill-check-fixture/.opencode/skills/frontend-demo-skill",
        { recursive: true },
      );
      writeFileSync(
        "node_modules/.skill-check-fixture/.opencode/skills/frontend-demo-skill/SKILL.md",
        validSkill,
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Skill definition must be stored at .agents/skills/<name>/SKILL.md: .opencode/skills/frontend-demo-skill/SKILL.md",
      );
    });

    it("rejects conflicting local OpenCode skill sources", () => {
      const script = createFixture();
      writeFileSync(
        discoveryConfigPath,
        '{"skills":["./.agents/skills","./.agents/skills","./skills"]}\n',
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "duplicate skill source: ./.agents/skills",
      );
      expect(result.stderr).toContain(
        "conflicting local skill source: ./skills",
      );
    });

    it("rejects shared orchestration and global MCP ownership in repository config", () => {
      const script = createFixture();
      writeFileSync(
        discoveryConfigPath,
        '{"skills":["./.agents/skills"],"plugins":["@alvarolorentedev/opencode-flowgraph@2.0.1"],"mcp":{"servers":{"playwright":{}}}}\n',
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "shared orchestration key belongs at global or workspace level: plugins",
      );
      expect(result.stderr).toContain(
        "must not duplicate shared global MCP server: playwright",
      );
    });

    it("reports missing package manifests and empty script collections", () => {
      let script = createFixture();
      rmSync(packageManifestPath);
      let result = run(script);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "frontend/package.json is required for skill command validation.",
      );

      script = createFixture();
      writeFileSync(packageManifestPath, "{}\n");
      result = run(script);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        'references unknown validation command "pnpm test".',
      );
    });

    it("reports a missing activation matrix", () => {
      const script = createFixture();
      rmSync(matrixPath);
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Could not read required repository file: .agents/skills/SKILL_ACTIVATION.md",
      );
    });

    it("reports a missing traceability document", () => {
      const script = createFixture();
      rmSync(traceabilityFixturePath);
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Could not read required repository file: frontend/docs/engineering/skill-validation-traceability.md",
      );
    });

    it("ignores built-in pnpm commands when validating script references", () => {
      const script = createFixture();
      writeFileSync(
        skillPath,
        validSkill.replace(
          validValidationCommand,
          "Run `pnpm install --frozen-lockfile`, `pnpm exec vitest run`, and `pnpm test`.",
        ),
      );
      const result = run(script);

      expect(result.status).toBe(0);
      expect(result.stderr).toBe("");
    });

    it("fails explicitly when a required index cannot be read", () => {
      const script = createFixture();
      rmSync(catalogPath);
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Could not read required repository file: .agents/skills/README.md",
      );
    });
  });

  it("reports missing, unknown, and duplicate skill links", () => {
    const findings = inspectSkillIndex(
      fixtureNames.activationMatrixPath,
      `[${fixtureNames.stale}](./${fixtureNames.stale}/SKILL.md) [${fixtureNames.stale}](./${fixtureNames.stale}/SKILL.md)`,
      [fixtureNames.demo],
    );

    expect(findings).toContain(
      `${fixtureNames.activationMatrixPath} contains duplicate skill links.`,
    );
    expect(findings).toContain(
      `${fixtureNames.activationMatrixPath} links to unknown skill "${fixtureNames.stale}".`,
    );
    expect(findings).toContain(
      `${fixtureNames.activationMatrixPath} is missing skill "${fixtureNames.demo}".`,
    );
  });

  it("validates the current repository through the direct-run entry point", () => {
    const successMessage = vi
      .spyOn(console, "log")
      .mockImplementation(() => undefined);
    const result = runCheck();

    expect(result).toBe(0);
    expect(successMessage).toHaveBeenCalledOnce();
    expect(successMessage).toHaveBeenCalledWith(
      expect.stringContaining("catalog, activation matrix"),
    );
  });
});
