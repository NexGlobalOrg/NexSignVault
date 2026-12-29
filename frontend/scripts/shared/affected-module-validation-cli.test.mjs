import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";

import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

import { ensureDirectoryExists } from "#scripts/shared/validation-cache.mjs";

/**
 * Absolute path of the affected-validation CLI script under test.
 *
 * @remarks
 * Subprocess tests invoke the same command package scripts execute.
 *
 */
const affectedValidationScriptPath = resolve(
  process.cwd(),
  "scripts/shared/affected-module-validation.mjs",
);
/**
 * Repository-relative fixture paths shared by CLI tests.
 *
 * @remarks
 * Shared constants keep fixture setup and assertions consistent.
 *
 */
const fixturePaths = {
  baseSource: "frontend/src/base.ts",
  changedSource: "frontend/src/changed.ts",
  changedTest: "frontend/src/changed.test.ts",
  styles: "frontend/src/styles.css",
  validationManifest: "frontend/packages/validation/package.json",
  validationSource: "frontend/packages/validation/src/changed.ts",
  webManifest: "frontend/package.json",
};
/**
 * Workspace fixture package names and protocol version.
 *
 * @remarks
 * These values model a shared package consumer graph.
 *
 */
const workspaceFixture = {
  protocol: "workspace:*",
  validation: "@nexsignvault/validation",
  web: "@nexsignvault/web",
};
/**
 * Temporary repositories created by CLI tests.
 *
 * @remarks
 * Cleanup removes every fixture directory after each test.
 *
 */
const fixtureDirectories = [];
/**
 * Shell fixtures used to test the command runner without executing real validation.
 *
 * @remarks
 * Fake pnpm paths are isolated below each temporary repository root.
 *
 */
const fakePnpm = {
  command: "quality",
  logFile: "pnpm.log",
};
/**
 * Baseline branch name used in fixture repositories.
 *
 * @remarks
 * It matches the default branch created by git init.
 *
 */
const mainBranch = "main";
/**
 * Shared fixture TypeScript source lines used across CLI tests.
 *
 * @remarks
 * Reusing these literals keeps fixture assertions readable and lint-clean.
 *
 */
const fixtureBaseSource = "export const base = 1;\n";
/**
 * Changed fixture TypeScript source line used across CLI tests.
 *
 * @remarks
 * It represents a new untracked or modified source file.
 *
 */
const fixtureChangedSource = "export const x = 1;\n";
/**
 * Changed fixture test file content used across CLI tests.
 *
 * @remarks
 * It represents a directly changed unit test file.
 *
 */
const fixtureChangedTest = "export {};\n";
/**
 * Vitest direct-run command fragment asserted by CLI tests.
 *
 * @remarks
 * It distinguishes changed-test execution from related execution.
 *
 */
const vitestRunCommand = "vitest run";
/**
 * Shared style fixture content used across CLI tests.
 *
 * @remarks
 * It exercises CSS-change detection and style lint selection.
 *
 */
const fixtureStyles = ".a { color: red; }\n";
/**
 * Incremental style lint script name asserted by CLI tests.
 *
 * @remarks
 * It confirms CSS changes route to style lint.
 *
 */
const stylelintIncrementalCommand = "lint:styles:incremental";
/**
 * Architecture check script name asserted by CLI tests.
 *
 * @remarks
 * It confirms targeted quality still runs the architecture check.
 *
 */
const architectureCommand = "lint:architecture";

/**
 * Writes a fixture file and creates parent directories.
 *
 * @remarks
 * The TypeScript host keeps dynamic fixture writes lint-safe.
 *
 * @param root - Temporary repository root.
 *
 * @param relativePath - Repository-relative path.
 *
 * @param content - Text content to write.
 *
 * @returns Nothing; writes the file.
 *
 */
function writeFixture(root, relativePath, content) {
  const path = join(root, relativePath);
  ensureDirectoryExists(join(path, ".."));
  ts.sys.writeFile(path, content);
}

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
 * Runs one Git command in a fixture repository.
 *
 * @remarks
 * Fixture Git operations fail fast on errors.
 *
 * @param root - Temporary repository root.
 *
 * @param arguments_ - Git arguments excluding executable.
 *
 * @returns Nothing; throws on failure.
 *
 */
