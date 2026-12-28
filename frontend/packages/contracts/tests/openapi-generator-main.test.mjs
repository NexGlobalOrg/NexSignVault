import { resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Node module mocked to isolate OpenAPI generator file access.
 *
 * @remarks
 * The same module identifier is used for setup and cleanup.
 *
 */
const FS_PROMISES_MODULE = "node:fs/promises";
/**
 * Generated TypeScript contract path observed by entry-point tests.
 *
 * @remarks
 * Check mode reads this file; normal mode opens it for writing.
 *
 */
const GENERATED_TYPES_PATH = "src/generated/envelopes.generated.ts";
/**
 * Original process arguments restored after generator entry-point tests.
 *
 * @remarks
 * The generator reads check-mode arguments during module evaluation.
 *
 */
const originalArgv = process.argv;
/**
 * Minimal OpenAPI input used to verify command-line generation behavior.
 *
 * @remarks
 * An empty path map is sufficient to exercise file handling and stale checks.
 *
 */
const document = `openapi: 3.0.0
info:
  title: Fixture
  version: 1.0.0
paths: {}
`;

afterEach(() => {
  process.argv = originalArgv;
  vi.doUnmock(FS_PROMISES_MODULE);
  vi.resetModules();
});

/**
 * Imports the generator with controlled file operations and CLI arguments.
 *
 * @remarks
 * The injected handles verify cleanup on success, stale output, and failures.
 *
 * @param options - Controls mode and simulated filesystem behavior.
 *
 * @param options.check - Whether to compare rather than write generated output.
 *
 * @param options.existing - Current file contents returned by the mock handle.
 *
 * @param options.writeError - Optional failure raised by the mocked writer.
 *
 * @returns The mocked file handle, opener spy, and generator promise.
 *
 */
async function runGenerator({ check, existing = "", writeError } = {}) {
  const file = {
    readFile: vi.fn().mockResolvedValue(existing),
    writeFile: vi.fn().mockImplementation(async () => {
      if (writeError) throw writeError;
    }),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const open = vi.fn().mockResolvedValue(file);
  vi.doMock(FS_PROMISES_MODULE, () => ({
    readFile: vi.fn().mockResolvedValue(document),
    open,
  }));
  process.argv = [
    process.execPath,
    resolve("scripts/generate-openapi-types.mjs"),
    ...(check ? ["--check"] : []),
  ];
  const run = import("#scripts/generate-openapi-types.mjs");
  return { file, open, run };
}

describe("OpenAPI generator entry point", () => {
  it("writes generated output and closes the file", async () => {
    const { file, open, run } = await runGenerator();
    await run;
    expect(open).toHaveBeenCalledWith(GENERATED_TYPES_PATH, "w");
    expect(file.writeFile).toHaveBeenCalledWith(
      expect.stringContaining("export type paths"),
    );
    expect(file.close).toHaveBeenCalledOnce();
  });

  it("checks current output without writing", async () => {
    const first = await runGenerator();
    await first.run;
    const output = first.file.writeFile.mock.calls[0][0];
    vi.resetModules();
    const checked = await runGenerator({ check: true, existing: output });
    await checked.run;
    expect(checked.open).toHaveBeenCalledWith(GENERATED_TYPES_PATH, "r");
    expect(checked.file.writeFile).not.toHaveBeenCalled();
    expect(checked.file.close).toHaveBeenCalledOnce();
  });

  it("rejects stale output and still closes the file", async () => {
    const { file, run } = await runGenerator({ check: true, existing: "old" });
    await expect(run).rejects.toThrow("Generated OpenAPI types are stale");
    expect(file.close).toHaveBeenCalledOnce();
  });

  it("closes the file when writing fails", async () => {
    const error = new Error("write failed");
    const { file, run } = await runGenerator({ writeError: error });
    await expect(run).rejects.toBe(error);
    expect(file.close).toHaveBeenCalledOnce();
  });
});
