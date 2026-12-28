import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import ts from "typescript";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ensureDirectoryExists,
  hashValidationInputs,
  resolveValidationCachePath,
  runCli,
} from "#scripts/shared/validation-cache.mjs";

/**
 * Absolute path of the validation-cache CLI script under test.
 *
 * @remarks
 * Subprocess tests invoke the same script package scripts execute.
 *
 */
const validationCacheScriptName = "scripts/shared/validation-cache.mjs";
/**
 * Absolute path of the validation-cache CLI script under test.
 *
 * @remarks
 * Subprocess and in-process tests invoke the same script package scripts execute.
 *
 */
const validationCacheScriptPath = resolve(
  process.cwd(),
  validationCacheScriptName,
);
/**
 * Shared cache path fragment asserted by focused tests.
 *
 * @remarks
 * It identifies the ignored eslint cache namespace.
 *
 */
const eslintCacheFragment = ".cache/validation/eslint-";
/**
 * Shared message asserted for unknown cache definitions.
 *
 * @remarks
 * The resolver and CLI both report this stable diagnostic.
 *
 */
const unknownCacheMessage = "Unknown validation cache";
/**
 * Temporary fixture directories created by focused cache tests.
 *
 * @remarks
 * Every test removes its directory in the shared cleanup hook.
 *
 */
const temporaryDirectories = [];
/**
 * Repeated cache test filenames kept as shared constants.
 *
 * @remarks
 * This prevents duplicated literal values across scenario assertions.
 *
 */
const cacheTestFiles = {
  config: "eslint.config.mjs",
  rulePattern: "packages/rules/**/*",
  lockfile: "pnpm-lock.yaml",
  packageManifest: "package.json",
  rulePath: "packages/rules/rule.mjs",
};

/**
 * Writes one fixture file below a temporary root.
 *
 * @remarks
 * Parent directories are created to keep test setup focused on cache keys.
 *
 * @param root - Temporary root directory.
 *
 * @param relativePath - Repository-relative fixture path.
 *
 * @param content - File content to write.
 *
 * @returns Nothing; creates parent directories and writes the file.
 *
 */
function writeFixture(root, relativePath, content) {
  const path = join(root, relativePath);
  ensureDirectoryExists(dirname(path));
  ts.sys.writeFile(path, content);
}

/**
 * Creates an isolated temporary fixture root.
 *
 * @remarks
 * The cleanup hook removes every directory created by this helper.
 *
 * @returns Absolute path of the created directory.
 *
 */
function createFixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), "nsv-validation-cache-"));
  temporaryDirectories.push(root);
  return root;
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("validation cache keys", () => {
  it("changes when config, custom rule, or dependency files change", () => {
    const root = createFixtureRoot();
    writeFixture(root, cacheTestFiles.config, "export default [];\n");
    writeFixture(root, cacheTestFiles.rulePath, "export const rule = 1;\n");
    writeFixture(root, cacheTestFiles.lockfile, "lockfileVersion: 9\n");
    const patterns = [
      cacheTestFiles.config,
      cacheTestFiles.rulePattern,
      cacheTestFiles.lockfile,
      "missing.config.*",
    ];
    const initial = hashValidationInputs(patterns, root);
    expect(hashValidationInputs(patterns, root)).toBe(initial);
    writeFixture(root, cacheTestFiles.rulePath, "export const rule = 2;\n");
    const changedRule = hashValidationInputs(patterns, root);
    expect(changedRule).not.toBe(initial);
    writeFixture(root, cacheTestFiles.config, "export default [1];\n");
    const changedConfig = hashValidationInputs(patterns, root);
    expect(changedConfig).not.toBe(changedRule);
    writeFixture(root, cacheTestFiles.lockfile, "lockfileVersion: 10\n");
    expect(hashValidationInputs(patterns, root)).not.toBe(changedConfig);
  });

  it("creates distinct ignored cache paths for file and directory caches", () => {
    const root = createFixtureRoot();
    writeFixture(root, cacheTestFiles.packageManifest, "{}\n");
    const definitions = {
      eslint: {
        directory: false,
        extension: "eslintcache",
        patterns: [cacheTestFiles.packageManifest],
      },
      vitest: {
        directory: true,
        extension: "",
        patterns: [cacheTestFiles.packageManifest],
      },
    };
    const eslintPath = resolveValidationCachePath("eslint", {
      rootDirectory: root,
      definitions,
    });
    const vitestPath = resolveValidationCachePath("vitest", {
      rootDirectory: root,
      definitions,
    });
    expect(eslintPath).toContain(eslintCacheFragment);
    expect(eslintPath.endsWith(".eslintcache")).toBe(true);
    expect(vitestPath).toContain(".cache/validation/vitest-");
    expect(eslintPath).not.toBe(vitestPath);
  });

  it("rejects unknown cache definitions", () => {
    expect(() => resolveValidationCachePath("unknown")).toThrow(
      unknownCacheMessage,
    );
  });

  it("reports CLI usage, unknown cache names, and valid cache paths", () => {
    const root = createFixtureRoot();
    const missingName = spawnSync(
      process.execPath,
      [validationCacheScriptPath],
      {
        cwd: root,
        encoding: "utf8",
      },
    );
    expect(missingName.status).toBe(1);
    expect(missingName.stderr).toContain("Usage:");
    const unknownName = spawnSync(
      process.execPath,
      [validationCacheScriptPath, "unknown-cache"],
      { cwd: root, encoding: "utf8" },
    );
    expect(unknownName.status).toBe(1);
    expect(unknownName.stderr).toContain(unknownCacheMessage);
    const validName = spawnSync(
      process.execPath,
      [validationCacheScriptPath, "eslint"],
      { cwd: root, encoding: "utf8" },
    );
    expect(validName.status).toBe(0);
    expect(validName.stdout).toContain(eslintCacheFragment);
  });
});

describe("validation cache in-process CLI and unreadable inputs", () => {
  it("reports usage, unknown cache names, and valid cache paths without a subprocess", () => {
    const originalArgv = process.argv;
    const originalExitCode = process.exitCode;
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      process.argv = ["node", validationCacheScriptName];
      runCli();
      expect(errorSpy).toHaveBeenCalledWith(
        "Usage: node scripts/shared/validation-cache.mjs <cache-name>",
      );
      process.argv = ["node", validationCacheScriptName, "unknown"];
      runCli();
      expect(errorSpy).toHaveBeenCalledWith(unknownCacheMessage + ": unknown");
      process.argv = ["node", validationCacheScriptName, "eslint"];
      runCli();
      expect(logSpy).toHaveBeenCalled();
    } finally {
      process.argv = originalArgv;
      process.exitCode = originalExitCode;
      errorSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  it("skips files that disappear between globbing and reading", () => {
    const missingConfigName = "config.json";
    const root = mkdtempSync(join(tmpdir(), "nsv-validation-cache-missing-"));
    temporaryDirectories.push(root);
    writeFixture(root, missingConfigName, "{}");
    const readFileSpy = vi.spyOn(ts.sys, "readFile").mockReturnValue(undefined);
    try {
      expect(hashValidationInputs([missingConfigName], root)).toHaveLength(16);
    } finally {
      readFileSpy.mockRestore();
    }
  });
});
