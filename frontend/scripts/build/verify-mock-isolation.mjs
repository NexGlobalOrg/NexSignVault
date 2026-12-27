import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

/**
 * Root directory of the NexSignVault workspace.
 *
 * @remarks
 * Resolved from this script so the default production assets path is stable.
 *
 */
const scriptDirectory = dirname(fileURLToPath(import.meta.url));
/**
 * Root directory of the repository.
 *
 * @remarks
 * Used to resolve the frontend build output location.
 *
 */
const workspaceRoot = resolve(scriptDirectory, "../../..");

/**
 * Build output directory containing production assets.
 *
 * @remarks
 * Vite writes bundled JavaScript modules into this folder.
 *
 */
const defaultAssetsDirectory = join(workspaceRoot, "frontend/dist/assets");

/**
 * Strings that prove mock-backend implementation code entered an output bundle.
 *
 * @remarks
 * These markers come from MSW and Dexie-backed mock persistence rather than
 * application source. The local `startMockBackend` symbol is intentionally not
 * listed because production startup code still names its default callback.
 *
 */
const mockImplementationMarkers = [
  "__msw-cookie-store__",
  "Mock Service Worker",
  "DexieEnvelopeStateStore",
  "Envelope was not found in the requested workspace.",
];

/**
 * Recursively collects files below a directory.
 *
 * @remarks
 * Missing directories return an empty list so callers can report them clearly.
 *
 * @param directory - Directory to inspect.
 *
 * @returns Absolute paths of files found below the directory.
 *
 */
function collectFiles(directory) {
  const fileSystem = process.getBuiltinModule("node:fs");
  if (!fileSystem.existsSync(directory)) {
    return [];
  }
  const entries = fileSystem.readdirSync(directory);
  const files = [];
  for (const entry of entries) {
    const entryPath = join(directory, entry);
    const stats = fileSystem.statSync(entryPath);
    if (stats.isDirectory()) {
      files.push(...collectFiles(entryPath));
    } else {
      files.push(entryPath);
    }
  }
  return files;
}

/**
 * Finds mock-backend implementation markers in built assets.
 *
 * @remarks
 * The check is intentionally textual and deterministic; it complements the
 * startup guard that keeps the dynamic mock import out of production bundles.
 *
 * @param assetsDirectory - Built assets directory to inspect.
 *
 * @returns Marker and file pairs that indicate a production isolation violation.
 *
 */
export function findMockIsolationViolations(assetsDirectory) {
  const files = collectFiles(assetsDirectory);
  const findings = [];
  const fileSystem = process.getBuiltinModule("node:fs");
  for (const filePath of files) {
    const content = fileSystem.readFileSync(filePath, "utf8");
    for (const marker of mockImplementationMarkers) {
      if (content.includes(marker)) {
        findings.push({ filePath, marker });
      }
    }
  }
  return findings;
}

/**
 * Runs the production asset isolation check.
 *
 * @remarks
 * The process exits non-zero when the output directory is missing or a marker
 * is detected, so the quality gate blocks mock code in production assets.
 *
 * @param assetsDirectory - Built assets directory to inspect.
 *
 * @returns Nothing; writes diagnostics and sets the process exit code.
 *
 */
export function checkMockIsolation(assetsDirectory = defaultAssetsDirectory) {
  const fileSystem = process.getBuiltinModule("node:fs");
  if (!fileSystem.existsSync(assetsDirectory)) {
    console.error(
      `Mock isolation check failed: ${assetsDirectory} does not exist.`,
    );
    process.exitCode = 1;
    return;
  }
  const findings = findMockIsolationViolations(assetsDirectory);
  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(
        `Mock backend marker "${finding.marker}" found in ${finding.filePath}.`,
      );
    }
    process.exitCode = 1;
    return;
  }
  console.log(
    `Production assets exclude mock backend implementation markers: ${assetsDirectory}`,
  );
}

/**
 * Determines whether the module was executed directly as a CLI script.
 *
 * @remarks
 * Importing the module in tests must not run the CLI check as a side effect.
 *
 */
const isDirectExecution =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  checkMockIsolation();
}
