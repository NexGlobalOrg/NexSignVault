import { execFileSync, spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import ts from "typescript";

import { resolveValidationCachePath } from "#scripts/shared/validation-cache.mjs";

/**
 * Root workspace package name for the frontend application.
 *
 * @remarks
 * It owns files outside `packages/*` under the frontend workspace.
 *
 */
const webPackageName = "@nexsignvault/web";
/**
 * Workspace package name owning canonical API contract sources.
 *
 * @remarks
 * Root contracts changes participate in contract package consumer validation.
 *
 */
const contractsPackageName = "@nexsignvault/contracts";
/**
 * Source and test file extensions considered by affected lint/test planning.
 *
 * @remarks
 * Extension filtering happens after graph-based package selection.
 *
 */
const codeFilePattern = /\.(?:cjs|cts|js|jsx|mjs|mts|ts|tsx)$/u;
/**
 * Test filename suffix considered a direct Vitest target.
 *
 * @remarks
 * Changed tests run even without a source import edge.
 *
 */
const testFilePattern = /\.test\.(?:cjs|cts|js|jsx|mjs|mts|ts|tsx)$/u;
/**
 * Frontend-relative paths owned by the web source graph and tests.
 *
 * @remarks
 * These seeds are passed to Vitest related for web-only changes.
 *
 */
const webSourcePrefix = /^(?:src|tests)\//u;
/**
 * Rules that force comprehensive validation when incremental selection is unsafe.
 *
 * @remarks
 * Configuration, shared lint tooling, dependency manifests, custom rules, and
 * unsupported root paths can affect behavior beyond a selected package graph.
 *
 */
const comprehensiveRules = [
  {
    reason: "configuration or shared tooling change",
    pattern:
      /^(?:AGENTS\.md$|CONTRIBUTING\.md$|Makefile$|README\.md$|\.github\/|\.husky\/|\.serena\/|\.vscode\/|agents\.config\.json$|frontend\/\.github\/|frontend\/\.husky\/|frontend\/\.prettier|frontend\/CHANGELOG\.md$|frontend\/docs\/|frontend\/eslint\.config\.|frontend\/package\.json$|frontend\/pnpm-lock\.yaml$|frontend\/pnpm-workspace\.yaml$|frontend\/prettier\.config\.|frontend\/scripts\/|frontend\/stylelint\.config\.|frontend\/tests\/setup\.ts$|frontend\/tsconfig.*\.json$|frontend\/vite\.config\.|frontend\/vitest\.config\.)/u,
  },
  {
    reason: "custom ESLint rule or configuration change",
    pattern:
      /^frontend\/packages\/(?:eslint-config|eslint-plugin-nexsignvault)\//u,
  },
  {
    reason: "shared TypeScript configuration change",
    pattern: /^frontend\/packages\/typescript-config\//u,
  },
  {
    reason: "workspace package manifest or dependency version change",
    pattern: /^frontend\/packages\/[^/]+\/(?:package\.json|tsconfig.*\.json)$/u,
  },
];
/**
 * Root path prefixes supported by affected package selection.
 *
 * @remarks
 * Other paths fall back to comprehensive validation.
 *
 */
const supportedRootPrefix = /^(?:contracts\/|frontend\/)/u;
/**
 * Supported affected-validation modes.
 *
 * @remarks
 * Mode names mirror the canonical package scripts and comprehensive fallbacks.
 *
 */
const validModes = new Set(["lint", "test", "quality"]);
/**
 * Workspace package manifest filename.
 *
 * @remarks
 * It appears in manifest discovery and package directory derivation.
 *
 */
const packageManifestFilename = "package.json";
/**
 * Shared Git diff arguments for committed, staged, and unstaged queries.
 *
 * @remarks
 * Stable argument ordering keeps change collection deterministic.
 *
 */
const gitDiffArguments = ["diff", "--no-renames", "--name-only", "-z"];
/**
 * Vitest module cache CLI option.
 *
 * @remarks
 * Repeated command invocations share the same flag spelling.
 *
 */
const vitestModuleCacheFlag = "--fsModuleCachePath";
/**
 * Workspace dependency build script shared by affected modes.
 *
 * @remarks
 * Lint and tests require built workspace packages for resolution.
 *
 */
const workspaceDependencyBuildScript = "build:workspace-deps";

/**
 * Normalizes one repository-relative path.
 *
 * @remarks
 * It keeps Git, dependency-cruiser, and manifest paths comparable.
 *
 * @param filePath - Path from Git or manifest lookup.
 *
 * @returns Normalized forward-slash path without leading dot segments.
 *
 */
function normalizePath(filePath) {
  return filePath.replaceAll("\\", "/").replace(/^\.\//u, "");
}

/**
 * Splits one NUL-delimited Git path listing.
 *
 * @remarks
 * Null terminators make paths with spaces safe to parse.
 *
 * @param output - Raw Git output.
 *
 * @returns Sorted unique normalized paths.
 *
 */
function splitGitPaths(output) {
  return output
    .split("\0")
    .map((entry) => normalizePath(entry.trim()))
    .filter(Boolean);
}

/**
 * Runs one Git command and returns trimmed output.
 *
 * @remarks
 * Git failures are surfaced to callers for safe comprehensive fallback.
 *
 * @param repositoryRoot - Repository working directory.
 *
 * @param arguments_ - Git arguments excluding executable.
 *
 * @returns Trimmed command output.
 *
 */
function runGit(repositoryRoot, arguments_) {
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) {
    if (key.startsWith("GIT_")) delete environment[key];
  }
  return execFileSync("git", arguments_, {
    cwd: repositoryRoot,
    env: environment,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

/**
 * Resolves the repository root for a working directory.
 *
 * @remarks
 * Git toplevel resolution works from the frontend subdirectory.
 *
 * @param cwd - Working directory to resolve.
 *
 * @returns Absolute repository root.
 *
 */
export function getRepositoryRoot(cwd = process.cwd()) {
  return runGit(cwd, ["rev-parse", "--show-toplevel"]);
}

/**
 * Resolves the Git comparison baseline.
 *
 * @remarks
 * Protected worktree and branch changes use the same baseline contract.
 *
 * @param repositoryRoot - Repository working directory.
 *
 * @param requestedBase - Optional explicit revision.
 *
 * @returns Baseline revision using origin/main, main, then HEAD fallback.
 *
 */
export function resolveBaseline(repositoryRoot, requestedBase) {
  if (requestedBase !== undefined && requestedBase !== "") {
    return requestedBase;
  }
  for (const candidate of ["origin/main", "main", "HEAD"]) {
    try {
      runGit(repositoryRoot, [
        "rev-parse",
        "--verify",
        "--quiet",
        `${candidate}^{commit}`,
      ]);
      return candidate;
    } catch {
      continue;
    }
  }
  return "HEAD";
}

/**
 * Collects committed, staged, unstaged, and untracked changed files.
 *
 * @remarks
 * Diff, index, worktree, and untracked outputs are unioned and sorted.
 *
 * @param repositoryRoot - Repository working directory.
 *
 * @param baseRef - Baseline revision.
 *
 * @returns Sorted unique repository-relative paths.
 *
 */
export function getChangedFiles(repositoryRoot, baseRef) {
  const outputs = [
    runGit(repositoryRoot, [...gitDiffArguments, `${baseRef}...HEAD`]),
    runGit(repositoryRoot, [...gitDiffArguments, "--cached"]),
    runGit(repositoryRoot, gitDiffArguments),
    runGit(repositoryRoot, [
      "ls-files",
      "--others",
      "--exclude-standard",
      "-z",
    ]),
  ];
  const changed = new Set();
  for (const output of outputs) {
    for (const file of splitGitPaths(output)) {
      changed.add(file);
    }
  }
  return [...changed].sort();
}

/**
 * Returns the reason comprehensive validation is required, if any.
 *
 * @remarks
 * Any protected or unmapped path yields a reason for fallback.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @returns Reason string or null for targeted validation.
 *
 */
export function getComprehensiveReason(changedFiles) {
  for (const rawFile of changedFiles) {
    const file = normalizePath(rawFile);
    for (const rule of comprehensiveRules) {
      if (rule.pattern.test(file)) {
        return `${rule.reason}: ${file}`;
      }
    }
    if (!supportedRootPrefix.test(file)) {
      return `unsupported changed path requires comprehensive validation: ${file}`;
    }
  }
  return null;
}

/**
 * Reads one JSON manifest file.
 *
 * @remarks
 * Manifest read failures are errors rather than empty graphs.
 *
 * @param filePath - Absolute manifest path.
 *
 * @returns Parsed JSON object.
 *
 * @throws {Error} When the manifest cannot be read.
 *
 */
function readJsonFile(filePath) {
  const content = ts.sys.readFile(filePath);
  if (content === undefined) {
    throw new Error(`Cannot read package manifest: ${filePath}`);
  }
  return JSON.parse(content);
}

/**
 * Reads workspace package names from one manifest.
 *
 * @remarks
 * Only workspace protocol dependencies form internal graph edges.
 *
 * @param manifest - Parsed package manifest object.
 *
 * @returns Set of workspace package dependencies.
 *
 */
function getWorkspaceDependencies(manifest) {
  const dependencies = new Set();
  for (const section of [
    "dependencies",
    "devDependencies",
    "peerDependencies",
  ]) {
    const entries = manifest[section] ?? {};
    for (const [name, version] of Object.entries(entries)) {
      const isWorkspaceDependency =
        typeof version === "string" && version.startsWith("workspace:");
      if (isWorkspaceDependency) {
        dependencies.add(name);
      }
    }
  }
  return dependencies;
}

/**
 * Builds the NSV workspace package dependency graph.
 *
 * @remarks
 * The root web package plus packages/* manifests define the package graph.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @returns Package definitions and reverse dependent map.
 *
 */
export function readWorkspaceGraph(frontendRoot) {
  const manifests = [
    join(frontendRoot, packageManifestFilename),
    ...globSync("packages/*/package.json", { cwd: frontendRoot }).map((file) =>
      join(frontendRoot, file),
    ),
  ];
  const packages = new Map();
  for (const manifestPath of manifests) {
    const manifest = readJsonFile(manifestPath);
    const relativeLike = manifestPath
      .slice(frontendRoot.length + 1)
      .replaceAll("\\", "/");
    const relativeDir = relativeLike
      .slice(0, -packageManifestFilename.length)
      .replace(/\/$/u, "");
    packages.set(manifest.name, {
      dependencies: getWorkspaceDependencies(manifest),
      name: manifest.name,
      relativeDir,
    });
  }
  const dependents = new Map();
  for (const pkg of packages.values()) {
    if (!dependents.has(pkg.name)) dependents.set(pkg.name, new Set());
    for (const dependency of pkg.dependencies) {
      if (!packages.has(dependency)) continue;
      const current = dependents.get(dependency) ?? new Set();
      current.add(pkg.name);
      dependents.set(dependency, current);
    }
  }
  return { dependents, packages };
}

/**
 * Maps one repository-relative path to its workspace package.
 *
 * @remarks
 * Root contracts map to contracts ownership; frontend non-package files map to web.
 *
 * @param rawFile - Changed repository-relative path.
 *
 * @param graph - Workspace package graph.
 *
 * @returns Package name, or null when no owner can be determined.
 *
 */
export function getPackageForPath(rawFile, graph) {
  const file = normalizePath(rawFile);
  if (file.startsWith("contracts/")) return contractsPackageName;
  if (file.startsWith("frontend/packages/")) {
    const packageSegment = file.split("/")[2];
    const relativeDir = `packages/${packageSegment}`;
    for (const pkg of graph.packages.values()) {
      if (pkg.relativeDir === relativeDir) return pkg.name;
    }
    return null;
  }
  if (file.startsWith("frontend/")) return webPackageName;
  return null;
}

/**
 * Expands changed package names with all transitive workspace consumers.
 *
 * @remarks
 * Breadth-first reverse traversal includes every transitive consumer.
 *
 * @param changedPackages - Directly changed package names.
 *
 * @param graph - Workspace dependency graph.
 *
 * @returns Changed packages plus transitive dependents, sorted.
 *
 */
export function expandAffectedPackages(changedPackages, graph) {
  const affected = new Set(changedPackages);
  const queue = [...affected];
  for (let index = 0; index < queue.length; index += 1) {
    const next = graph.dependents.get(queue[index]);
    if (next === undefined) continue;
    for (const dependent of next) {
      if (!affected.has(dependent)) {
        affected.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return [...affected].sort();
}

/**
 * Collects changed package ownership and frontend-relative changed paths.
 *
 * @remarks
 * Unmapped paths throw so the caller can fall back to comprehensive validation.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @param graph - Workspace dependency graph.
 *
 * @returns Direct changed package names and frontend-relative paths.
 *
 * @throws {Error} When a changed path cannot be mapped to a workspace package.
 *
 */
function collectChangedPackages(changedFiles, graph) {
  const changedPackages = new Set();
  const frontendChanged = [];
  for (const rawFile of changedFiles) {
    const file = normalizePath(rawFile);
    const packageName = getPackageForPath(file, graph);
    if (packageName === null) {
      throw new Error(`Unmapped changed path: ${file}`);
    }
    changedPackages.add(packageName);
    if (file.startsWith("frontend/")) {
      frontendChanged.push(file.slice("frontend/".length));
    }
  }
  return { changedPackages, frontendChanged };
}

/**
 * Resolves ESLint target directories for affected packages.
 *
 * @remarks
 * The web package validates src/scripts/tests directories when present.
 *
 * @param affectedPackages - Expanded affected package names.
 *
 * @param graph - Workspace package graph.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @returns Sorted frontend-relative lint targets.
 *
 */
function getEslintTargets(affectedPackages, graph, frontendRoot) {
  const targets = new Set();
  for (const packageName of affectedPackages) {
    const pkg = graph.packages.get(packageName);
    if (pkg === undefined) continue;
    if (packageName !== webPackageName) {
      targets.add(pkg.relativeDir);
      continue;
    }
    for (const directory of ["src", "scripts", "tests"]) {
      if (ts.sys.directoryExists(join(frontendRoot, directory))) {
        targets.add(directory);
      }
    }
  }
  return [...targets].sort();
}

/**
 * Determines web unit-test selection for the affected packages.
 *
 * @remarks
 * Shared package changes run full web tests to cover transitive consumers.
 *
 * @param affectedPackages - Expanded affected package names.
 *
 * @returns None, related, or full web test mode.
 *
 */
function getWebTestMode(affectedPackages) {
  const hasWeb = affectedPackages.includes(webPackageName);
  if (!hasWeb) return "none";
  const hasSharedChange = affectedPackages.some(
    (name) => name !== webPackageName,
  );
  return hasSharedChange ? "full" : "related";
}

/**
 * Builds workspace-level validation targets from changed files.
 *
 * @remarks
 * Workspace consumers and changed file types determine all validation targets.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @param graph - Workspace dependency graph.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @returns Package targets, lint targets, test mode, and file seeds.
 *
 * @throws {Error} When a changed path cannot be mapped to a workspace package.
 *
 */
export function createWorkspaceValidationPlan(
  changedFiles,
  graph,
  frontendRoot,
) {
  const { changedPackages, frontendChanged } = collectChangedPackages(
    changedFiles,
    graph,
  );
  const affectedPackages = expandAffectedPackages(changedPackages, graph);
  const eslintTargets = getEslintTargets(affectedPackages, graph, frontendRoot);
  const testPackages = affectedPackages.filter((name) => {
    const pkg = graph.packages.get(name);
    const isWeb = name === webPackageName;
    return !isWeb && pkg !== undefined && pkg.relativeDir !== "";
  });
  const relatedSeeds = frontendChanged.filter(
    (file) =>
      webSourcePrefix.test(file) &&
      codeFilePattern.test(file) &&
      !testFilePattern.test(file),
  );
  const changedTests = frontendChanged.filter(
    (file) => webSourcePrefix.test(file) && testFilePattern.test(file),
  );
  return {
    affectedPackages,
    changedTests,
    eslintTargets,
    relatedSeeds: relatedSeeds.sort(),
    testPackages,
    webTestMode: getWebTestMode(affectedPackages),
  };
}

/**
 * Runs one canonical command with inherited output.
 *
 * @remarks
 * Child failures propagate as the process exit status.
 *
 * @param cwd - Working directory.
 *
 * @param command - Executable.
 *
 * @param arguments_ - Command arguments.
 *
 * @returns Nothing; exits on failure.
 *
 */
function runCommand(cwd, command, arguments_) {
  const result = spawnSync(command, arguments_, { cwd, stdio: "inherit" });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

/**
 * Runs the comprehensive pipeline for the requested mode.
 *
 * @remarks
 * Comprehensive fallback delegates to the canonical pnpm script.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @param mode - Canonical validation mode to delegate to pnpm.
 *
 * @returns Nothing; exits with command status on failure.
 *
 */
function runComprehensive(frontendRoot, mode) {
  console.log(
    `Affected validation: comprehensive fallback required (${mode}).`,
  );
  runCommand(frontendRoot, "pnpm", [mode]);
}

/**
 * Parses the optional baseline argument from CLI arguments.
 *
 * @remarks
 * Missing baseline values are reported so the caller can print usage.
 *
 * @param arguments_ - CLI arguments after the script path.
 *
 * @returns Parsed baseline value and whether the flag was incomplete.
 *
 */
export function getRequestedBase(arguments_) {
  const baseIndex = arguments_.indexOf("--base");
  if (baseIndex < 0) return { isMissing: false, requestedBase: undefined };
  const requestedBase = arguments_[baseIndex + 1];
  return { isMissing: requestedBase === undefined, requestedBase };
}

/**
 * Dispatches the targeted validation for the requested mode.
 *
 * @remarks
 * Keeping mode dispatch separate keeps the CLI workflow readable.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @param plan - Workspace validation plan.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @param mode - Validated affected-validation mode.
 *
 * @returns Nothing; exits on the first failing command.
 *
 */
function runAffectedMode(frontendRoot, plan, changedFiles, mode) {
  if (mode === "lint") {
    runAffectedLint(frontendRoot, plan, changedFiles);
    return;
  }
  if (mode === "test") {
    runAffectedTests(frontendRoot, plan);
    return;
  }
  runAffectedQuality(frontendRoot, plan, changedFiles);
}

/**
 * Executes the affected-validation CLI workflow.
 *
 * @remarks
 * Git, graph, and fallback errors never hide a failing check.
 *
 * @returns Nothing; exits with failure status when validation cannot pass.
 *
 */
/**
 * Runs affected lint validation only.
 *
 * @remarks
 * The custom ESLint plugin build and style lint are shared with canonical lint.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @param plan - Workspace validation plan.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @returns Nothing; exits on the first failing command.
 *
 */
function runAffectedLint(frontendRoot, plan, changedFiles) {
  runCommand(frontendRoot, "pnpm", ["lint:governance"]);
  runCommand(frontendRoot, "pnpm", [
    "--filter",
    "@nexsignvault/eslint-plugin-nexsignvault",
    "build",
  ]);
  runCommand(frontendRoot, "pnpm", [workspaceDependencyBuildScript]);
  if (plan.eslintTargets.length > 0) {
    runCommand(frontendRoot, "pnpm", [
      "exec",
      "eslint",
      "--max-warnings=0",
      "--cache",
      "--cache-strategy",
      "content",
      "--cache-location",
      resolveValidationCachePath("eslint", { rootDirectory: frontendRoot }),
      ...plan.eslintTargets,
    ]);
  }
  if (changedFiles.some((file) => file.endsWith(".css"))) {
    runCommand(frontendRoot, "pnpm", ["lint:styles:incremental"]);
  }
}

/**
 * Runs affected unit tests only.
 *
 * @remarks
 * Shared-package changes run full web tests; web-only changes use Vitest related.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @param plan - Workspace validation plan.
 *
 * @returns Nothing; exits on the first failing command.
 *
 */
function runAffectedTests(frontendRoot, plan) {
  const vitestCache = resolveValidationCachePath("vitest", {
    rootDirectory: frontendRoot,
  });
  runCommand(frontendRoot, "pnpm", [workspaceDependencyBuildScript]);
  for (const packageName of plan.testPackages) {
    runCommand(frontendRoot, "pnpm", ["--filter", packageName, "test"]);
  }
  if (plan.webTestMode === "full") {
    runCommand(frontendRoot, "pnpm", [
      "exec",
      "vitest",
      "run",
      vitestModuleCacheFlag,
      vitestCache,
    ]);
    return;
  }
  if (plan.webTestMode !== "related") return;
  if (plan.relatedSeeds.length > 0) {
    runCommand(frontendRoot, "pnpm", [
      "exec",
      "vitest",
      "related",
      "--run",
      "--passWithNoTests",
      vitestModuleCacheFlag,
      vitestCache,
      ...plan.relatedSeeds,
    ]);
  }
  if (plan.changedTests.length > 0) {
    runCommand(frontendRoot, "pnpm", [
      "exec",
      "vitest",
      "run",
      vitestModuleCacheFlag,
      vitestCache,
      ...plan.changedTests,
    ]);
  }
}

/**
 * Runs all affected quality checks.
 *
 * @remarks
 * Affected lint, incremental typecheck, affected tests, and architecture run.
 *
 * @param frontendRoot - Absolute frontend workspace root.
 *
 * @param plan - Workspace validation plan.
 *
 * @param changedFiles - Repository-relative changed paths.
 *
 * @returns Nothing; exits on the first failing command.
 *
 */
function runAffectedQuality(frontendRoot, plan, changedFiles) {
  runAffectedLint(frontendRoot, plan, changedFiles);
  runCommand(frontendRoot, "pnpm", ["typecheck"]);
  runAffectedTests(frontendRoot, plan);
  runCommand(frontendRoot, "pnpm", ["lint:architecture"]);
}

/**
 * Determines the requested affected-validation mode.
 *
 * @remarks
 * A first argument starting with a flag defaults to quality mode.
 *
 * @param arguments_ - CLI arguments after the script path.
 *
 * @returns Mode name, or null when the supplied mode is unsupported.
 *
 */
export function getRequestedMode(arguments_) {
  const first = arguments_[0];
  const hasModeArgument = first !== undefined && !first.startsWith("--");
  if (!hasModeArgument) return "quality";
  return validModes.has(first) ? first : null;
}

/**
 * Executes the affected-validation CLI workflow.
 *
 * @remarks
 * Git, graph, and fallback errors never hide a failing check.
 *
 * @returns Nothing; exits with failure status when validation cannot pass.
 *
 */
function runCli() {
  const arguments_ = process.argv.slice(2);
  const mode = getRequestedMode(arguments_);
  const { isMissing, requestedBase } = getRequestedBase(arguments_);
  const isMissingMode = mode === null;
  if (isMissingMode || isMissing) {
    console.error(
      "Usage: node scripts/shared/affected-module-validation.mjs [lint|test|quality] [--base <ref>]",
    );
    process.exitCode = 1;
    return;
  }
  let frontendRoot;
  let baseRef;
  let changedFiles;
  try {
    const repositoryRoot = getRepositoryRoot(process.cwd());
    frontendRoot = join(repositoryRoot, "frontend");
    baseRef = resolveBaseline(repositoryRoot, requestedBase);
    changedFiles = getChangedFiles(repositoryRoot, baseRef);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    runComprehensive(process.cwd(), mode);
    return;
  }
  if (changedFiles.length === 0) {
    console.log("Affected validation: no changed files found.");
    return;
  }
  const comprehensiveReason = getComprehensiveReason(changedFiles);
  if (comprehensiveReason !== null) {
    console.log(`Affected validation: ${comprehensiveReason}`);
    runComprehensive(frontendRoot, mode);
    return;
  }
  let plan;
  try {
    const graph = readWorkspaceGraph(frontendRoot);
    plan = createWorkspaceValidationPlan(changedFiles, graph, frontendRoot);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    runComprehensive(frontendRoot, mode);
    return;
  }
  console.log(`Affected validation baseline: ${baseRef}`);
  console.log(`Changed files: ${changedFiles.length}`);
  console.log(`Affected packages: ${plan.affectedPackages.join(", ")}`);
  runAffectedMode(frontendRoot, plan, changedFiles, mode);
  console.log(`Affected validation passed (${mode}).`);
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
