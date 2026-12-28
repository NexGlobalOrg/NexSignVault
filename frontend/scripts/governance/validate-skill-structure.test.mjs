import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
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
  activationMatrixPath: ".github/skills/SKILL_ACTIVATION.md",
  demo: "frontend-demo-skill",
  mismatch: "frontend-other-skill",
  stale: "old",
  descriptionLine: "description: Demonstrate a valid skill.",
  activationHeading: "## When to activate",
  catalogPath: ".github/skills/README.md",
};
/**
 * Frontmatter and workflow fixture for an otherwise valid skill document.
 *
 * @remarks
 * Tests mutate its path or line count to exercise each validation boundary.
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
  "Use for the demo workflow.",
  "",
  "## Implementation workflow",
  "",
  "Follow the implementation steps.",
  "",
  "## Validation and remediation",
  "",
  "Run and fix checks.",
  "",
  "## Boundaries",
  "",
  "Use another skill for other work.",
].join("\n");
/**
 * Repository path used to verify metadata-to-directory consistency.
 *
 * @remarks
 * Its different directory name deliberately disagrees with `validSkill`.
 *
 */
const mismatchedSkillPath = `.github/skills/${fixtureNames.mismatch}/SKILL.md`;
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
      `.github/skills/${fixtureNames.demo}/SKILL.md`,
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
      `.github/skills/${fixtureNames.demo}/SKILL.md`,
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
      ".github/skills/legacy-skill/SKILL.md",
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
        ".github/skills/repository-demo/SKILL.md",
        repositorySkill,
      ).findings,
    ).toEqual([]);
  });

  it("counts a final newline correctly at the 200-line boundary", () => {
    const path = `.github/skills/${fixtureNames.demo}/SKILL.md`;
    const lineCount = validSkill.split("\n").length;
    const exactly200 = `${validSkill}\n${"extra\n".repeat(200 - lineCount)}`;

    expect(inspectSkillDocument(path, exactly200).findings).toEqual([]);
    expect(
      inspectSkillDocument(path, `${exactly200}extra\n`).findings,
    ).toContain(`${path} exceeds the 200-physical-line limit.`);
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
    const root = ".skill-check-fixture";
    const scriptPath =
      ".skill-check-fixture/frontend/scripts/governance/validate-skill-structure.mjs";
    const catalogPath = ".skill-check-fixture/.github/skills/README.md";
    const matrixPath =
      ".skill-check-fixture/.github/skills/SKILL_ACTIVATION.md";
    const skillPath =
      ".skill-check-fixture/.github/skills/frontend-demo-skill/SKILL.md";
    const discoveryConfigPath = ".skill-check-fixture/opencode.jsonc";

    afterEach(() => {
      if (created) rmSync(root, { recursive: true, force: true });
      created = false;
    });

    /**
     * Creates an isolated Git repository with one untracked skill.
     *
     * @remarks
     * The checker resolves its repository root relative to its copied path.
     *
     * @returns Absolute path to the copied checker.
     *
     */
    function createFixture() {
      mkdirSync(root);
      created = true;
      const git = spawnSync("git", ["init", "--quiet"], {
        cwd: root,
        env: isolatedGitEnvironment(),
      });
      expect(git.status).toBe(0);
      mkdirSync(".skill-check-fixture/frontend/scripts/governance", {
        recursive: true,
      });
      mkdirSync(".skill-check-fixture/.github/skills/frontend-demo-skill", {
        recursive: true,
      });
      copyFileSync(
        "scripts/governance/validate-skill-structure.mjs",
        scriptPath,
      );
      const index = `[Demo](./${fixtureNames.demo}/SKILL.md)\n`;
      writeFileSync(catalogPath, index);
      writeFileSync(matrixPath, index);
      writeFileSync(skillPath, validSkill);
      writeFileSync(discoveryConfigPath, '{"skills":["./.github/skills"]}\n');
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

    it("fails when no skills are discovered even if both indexes are empty", () => {
      const script = createFixture();
      rmSync(skillPath);
      writeFileSync(catalogPath, "");
      writeFileSync(matrixPath, "");
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "No skills were discovered under .github/skills/.",
      );
    });

    it("rejects reserved backend- skill names before a backend application exists", () => {
      const script = createFixture();
      mkdirSync(".skill-check-fixture/.github/skills/backend-example");
      writeFileSync(
        ".skill-check-fixture/.github/skills/backend-example/SKILL.md",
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
      mkdirSync(".skill-check-fixture/.github/skills/frontend-other-skill");
      writeFileSync(
        ".skill-check-fixture/.github/skills/frontend-other-skill/SKILL.md",
        validSkill,
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Skill metadata names must be unique.");
      expect(result.stderr).toContain(
        "metadata name must match its directory (frontend-other-skill)",
      );
    });

    it("rejects conflicting skill definitions outside canonical .github/skills", () => {
      const script = createFixture();
      mkdirSync(".skill-check-fixture/.opencode/skills/frontend-demo-skill", {
        recursive: true,
      });
      writeFileSync(
        ".skill-check-fixture/.opencode/skills/frontend-demo-skill/SKILL.md",
        validSkill,
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Skill definition must be stored at .github/skills/<name>/SKILL.md: .opencode/skills/frontend-demo-skill/SKILL.md",
      );
    });

    it("rejects conflicting local OpenCode skill sources", () => {
      const script = createFixture();
      writeFileSync(
        discoveryConfigPath,
        '{"skills":["./.github/skills","./.github/skills","./skills"]}\n',
      );
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "duplicate skill source: ./.github/skills",
      );
      expect(result.stderr).toContain(
        "conflicting local skill source: ./skills",
      );
    });

    it("rejects shared orchestration and global MCP ownership in repository config", () => {
      const script = createFixture();
      writeFileSync(
        discoveryConfigPath,
        '{"skills":["./.github/skills"],"plugins":["@alvarolorentedev/opencode-flowgraph@2.0.1"],"mcp":{"servers":{"playwright":{}}}}\n',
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

    it("fails explicitly when a required index cannot be read", () => {
      const script = createFixture();
      rmSync(catalogPath);
      const result = run(script);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        "Could not read required repository file: .github/skills/README.md",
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