function runGit(root, arguments_) {
  execFileSync("git", arguments_, {
    cwd: root,
    env: isolatedGitEnvironment(),
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * Creates an isolated temporary git repository on main.
 *
 * @remarks
 * Individual tests add expected baseline files before committing.
 *
 * @returns Absolute repository root.
 *
 */
function createTemporaryRepository() {
  const root = mkdtempSync(join(tmpdir(), "nsv-affected-cli-"));
  fixtureDirectories.push(root);
  runGit(root, ["init", "-b", mainBranch]);
  runGit(root, ["config", "user.name", "Affected CLI Test"]);
  runGit(root, ["config", "user.email", "affected@example.test"]);
  return root;
}

/**
 * Commits all currently written files as the fixture baseline.
 *
 * @remarks
 * Tests add expected untracked changes after this helper returns.
 *
 * @param root - Temporary repository root.
 *
 * @returns Nothing; creates one baseline commit.
 *
 */
function commitBaseline(root) {
  runGit(root, ["add", "."]);
  runGit(root, ["commit", "-m", "chore: baseline"]);
}

/**
 * Creates a fake pnpm executable that records invoked arguments.
 *
 * @remarks
 * Fake pnpm isolates command orchestration tests from real validation.
 *
 * @returns Bin directory and log path for command assertions.
 *
 */
function createFakePnpm() {
  const fixtureDirectory = mkdtempSync(join(tmpdir(), "nsv-fake-pnpm-"));
  fixtureDirectories.push(fixtureDirectory);
  const binDirectory = join(fixtureDirectory, "binary");
  ensureDirectoryExists(binDirectory);
  const executablePath = join(binDirectory, "pnpm");
  const script = [
    "#!/bin/sh",
    `printf '%s\\n' "$*" >> "$PNPM_LOG"`,
    "exit 0",
    "",
  ].join("\n");
  ts.sys.writeFile(executablePath, script);
  execFileSync("chmod", ["755", executablePath], { cwd: fixtureDirectory });
  return { binDirectory, logPath: join(fixtureDirectory, fakePnpm.logFile) };
}

/**
 * Invokes the affected-validation CLI in a fixture repository.
 *
 * @remarks
 * A fake pnpm bin directory is prepended to PATH when supplied.
 *
 * @param root - Temporary repository root.
 *
 * @param arguments_ - CLI arguments after the script path.
 *
 * @param binDirectory - Optional fake pnpm bin directory.
 *
 * @returns Spawn result containing exit status and captured output.
 *
 */
function runAffectedCli(root, arguments_, binDirectory) {
  const currentPath = process.env.PATH ?? "";
  const pathValue =
    binDirectory === undefined ? currentPath : `${binDirectory}:${currentPath}`;
  return spawnSync(
    process.execPath,
    [affectedValidationScriptPath, ...arguments_],
    {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: pathValue,
        PNPM_LOG:
          binDirectory === undefined
            ? ""
            : join(binDirectory, "..", fakePnpm.logFile),
      },
    },
  );
}

/**
 * Reads the fake pnpm invocation log.
 *
 * @remarks
 * Missing logs mean no command reached the fake runner.
 *
 * @param fake - Fake pnpm fixture from createFakePnpm.
 *
 * @returns Recorded command text.
 *
 */
function readPnpmLog(fake) {
  return ts.sys.readFile(fake.logPath) ?? "";
}

afterEach(() => {
  for (const directory of fixtureDirectories.splice(0)) {
    rmSync(directory, { force: true, recursive: true });
  }
});

describe("affected validation CLI", () => {
  it("reports missing baseline arguments and empty change sets", () => {
    const root = createTemporaryRepository();
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    const missing = runAffectedCli(root, ["--base"]);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain("Usage:");
    const empty = runAffectedCli(root, ["--base", mainBranch]);
    expect(empty.status).toBe(0);
    expect(empty.stdout).toContain("no changed files found");
  });

  it("falls back to quality for protected files and graph failures", () => {
    const root = createTemporaryRepository();
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    writeFixture(root, fixturePaths.webManifest, "{}\n");
    const fake = createFakePnpm();
    const protectedResult = runAffectedCli(root, [], fake.binDirectory);
    expect(protectedResult.status).toBe(0);
    expect(protectedResult.stdout).toContain("configuration or shared tooling");
    expect(readPnpmLog(fake)).toContain(fakePnpm.command);
    const graphRoot = createTemporaryRepository();
    writeFixture(graphRoot, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(graphRoot);
    writeFixture(graphRoot, fixturePaths.changedSource, fixtureChangedSource);
    const graphFake = createFakePnpm();
    const graphResult = runAffectedCli(
      graphRoot,
      ["--base", mainBranch],
      graphFake.binDirectory,
    );
    expect(graphResult.status).toBe(0);
    expect(graphResult.stderr).toContain("Cannot read package manifest");
    expect(readPnpmLog(graphFake)).toContain(fakePnpm.command);
  });

  it("falls back to quality when the Git baseline cannot be resolved", () => {
    const root = createTemporaryRepository();
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    const fake = createFakePnpm();
    const result = runAffectedCli(
      root,
      ["--base", "missing-ref"],
      fake.binDirectory,
    );
    expect(result.status).toBe(0);
    expect(result.stderr).not.toBe("");
    expect(readPnpmLog(fake)).toContain(fakePnpm.command);
  });

  it("runs related web checks for web-only changes", () => {
    const root = createTemporaryRepository();
    writeFixture(
      root,
      fixturePaths.webManifest,
      JSON.stringify({ name: workspaceFixture.web }),
    );
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    writeFixture(root, fixturePaths.changedSource, fixtureChangedSource);
    writeFixture(root, fixturePaths.changedTest, fixtureChangedTest);
    writeFixture(root, fixturePaths.styles, fixtureStyles);
    const fake = createFakePnpm();
    const result = runAffectedCli(
      root,
      ["--base", mainBranch],
      fake.binDirectory,
    );
    expect(result.status).toBe(0);
    const log = readPnpmLog(fake);
    expect(log).toContain("eslint");
    expect(log).toContain(stylelintIncrementalCommand);
    expect(log).toContain("typecheck");
    expect(log).toContain("vitest related");
    expect(log).toContain(vitestRunCommand);
    expect(log).toContain(architectureCommand);
  });

  it("runs full web and package tests for shared package changes", () => {
    const root = createTemporaryRepository();
    writeFixture(
      root,
      fixturePaths.webManifest,
      JSON.stringify({
        name: workspaceFixture.web,
        dependencies: {
          [workspaceFixture.validation]: workspaceFixture.protocol,
        },
      }),
    );
    writeFixture(
      root,
      fixturePaths.validationManifest,
      JSON.stringify({ name: workspaceFixture.validation }),
    );
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    writeFixture(root, fixturePaths.validationSource, fixtureChangedSource);
    const fake = createFakePnpm();
    const result = runAffectedCli(
      root,
      ["--base", mainBranch],
      fake.binDirectory,
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(workspaceFixture.validation);
    const log = readPnpmLog(fake);
    expect(log).toContain(`--filter ${workspaceFixture.validation} test`);
    expect(log).toContain("eslint");
    expect(log).toContain(vitestRunCommand);
  });

  it("rejects unsupported modes and delegates fallbacks by mode", () => {
    const root = createTemporaryRepository();
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    const unsupported = runAffectedCli(root, ["unsupported"]);
    expect(unsupported.status).toBe(1);
    expect(unsupported.stderr).toContain("Usage:");
    writeFixture(root, fixturePaths.webManifest, "{}\n");
    const fake = createFakePnpm();
    const fallback = runAffectedCli(root, ["lint"], fake.binDirectory);
    expect(fallback.status).toBe(0);
    expect(fallback.stdout).toContain("comprehensive fallback required (lint)");
    expect(readPnpmLog(fake).trim()).toBe("lint");
  });

  it("runs only lint checks in lint mode for web-only changes", () => {
    const root = createTemporaryRepository();
    writeFixture(
      root,
      fixturePaths.webManifest,
      JSON.stringify({ name: workspaceFixture.web }),
    );
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    writeFixture(root, fixturePaths.changedSource, fixtureChangedSource);
    writeFixture(root, fixturePaths.styles, fixtureStyles);
    const fake = createFakePnpm();
    const result = runAffectedCli(
      root,
      ["lint", "--base", mainBranch],
      fake.binDirectory,
    );
    expect(result.status).toBe(0);
    const log = readPnpmLog(fake);
    expect(log).toContain("exec eslint");
    expect(log).toContain(stylelintIncrementalCommand);
    expect(log).not.toContain("typecheck");
    expect(log).not.toContain("vitest");
    expect(log).not.toContain(architectureCommand);
  });

  it("runs only test checks in test mode for shared package changes", () => {
    const root = createTemporaryRepository();
    writeFixture(
      root,
      fixturePaths.webManifest,
      JSON.stringify({
        name: workspaceFixture.web,
        dependencies: {
          [workspaceFixture.validation]: workspaceFixture.protocol,
        },
      }),
    );
    writeFixture(
      root,
      fixturePaths.validationManifest,
      JSON.stringify({ name: workspaceFixture.validation }),
    );
    writeFixture(root, fixturePaths.baseSource, fixtureBaseSource);
    commitBaseline(root);
    writeFixture(root, fixturePaths.validationSource, fixtureChangedSource);
    const fake = createFakePnpm();
    const result = runAffectedCli(
      root,
      ["test", "--base", mainBranch],
      fake.binDirectory,
    );
    expect(result.status).toBe(0);
    const log = readPnpmLog(fake);
    expect(log).toContain(`--filter ${workspaceFixture.validation} test`);
    expect(log).toContain(vitestRunCommand);
    expect(log).not.toContain("eslint");
    expect(log).not.toContain("typecheck");
    expect(log).not.toContain(architectureCommand);
  });
});
