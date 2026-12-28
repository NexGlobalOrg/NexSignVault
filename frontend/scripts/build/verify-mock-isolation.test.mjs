import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkMockIsolation,
  findMockIsolationViolations,
} from "#scripts/build/verify-mock-isolation.mjs";

/**
 * Temporary asset directories created during one test run.
 *
 * @remarks
 * Directories are removed after each test to keep the suite isolated.
 *
 */
const temporaryDirectories = [];

/**
 * Creates an isolated assets directory with the supplied files.
 *
 * @remarks
 * Temporary directories are removed after each test.
 *
 * @param files - Relative file paths and their contents.
 *
 * @returns The created assets directory.
 *
 */
function createAssetsDirectory(files) {
  const fileSystem = process.getBuiltinModule("node:fs");
  const directory = mkdtempSync(join(tmpdir(), "nsv-mock-isolation-"));
  temporaryDirectories.push(directory);
  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = join(directory, relativePath);
    fileSystem.mkdirSync(join(filePath, ".."), { recursive: true });
    fileSystem.writeFileSync(filePath, content);
  }
  return directory;
}

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    const directory = temporaryDirectories.pop();
    if (directory !== undefined) {
      rmSync(directory, { recursive: true, force: true });
    }
  }
  vi.restoreAllMocks();
  process.exitCode = undefined;
});

describe("findMockIsolationViolations", () => {
  it("reports mock implementation markers in nested built assets", () => {
    const directory = createAssetsDirectory({
      "index.js": 'const cookieStore = "__msw-cookie-store__";',
      "nested/chunk.js": "class DexieEnvelopeStateStore {}",
      "clean.js": "export const value = 1;",
    });

    expect(findMockIsolationViolations(directory)).toEqual(
      expect.arrayContaining([
        {
          filePath: join(directory, "index.js"),
          marker: "__msw-cookie-store__",
        },
        {
          filePath: join(directory, "nested/chunk.js"),
          marker: "DexieEnvelopeStateStore",
        },
      ]),
    );
    expect(findMockIsolationViolations(directory)).toHaveLength(2);
  });

  it("accepts production assets with application-only code", () => {
    const directory = createAssetsDirectory({
      "index.js": "export function createApplicationInitialization() {}",
    });

    expect(findMockIsolationViolations(directory)).toEqual([]);
  });
});

describe("checkMockIsolation", () => {
  it("sets a failing exit code for missing assets or detected markers", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const missing = join(tmpdir(), "does-not-exist-mock-isolation");
    checkMockIsolation(missing);
    expect(process.exitCode).toBe(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("does not exist"),
    );

    process.exitCode = undefined;
    const directory = createAssetsDirectory({
      "index.js": 'const worker = "Mock Service Worker";',
    });
    checkMockIsolation(directory);
    expect(process.exitCode).toBe(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("Mock Service Worker"),
    );
  });

  it("leaves the exit code successful for clean production assets", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const directory = createAssetsDirectory({
      "index.js": "export const ready = true;",
    });

    checkMockIsolation(directory);

    expect(process.exitCode).toBeUndefined();
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("exclude mock backend implementation markers"),
    );
  });
});
