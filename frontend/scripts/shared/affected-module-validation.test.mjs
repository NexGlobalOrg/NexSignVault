import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import process from "node:process";

import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

import {
  createWorkspaceValidationPlan,
  expandAffectedPackages,
  getChangedFiles,
  getComprehensiveReason,
  getPackageForPath,
  getRepositoryRoot,
  getRequestedBase,
  getRequestedMode,
  readWorkspaceGraph,
  resolveBaseline,
} from "#scripts/shared/affected-module-validation.mjs";
import { ensureDirectoryExists } from "#scripts/shared/validation-cache.mjs";

/**
 * Temporary git repositories created by affected-validation tests.
 *
 * @remarks
 * The cleanup hook removes every fixture directory after each test.
 *
 */
const fixtureDirectories = [];
/**
 * Manifest fixture helper base directory name.
 *
 * @remarks
 * Kept as a constant for readable fixture paths.
 *
 */
const fixtureFrontendDirectory = "frontend";
/**
 * Workspace package fixture names.
 *
 * @remarks
 * These names model shared package consumer edges for graph tests.
 *
 */
const fixturePackages = {
  contracts: "@nexsignvault/contracts",
  tooling: "@nexsignal/tooling-fixture",
  validation: "@nexsignal/validation-fixture",
  web: "@nexsignvault/web",
};
/**
 * Repository-relative fixture paths shared by change-collection assertions.
 *
 * @remarks
 * A single object avoids repeated literal paths across tests.
 *
 */
const fixturePaths = {
  base: "frontend/src/base.ts",
  committed: "frontend/src/committed.ts",
  document: "frontend/src/modules/documents/DocumentTable.tsx",
  documentTest: "frontend/src/example.test.ts",
  staged: "frontend/src/staged.ts",
  style: "frontend/src/styles.css",
  tooling: "frontend/packages/tooling/src/index.ts",
  untracked: "frontend/src/untracked.ts",
};
/**
 * Root canonical contract source path used by path and graph fixtures.
 *
 * @remarks
 * It models canonical OpenAPI input owned by the contracts package.
 *
 */
const contractsFixturePath = "contracts/openapi.yaml";
/**
 * Root package manifest filename used by workspace fixture writes.
 *
 * @remarks
 * Shared by graph and missing-owner test scenarios.
 *
 */
const rootManifestPath = "package.json";
/**
 * Workspace protocol version used by package graph fixtures.
 *
 * @remarks
 * Only this version prefix creates internal package graph edges.
 *
 */
const workspaceProtocolVersion = "workspace:*";

/**
 * Writes a fixture file and creates its parent directories.
 *
 * @remarks
 * Fixture writes use the TypeScript host and recursive directory helper.
 *
 * @param root - Temporary repository root.
 *
 * @param relativePath - Repository-relative fixture path.
 *
 * @param content - File content.
 *
 * @returns Nothing; writes the fixture file.
 *
 */
function writeFixture(root, relativePath, content) {
  const path = join(root, relativePath);
  ensureDirectoryExists(join(path, ".."));
  ts.sys.writeFile(path, content);
}

/**
 * Runs one Git command in a fixture repository.
 *
 * @remarks
 * Git commands inherit no interactive input and fail fast.
 *
 * @param root - Temporary repository root.
 *
 * @param arguments_ - Git arguments excluding executable.
 *
 * @returns Nothing; throws on command failure.
 *
 */
