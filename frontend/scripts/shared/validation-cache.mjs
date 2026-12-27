import { createHash } from "node:crypto";
import { globSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import ts from "typescript";

/**
 * Working directory used to resolve validation cache inputs.
 *
 * @remarks
 * Package scripts execute from the frontend workspace root; tests supply their own root.
 *
 */
const packageRoot = process.cwd();
/**
 * Relative directory containing ignored validation caches.
 *
 * @remarks
 * Cache files are local-only and never staged or committed.
 *
 */
const cacheRoot = ".cache/validation";
/**
 * Length of the hex digest retained in cache names.
 *
 * @remarks
 * A truncated digest keeps path names short while remaining collision-safe.
 *
 */
const cacheKeyLength = 16;
/**
 * Argument index of the requested cache name.
 *
 * @remarks
 * The first two arguments are the Node executable and script path.
 *
 */
const cacheNameArgumentIndex = 2;
/**
 * Shared validation cache input names.
 *
 * @remarks
 * Constants avoid duplicated lockfile and manifest literals in cache specs.
 *
 */
const cacheInputNames = {
  packageManifest: "package.json",
  lockfile: "pnpm-lock.yaml",
  vitestManifest: "node_modules/vitest/package.json",
  viteManifest: "node_modules/vite/package.json",
  stylelintManifest: "node_modules/stylelint/package.json",
  prettierManifest: "node_modules/prettier/package.json",
  vitestConfig: "vitest.config.ts",
  scriptPath: "scripts/shared/validation-cache.mjs",
  rootTsconfigPattern: "tsconfig*.json",
  packageTsconfigPattern: "packages/*/tsconfig*.json",
};
/**
 * Inputs that determine each validation tool cache namespace.
 *
 * @remarks
 * Patterns cover configuration, custom rules, dependency manifests, lockfiles,
 * TypeScript configuration, tool versions, and shared package sources. Normal
 * source file changes remain handled by each tool's own content hashes.
 *
 */
const cacheDefinitions = {
  eslint: {
    directory: false,
    extension: "eslintcache",
    patterns: [
      cacheInputNames.scriptPath,
      "eslint.config.mjs",
      cacheInputNames.packageManifest,
      cacheInputNames.lockfile,
      cacheInputNames.rootTsconfigPattern,
      cacheInputNames.packageTsconfigPattern,
      "packages/typescript-config/*.json",
      "packages/eslint-config/src/**/*",
      "packages/eslint-config/package.json",
      "packages/eslint-plugin-nexsignvault/src/**/*",
      "packages/eslint-plugin-nexsignvault/package.json",
      "packages/contracts/src/**/*",
      "packages/validation/src/**/*",
      "packages/mock-backend/src/**/*",
      "node_modules/eslint/package.json",
      "node_modules/typescript/package.json",
    ],
  },
  stylelint: {
    directory: false,
    extension: "stylelintcache",
    patterns: [
      cacheInputNames.scriptPath,
      ".stylelintrc.json",
      "scripts/design/semantic-color-stylelint-plugin.mjs",
      "scripts/design/validate-css-semantic-colors.mjs",
      cacheInputNames.packageManifest,
      cacheInputNames.lockfile,
      cacheInputNames.stylelintManifest,
      "node_modules/stylelint-config-standard/package.json",
      "node_modules/@nex-ui/react/package.json",
    ],
  },
  prettier: {
    directory: false,
    extension: "prettiercache",
    patterns: [
      cacheInputNames.scriptPath,
      ".prettierignore",
      "prettier.config.*",
      "../.prettierignore",
      "../.prettierrc*",
      cacheInputNames.packageManifest,
      cacheInputNames.lockfile,
      cacheInputNames.prettierManifest,
    ],
  },
  vitest: {
    directory: true,
    extension: "",
    patterns: [
      cacheInputNames.scriptPath,
      cacheInputNames.vitestConfig,
      "vite.config.ts",
      "tests/setup.ts",
      cacheInputNames.rootTsconfigPattern,
      cacheInputNames.packageTsconfigPattern,
      cacheInputNames.packageManifest,
      cacheInputNames.lockfile,
      "scripts/build/vite-spa-fallback.ts",
      "scripts/build/vite-startup.ts",
      cacheInputNames.vitestManifest,
      cacheInputNames.viteManifest,
      "node_modules/@vitejs/plugin-react/package.json",
    ],
  },
};

/**
 * Hashes all files matched by validation cache input patterns.
 *
 * @remarks
 * Missing patterns contribute a stable marker, so adding or removing an input
 * changes the key. File contents and relative paths are hashed in sorted order.
 *
 * @param patterns - Glob patterns relative to the root directory.
 *
 * @param rootDirectory - Directory used to resolve input globs.
 *
 * @returns Truncated SHA-256 digest identifying the cache namespace.
 *
 */
export function hashValidationInputs(patterns, rootDirectory = packageRoot) {
  const hash = createHash("sha256");
  for (const pattern of patterns) {
    const files = globSync(pattern, { cwd: rootDirectory })
      .map((file) => file.replaceAll("\\", "/"))
      .sort();
    let hasInputFile = false;
    for (const file of files) {
      const content = ts.sys.readFile(join(rootDirectory, file));
      const hasContent = content !== undefined;
      if (!hasContent) {
        continue;
      }
      hasInputFile = true;
      hash.update(`file:${file}\0`);
      hash.update(content);
      hash.update("\0");
    }
    const hasMatches = hasInputFile;
    if (!hasMatches) {
      hash.update(`missing:${pattern}\0`);
    }
  }
  return hash.digest("hex").slice(0, cacheKeyLength);
}

/**
 * Ensures a directory and its parents exist using the TypeScript system host.
 *
 * @remarks
 * Recursive creation avoids dynamic Node filesystem write calls while keeping
 * the helper safe for nested cache directories.
 *
 * @param directory - Absolute directory path to create.
 *
 * @returns Nothing; missing parent directories are created recursively.
 *
 */
export function ensureDirectoryExists(directory) {
  const parent = dirname(directory);
  const isFilesystemRoot = parent === directory;
  const hasParent = ts.sys.directoryExists(parent);
  if (!isFilesystemRoot && !hasParent) {
    ensureDirectoryExists(parent);
  }
  const hasDirectory = ts.sys.directoryExists(directory);
  if (!hasDirectory) {
    ts.sys.createDirectory(directory);
  }
}

/**
 * Resolves and creates the ignored cache path for one validation tool.
 *
 * @remarks
 * The returned path changes whenever any declared invalidation input changes.
 *
 * @param cacheName - Cache identifier such as eslint, stylelint, prettier, or vitest.
 *
 * @param options - Optional root and definition overrides for focused tests.
 *
 * @param options.rootDirectory - Directory containing configuration inputs.
 *
 * @param options.definitions - Cache definition map keyed by cache name.
 *
 * @returns Absolute cache file or directory path after ensuring it exists.
 *
 * @throws {Error} When the cache name has no definition.
 *
 */
export function resolveValidationCachePath(
  cacheName,
  { rootDirectory = packageRoot, definitions = cacheDefinitions } = {},
) {
  const definition = definitions[cacheName];
  if (definition === undefined) {
    throw new Error(`Unknown validation cache: ${cacheName}`);
  }
  const key = hashValidationInputs(definition.patterns, rootDirectory);
  const cacheNameWithKey = `${cacheName}-${key}`;
  const cachePath = definition.directory
    ? join(rootDirectory, cacheRoot, cacheNameWithKey)
    : join(
        rootDirectory,
        cacheRoot,
        `${cacheNameWithKey}.${definition.extension}`,
      );
  if (definition.directory) {
    ensureDirectoryExists(cachePath);
  } else {
    ensureDirectoryExists(dirname(cachePath));
  }
  return cachePath;
}

/**
 * Prints the resolved cache path when run as a CLI script.
 *
 * @remarks
 * Package scripts consume this output in tool cache-location arguments.
 *
 * @returns Nothing; prints the path or sets a failing exit code.
 *
 */
export function runCli() {
  const cacheName = process.argv[cacheNameArgumentIndex];
  if (cacheName === undefined || cacheName === "") {
    console.error(
      "Usage: node scripts/shared/validation-cache.mjs <cache-name>",
    );
    process.exitCode = 1;
    return;
  }
  try {
    console.log(resolveValidationCachePath(cacheName));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

/**
 * Absolute path of the executed CLI script when available.
 *
 * @remarks
 * The direct-execution guard prevents package imports from printing output.
 *
 */
const entryPath = process.argv[1];
if (
  entryPath !== undefined &&
  import.meta.url === pathToFileURL(entryPath).href
) {
  runCli();
}
