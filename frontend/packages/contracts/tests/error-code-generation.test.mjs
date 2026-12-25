import { afterEach, expect, it, vi } from "vitest";

/**
 * Node module mocked to isolate generator file access.
 *
 * @remarks
 * Shared use keeps mock and cleanup targets identical.
 *
 */
const FS_PROMISES_MODULE = "node:fs/promises";
/**
 * Original process arguments restored after generator entry-point tests.
 *
 * @remarks
 * The generator reads command-line flags during module evaluation.
 *
 */
const originalArgv = process.argv;
/**
 * Original process exit status restored after check-mode failures.
 *
 * @remarks
 * Failure cases intentionally set `process.exitCode` without terminating Vitest.
 *
 */
const originalExitCode = process.exitCode;
/**
 * Minimal error-code catalog used by deterministic generation fixtures.
 *
 * @remarks
 * The entries exercise empty and typed interpolation parameter maps.
 *
 */
const catalog = {
  REQUIRED_FIELD: {
    httpStatus: 422,
    title: "Required",
    description: "A field is required.",
    params: {},
  },
  MIN_LENGTH: {
    httpStatus: 422,
    title: "Too short",
    description: "A field is too short.",
    params: { min: "number", label: "string" },
  },
};

afterEach(() => {
  process.argv = originalArgv;
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
  vi.doUnmock(FS_PROMISES_MODULE);
  vi.resetModules();
});

/**
 * Loads the generator with isolated filesystem behavior and chosen CLI inputs.
 *
 * @remarks
 * Module resets let each case verify a fresh command-line execution.
 *
 * @param options - Controls command mode and simulated filesystem responses.
 *
 * @param options.check - Whether to verify generated output without writing.
 *
 * @param options.existing - Contents returned for an existing generated file.
 *
 * @param options.readError - Optional filesystem failure to propagate.
 *
 * @returns The generator promise and filesystem/error spies.
 *
 */
async function runGenerator({ check = false, existing = "", readError } = {}) {
  const writeFile = vi.fn().mockResolvedValue(undefined);
  vi.spyOn(process, "chdir").mockImplementation(() => undefined);
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  vi.doMock(FS_PROMISES_MODULE, () => ({
    readFile: vi.fn().mockImplementation(async (path) => {
      if (path.includes("error-codes.json")) return JSON.stringify(catalog);
      if (readError) throw readError;
      return existing;
    }),
    writeFile,
  }));
  process.argv = [process.execPath, "generator", ...(check ? ["--check"] : [])];
  const run = import("#scripts/generate-error-codes.mjs");
  return { run, writeFile, consoleError };
}

it("renders catalog entries and parameter types deterministically", async () => {
  const { run, writeFile } = await runGenerator();
  await run;
  expect(writeFile).toHaveBeenCalledOnce();
  const [path, content] = writeFile.mock.calls[0];
  expect(path).toBe("src/generated/error-codes.generated.ts");
  expect(content).toContain('RequiredField: "REQUIRED_FIELD"');
  expect(content).toContain('MinLength: "MIN_LENGTH"');
  expect(content).toContain("params: {}");
  expect(content).toContain('min: "number"');
  expect(content).toContain('label: "string"');
});

it("accepts current output in check mode without writing", async () => {
  const generated = await runGenerator();
  await generated.run;
  const output = generated.writeFile.mock.calls[0][1];
  vi.resetModules();
  const checked = await runGenerator({ check: true, existing: output });
  await checked.run;
  expect(checked.writeFile).not.toHaveBeenCalled();
  expect(checked.consoleError).not.toHaveBeenCalled();
});

it.each([
  { existing: "stale" },
  { readError: Object.assign(new Error("missing"), { code: "ENOENT" }) },
])("reports stale or missing output in check mode", async (options) => {
  const { run, writeFile, consoleError } = await runGenerator({
    ...options,
    check: true,
  });
  await run;
  expect(process.exitCode).toBe(1);
  expect(consoleError).toHaveBeenCalledWith(
    "Generated error-code types are stale. Run pnpm generate.",
  );
  expect(writeFile).not.toHaveBeenCalled();
});

it("propagates unexpected read failures", async () => {
  const error = Object.assign(new Error("permission denied"), {
    code: "EACCES",
  });
  const { run, writeFile } = await runGenerator({ readError: error });
  await expect(run).rejects.toBe(error);
  expect(writeFile).not.toHaveBeenCalled();
});