function runGit(root, arguments_) {
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) {
    if (key.startsWith("GIT_")) delete environment[key];
  }
  execFileSync("git", arguments_, {
    cwd: root,
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * Creates a temporary git repository with a main baseline.
 *
 * @remarks
 * Each test gets an isolated repository with a main baseline commit.
 *
 * @returns Absolute temporary repository root.
 *
 */
function createRepository() {
  const root = mkdtempSync(join(tmpdir(), "nsv-affected-validation-"));
  fixtureDirectories.push(root);
  runGit(root, ["init", "-b", "main"]);
  runGit(root, ["config", "user.name", "Affected Test"]);
  runGit(root, ["config", "user.email", "affected@example.test"]);
  writeFixture(root, fixturePaths.base, "export const base = 1;\n");
  runGit(root, ["add", "."]);
  runGit(root, ["commit", "-m", "chore: baseline"]);
  return root;
}

afterEach(() => {
  for (const directory of fixtureDirectories.splice(0)) {
    rmSync(directory, { force: true, recursive: true });
  }
});

describe("affected module validation", () => {
  it("collects committed, staged, unstaged, and untracked frontend changes", () => {
    const root = createRepository();
    runGit(root, ["checkout", "-b", "feature/affected"]);
    writeFixture(root, fixturePaths.committed, "export const a = 1;\n");
    runGit(root, ["add", fixturePaths.committed]);
    runGit(root, ["commit", "-m", "feat: committed"]);
    writeFixture(root, fixturePaths.staged, "export const b = 1;\n");
    runGit(root, ["add", fixturePaths.staged]);
    writeFixture(root, fixturePaths.base, "export const base = 2;\n");
    writeFixture(root, fixturePaths.untracked, "export const c = 1;\n");
    expect(resolveBaseline(root)).toBe("main");
    expect(getChangedFiles(root, "main")).toEqual([
      fixturePaths.base,
      fixturePaths.committed,
      fixturePaths.staged,
      fixturePaths.untracked,
    ]);
  });

  it("requires comprehensive validation for tooling, manifest, and custom-rule changes", () => {
    expect(getComprehensiveReason(["frontend/eslint.config.mjs"])).toContain(
      "configuration",
    );
    expect(
      getComprehensiveReason([
        "frontend/packages/eslint-plugin-nexsignvault/src/index.ts",
      ]),
    ).toContain("custom ESLint");
    expect(getComprehensiveReason(["frontend/package.json"])).toContain(
      "configuration",
    );
    expect(getComprehensiveReason([fixturePaths.document])).toBeNull();
  });

  it("expands workspace dependents and plans affected packages and tests", () => {
    const root = mkdtempSync(join(tmpdir(), "nsv-workspace-graph-"));
    fixtureDirectories.push(root);
    writeFixture(
      root,
      rootManifestPath,
      JSON.stringify({
        name: fixturePackages.web,
        dependencies: {
          external: "1.0.0",
          [fixturePackages.validation]: workspaceProtocolVersion,
        },
      }),
    );
    writeFixture(
      root,
      "packages/validation/package.json",
      JSON.stringify({
        name: fixturePackages.validation,
        dependencies: {
          [fixturePackages.contracts]: workspaceProtocolVersion,
        },
      }),
    );
    writeFixture(
      root,
      "packages/contracts/package.json",
      JSON.stringify({
        name: fixturePackages.contracts,
        dependencies: { missing: workspaceProtocolVersion },
      }),
    );
    writeFixture(
      root,
      "packages/tooling/package.json",
      JSON.stringify({ name: fixturePackages.tooling }),
    );
    const frontendRoot = join(root, fixtureFrontendDirectory);
    ensureDirectoryExists(join(frontendRoot, "src"));
    const graph = readWorkspaceGraph(root);
    expect(getPackageForPath(contractsFixturePath, graph)).toBe(
      fixturePackages.contracts,
    );
    expect(getPackageForPath(fixturePaths.tooling, graph)).toBe(
      fixturePackages.tooling,
    );
    expect(getPackageForPath("README.md", graph)).toBeNull();
    expect(expandAffectedPackages([fixturePackages.contracts], graph)).toEqual([
      fixturePackages.validation,
      fixturePackages.contracts,
      fixturePackages.web,
    ]);
    expect(expandAffectedPackages(["missing"], graph)).toEqual(["missing"]);
    const plan = createWorkspaceValidationPlan(
      [fixturePaths.document],
      graph,
      frontendRoot,
    );
    expect(plan.affectedPackages).toEqual([fixturePackages.web]);
    expect(plan.webTestMode).toBe("related");
    expect(plan.relatedSeeds).toEqual([
      "src/modules/documents/DocumentTable.tsx",
    ]);
    expect(plan.eslintTargets).toEqual(["src"]);
    const contractPlan = createWorkspaceValidationPlan(
      [contractsFixturePath],
      graph,
      frontendRoot,
    );
    expect(contractPlan.webTestMode).toBe("full");
    expect(contractPlan.eslintTargets).toEqual([
      "packages/contracts",
      "packages/validation",
      "src",
    ]);
    const toolingPlan = createWorkspaceValidationPlan(
      [fixturePaths.tooling],
      graph,
      frontendRoot,
    );
    expect(toolingPlan.affectedPackages).toEqual([fixturePackages.tooling]);
    expect(toolingPlan.webTestMode).toBe("none");
    const testPlan = createWorkspaceValidationPlan(
      [fixturePaths.documentTest, fixturePaths.style],
      graph,
      frontendRoot,
    );
    expect(testPlan.changedTests).toEqual(["src/example.test.ts"]);
    expect(testPlan.relatedSeeds).toEqual([]);
  });

  it("returns null comprehensive reasons for supported source paths", () => {
    expect(getComprehensiveReason([contractsFixturePath])).toBeNull();
    expect(getComprehensiveReason([fixturePaths.tooling])).toBeNull();
  });

  it("ignores inherited Git hook environment when resolving fixture baselines", () => {
    const root = createRepository();
    const previousGitDir = process.env.GIT_DIR;
    process.env.GIT_DIR = join(process.cwd(), "..", ".git");
    try {
      expect(resolveBaseline(root)).toBe("main");
    } finally {
      if (previousGitDir === undefined) {
        delete process.env.GIT_DIR;
      } else {
        process.env.GIT_DIR = previousGitDir;
      }
    }
  });

  it("reports unsupported paths and missing workspace manifests", () => {
    const root = mkdtempSync(join(tmpdir(), "nsv-missing-graph-"));
    fixtureDirectories.push(root);
    expect(getComprehensiveReason(["unknown/path.txt"])).toContain(
      "unsupported",
    );
    expect(() => readWorkspaceGraph(root)).toThrow(
      "Cannot read package manifest",
    );
  });

  it("resolves repository root and explicit or empty baselines", () => {
    const root = createRepository();
    writeFixture(
      root,
      rootManifestPath,
      JSON.stringify({ name: fixturePackages.web }),
    );
    expect(basename(getRepositoryRoot(root))).toBe(basename(root));
    expect(resolveBaseline(root, "main")).toBe("main");
    expect(resolveBaseline(root, "")).toBe("main");
    expect(() =>
      createWorkspaceValidationPlan(
        ["README.md"],
        readWorkspaceGraph(root),
        join(root, fixtureFrontendDirectory),
      ),
    ).toThrow("Unmapped changed path");
  });
});

describe("affected validation CLI arguments", () => {
  it("parses requested modes and baseline arguments", () => {
    expect(getRequestedMode([])).toBe("quality");
    expect(getRequestedMode(["--base", "main"])).toBe("quality");
    expect(getRequestedMode(["lint"])).toBe("lint");
    expect(getRequestedMode(["test", "--base", "main"])).toBe("test");
    expect(getRequestedMode(["quality"])).toBe("quality");
    expect(getRequestedMode(["unsupported"])).toBeNull();
    expect(getRequestedBase(["lint"])).toEqual({
      isMissing: false,
      requestedBase: undefined,
    });
    expect(getRequestedBase(["--base"])).toEqual({
      isMissing: true,
      requestedBase: undefined,
    });
    expect(getRequestedBase(["lint", "--base", "main"])).toEqual({
      isMissing: false,
      requestedBase: "main",
    });
  });
});
