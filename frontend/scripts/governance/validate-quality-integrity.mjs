import { execFileSync } from "node:child_process";
import { globSync, readdirSync } from "node:fs";
import { basename, dirname, extname, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import parser from "@typescript-eslint/parser";
import ts from "typescript";
import { parse as parseYaml, parseAllDocuments } from "yaml";

/**
 * Absolute path to the repository root used for policy checks.
 *
 * @remarks
 * This checker lives in the frontend workspace but validates repository-wide
 * governance and workspace boundaries.
 *
 */
const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
/**
 * Filesystem kind used for root entries that must be regular files.
 *
 * @remarks
 * Root ownership compares this value with `Dirent` classification results.
 *
 */
const regularFileEntryKind = "file";
/**
 * Filesystem kind used for root entries that must be directories.
 *
 * @remarks
 * Root ownership compares this value with `Dirent` classification results.
 *
 */
const directoryEntryKind = "directory";
/**
 * Canonical lockfile name for the frontend pnpm workspace.
 *
 * @remarks
 * Repository checks reject alternate lockfiles and inspect this file's
 * workspace importers.
 *
 */
const frontendWorkspaceLockfileName = "pnpm-lock.yaml";
/**
 * Ignore-file names inspected for unauthorized test commands.
 *
 * @remarks
 * These names are shared by repository enumeration and command inspection.
 *
 */
const gitIgnoreFileName = ".gitignore";
/**
 * Prettier ignore-file name inspected for unauthorized test commands.
 *
 * @remarks
 * It is also included in the frontend-owned root-file denylist.
 *
 */
const prettierIgnoreFileName = ".prettierignore";
/**
 * Graphify output directory owned by the repository root.
 *
 * @remarks
 * Generated graph artifacts are excluded from testing-strategy source scans.
 *
 */
const graphifyOutputDirectoryName = "graphify-out";
/**
 * Local pnpm dependency-store directory name.
 *
 * @remarks
 * This generated store is not repository-owned test infrastructure.
 *
 */
const pnpmStoreDirectoryName = ".pnpm-store";
/**
 * Playwright report directory name excluded from scans.
 *
 * @remarks
 * Browser report output is disposable and must never be tracked.
 *
 */
const playwrightReportDirectoryName = "playwright-report";
/**
 * Unit test report directory name excluded from scans.
 *
 * @remarks
 * Coverage and test report output is generated locally and never tracked.
 *
 */
const testResultsDirectoryName = "test-results";
/**
 * Disposable cache, tool-state, and report directory names excluded from scans.
 *
 * @remarks
 * These directories hold generated local output and are never repository-owned
 * source or test infrastructure.
 *
 */
const disposableOutputDirectoryNames = [
  ".cache",
  ".next",
  ".playwright-mcp",
  ".turbo",
  ".vite",
  playwrightReportDirectoryName,
  testResultsDirectoryName,
];
/**
 * Prefix shared by Docker Compose configuration filenames.
 *
 * @remarks
 * Matching the prefix includes both extensionless and `.yml` configurations.
 *
 */
const dockerComposeFilePrefix = "docker-compose";
/**
 * Git executable name used by repository policy checks.
 *
 * @remarks
 * Used for repository-file inventory; physical root ownership is read directly
 * from the filesystem.
 *
 */
const gitExecutableName = "git";
/**
 * Git subcommand used to enumerate tracked and unignored untracked paths.
 *
 * @remarks
 * Root ownership checks do not depend on this Git-visible file listing.
 *
 */
const gitListFilesCommand = "ls-files";
/**
 * Shared Git options for listing untracked paths in NUL-delimited form.
 *
 * @remarks
 * The repository-file inventory combines tracked files with nonignored
 * untracked files. Physical root ownership is enumerated separately.
 *
 */
const gitUntrackedPathOptions = ["--others", "--exclude-standard", "-z"];
/**
 * Root package manifest path used by quality-script integrity checks.
 *
 * @remarks
 * The script validates mandatory commands and their transitive references.
 *
 */
const rootPackagePath = "frontend/package.json";
/**
 * Canonical published Nex UI package name consumed through GitHub Packages.
 *
 * @remarks
 * Runtime dependencies must use this public package coordinate with an exact
 * published semantic version.
 *
 */
const nexUiPackageName = "@nexglobalorg/nex-ui";
/**
 * Legacy aliased Nex UI dependency name awaiting the blocked package migration.
 *
 * @remarks
 * Only the exact frozen vendor baseline specifier below is temporarily
 * tolerated; no new or refreshed alias dependency is allowed.
 *
 */
const legacyNexUiDependencyName = "@nex-ui/react";
/**
 * Frozen legacy Nex UI vendor dependency specifier.
 *
 * @remarks
 * This exception must be removed when the published-package migration lands.
 *
 */
const legacyNexUiDependencySpecifier =
  "file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz";
/**
 * Frozen legacy Nex UI vendor tarballs present before the published migration.
 *
 * @remarks
 * New vendored tarballs must not be introduced. Remove this baseline once the
 * official GitHub Packages migration completes.
 *
 */
const legacyNexUiVendorArtifacts = new Set([
  "gabrielalmeidaflores-nex-ui-0.13.0.tgz",
]);
/**
 * Obsolete Nex UI package names rejected as dependency coordinates.
 *
 * @remarks
 * Historical builds used the personal scope; the current repository package is
 * `@nexglobalorg/nex-ui`. Only that canonical coordinate or the frozen legacy
 * alias is permitted.
 *
 */
const obsoleteNexUiPackageNames = new Set([
  "@gabrielalmeidaflores/nex-ui",
  "nex-ui",
]);
/**
 * Pattern for one numeric semantic-version core component.
 *
 * @remarks
 * Core version components contain digits only.
 *
 */
const semanticVersionNumberPattern = /^\d+$/u;
/**
 * Pattern for prerelease identifiers and build metadata characters.
 *
 * @remarks
 * Semantic-version suffixes allow letters, digits, dots, and hyphens.
 *
 */
const semanticVersionSuffixPattern = /^[0-9A-Za-z.-]+$/u;

/**
 * Determines whether text is an exact semantic version without ranges.
 *
 * @remarks
 * Rejects ranges, dist-tags, file/link/workspace specifiers, and floating
 * versions while accepting optional prerelease and build metadata segments.
 *
 * @param value - Dependency specifier to validate.
 *
 * @returns Whether the specifier is an exact semantic version.
 *
 */
function isExactSemanticVersion(value) {
  const buildSeparatorIndex = value.indexOf("+");
  const hasBuildMetadata = buildSeparatorIndex !== -1;
  const mainAndPrerelease = hasBuildMetadata
    ? value.slice(0, buildSeparatorIndex)
    : value;
  const buildMetadata = hasBuildMetadata
    ? value.slice(buildSeparatorIndex + 1)
    : undefined;
  const prereleaseSeparatorIndex = mainAndPrerelease.indexOf("-");
  const hasPrerelease = prereleaseSeparatorIndex !== -1;
  const core = hasPrerelease
    ? mainAndPrerelease.slice(0, prereleaseSeparatorIndex)
    : mainAndPrerelease;
  const prerelease = hasPrerelease
    ? mainAndPrerelease.slice(prereleaseSeparatorIndex + 1)
    : undefined;
  const coreParts = core.split(".");
  const hasThreeCoreParts = coreParts.length === 3;
  const hasNumericCore = coreParts.every((part) =>
    semanticVersionNumberPattern.test(part),
  );
  const hasValidPrerelease =
    prerelease === undefined || semanticVersionSuffixPattern.test(prerelease);
  const hasValidBuild =
    buildMetadata === undefined ||
    semanticVersionSuffixPattern.test(buildMetadata);
  return (
    hasThreeCoreParts && hasNumericCore && hasValidPrerelease && hasValidBuild
  );
}
/**
 * Text extensions scanned for committed credential values.
 *
 * @remarks
 * Binary and generated files are excluded from content scanning.
 *
 */
const credentialTextExtensions = new Set([
  ".cjs",
  ".cts",
  ".html",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".mjs",
  ".mts",
  ".sh",
  ".ts",
  ".tsx",
  ".txt",
  ".yaml",
  ".yml",
]);
/**
 * High-confidence credential content patterns rejected by repository checks.
 *
 * @remarks
 * Documented environment placeholders and GitHub Actions secret expressions
 * remain allowed.
 *
 */
const credentialContentPatterns = [
  {
    category: "GitHub token",
    pattern:
      /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/u,
  },
  {
    category: "private key",
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/u,
  },
  {
    category: "literal npm auth token",
    pattern: /(?:^|\/\/[^\s]*):_authToken\s*=\s*(?!\$\{)[^\s"'#]+/u,
  },
  {
    category: "literal NODE_AUTH_TOKEN",
    pattern: /\bNODE_AUTH_TOKEN\s*[:=]\s*(?!\$\{|\$\{\{)[A-Za-z0-9_-]{12,}/u,
  },
];
/**
 * Package manifest filename used to detect a forbidden repository-root
 * manifest.
 *
 * @remarks
 * The filename is also included in the root workspace tooling denylist.
 *
 */
const rootPackageManifestName = "package.json";
/**
 * Suffix used to identify dependency-cruiser configuration files.
 *
 * @remarks
 * Both repository enumeration and policy checks use this exact suffix.
 *
 */
const dependencyCruiserConfigFileSuffix = ".dependency-cruiser.mjs";
/**
 * Required manifest and workspace files for the canonical frontend workspace.
 *
 * @remarks
 * Shared by the boundary check and repository-file enumeration.
 *
 */
const requiredFrontendWorkspaceFiles = new Set([
  rootPackagePath,
  "frontend/pnpm-workspace.yaml",
  `frontend/${frontendWorkspaceLockfileName}`,
]);
/**
 * Lockfiles that must not compete with the canonical pnpm workspace lockfile.
 *
 * @remarks
 * The only accepted dependency lockfile is `frontend/pnpm-lock.yaml`.
 *
 */
const alternateFrontendLockfiles = new Set([
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
]);
/**
 * Repository-root files that belong inside the frontend workspace.
 *
 * @remarks
 * These names are checked both in Git-visible paths and in the root workspace
 * boundary.
 *
 */
const forbiddenRootWorkspaceFiles = new Set([
  rootPackageManifestName,
  "pnpm-workspace.yaml",
  frontendWorkspaceLockfileName,
  ...alternateFrontendLockfiles,
  ".npmrc",
  prettierIgnoreFileName,
  ".stylelintrc.json",
  dependencyCruiserConfigFileSuffix,
  ".jscpd.json",
  "eslint.config.mjs",
  "tsdoc.json",
]);
/**
 * Explicit repository-wide root entries and their required filesystem kinds.
 *
 * @remarks
 * The matching ownership reasons are documented in
 * `frontend/docs/engineering/repository-hygiene.md`. Git metadata is handled
 * separately because it is managed by Git rather than the project.
 *
 */
/**
 * Root Git ignore patterns required to keep generated and sensitive files out of version control.
 *
 * @remarks
 * Intentional assets such as Graphify core outputs, README screenshots,
 * generated contracts, sanitized environment templates, and the vendor
 * baseline are retained by explicit negation or scoped patterns.
 *
 */
const requiredRepositoryIgnorePatterns = [
  "node_modules/",
  "/frontend/dist/",
  "/frontend/packages/*/dist/",
  "/frontend/storybook-static/",
  "*.tsbuildinfo",
  "coverage/",
  "/.cache/",
  "/frontend/.cache/",
  "/.vite/",
  "/frontend/.vite/",
  "/.turbo/",
  "/frontend/.turbo/",
  "/.next/",
  "/frontend/.next/",
  "/.playwright-mcp/",
  "/frontend/.playwright-mcp/",
  "/test-results/",
  "/frontend/test-results/",
  "/playwright-report/",
  "/frontend/playwright-report/",
  "/.husky/_/",
  "*.tgz",
  "!/frontend/vendor/*.tgz",
  "*.zip",
  "*.log",
  "*.tmp",
  "*.temp",
  "*.out",
  "/.playwright-*.png",
  "/playwright-*.png",
  ".env",
  ".env.*",
  "!.env.example",
  "!.env.template",
  "!/frontend/.env.demo",
  "!/frontend/.env.development",
  "!/frontend/.env.test",
  "*.key",
  "*.pem",
  ".DS_Store",
  "/*/graphify-out/",
  "/graphify-out/20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]/",
  "**/graphify-out/cache/",
  "**/graphify-out/.graphify_build_state.json",
  "**/graphify-out/.graphify_partition_cache.json",
  "**/graphify-out/.graphify_labels.pending.json",
];
/**
 * Repository-relative prefix for the canonical contracts directory.
 *
 * @remarks
 * Shared by workspace-boundary checks and the broad-ignore deny list.
 *
 */
const contractsDirectoryPrefix = "contracts/";
/**
 * Repository-relative prefix for the legacy Nex UI vendor directory.
 *
 * @remarks
 * Shared by vendor governance checks and credential candidate selection.
 *
 */
const vendorDirectoryPrefix = "frontend/vendor/";
/**
 * Broad ignore rules that would hide source, documentation, or intentional assets.
 *
 * @remarks
 * Specific cache and temporary rules are allowed; whole-directory exclusions are not.
 *
 */
const forbiddenBroadIgnorePatterns = new Set([
  "frontend/",
  "frontend/docs/",
  "frontend/src/",
  contractsDirectoryPrefix,
  "graphify-out/",
]);
/**
 * Tracked generated paths that must never remain in version control.
 *
 * @remarks
 * Root Graphify core outputs and retained dated snapshots are intentionally
 * allowed; nested graphify-out trees, disposable caches, build state, pending
 * labels, and temporary screenshots are rejected.
 *
 */
const forbiddenTrackedArtifactPatterns = [
  /^[^/]+\/graphify-out\//u,
  /^graphify-out\/cache\//u,
  /^graphify-out\/\.graphify_(?:build_state|partition_cache)\.json$/u,
  /^graphify-out\/\.graphify_labels\.pending\.json$/u,
  /(?:^|\/)\.playwright-mcp\//u,
  /(?:^|\/)\.?playwright-[^/]*\.(?:png|jpe?g|webp)$/u,
  /(?:^|\/)node_modules\//u,
  /(?:^|\/)coverage\//u,
  /(?:^|\/)dist\//u,
  /(?:^|\/)(?:test-results|playwright-report|storybook-static)\//u,
  /(?:^|\/)\.cache\//u,
  /(?:^|\/)\.vite\//u,
  /(?:^|\/)\.turbo\//u,
  /(?:^|\/)\.next\//u,
  /(?:^|\/)\.pnpm-store\//u,
  /(?:^|\/)\.npm\//u,
  /(?:^|\/)\.husky\/_\//u,
  /(?:^|\/)(?:\.DS_Store|Thumbs\.db|Desktop\.ini)$/u,
  /\.tsbuildinfo$/u,
  /(?:\.(?:log|out|tmp|temp|tgz|zip)|\.tar\.gz)$/u,
];
/**
 * Intentionally versioned generated artifacts excluded from disposable-artifact rejection.
 *
 * @remarks
 * Generated contracts, MSW's public worker, Graphify core outputs, sanitized
 * environment files, and the single frozen legacy Nex UI tarball remain tracked.
 *
 */
const intentionalTrackedGeneratedArtifacts = new Set([
  "frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz",
]);
/**
 * Deterministic markers required in the implementation plan template.
 *
 * @remarks
 * Semantic review quality remains owned by existing skills and independent
 * reviewers; these markers prevent accidental deletion of permanent lifecycle,
 * review, manual-merge and evidence requirements.
 *
 */
const requiredImplementationTemplateMarkers = [
  "## 40. Mandatory Implementation Workflow",
  "5. Obtain independent plan review before implementation.",
  "13. Execute real Husky hooks; never use --no-verify or validation bypasses.",
  "17. Leave the pull request open for manual owner merge; never automatically merge.",
  "18. After owner merge, verify actual main CI, synchronize safely and finalize delivery evidence.",
];
/**
 * Deterministic markers required in the pull request template.
 *
 * @remarks
 * Ensures PRs record validation evidence, independent review and manual merge
 * ownership without claiming automatic merge or bypasses.
 *
 */
const requiredPullRequestTemplateMarkers = [
  "## Validation evidence",
  "## Independent review and merge ownership",
  "reviewed HEAD/base",
  "required CI checks",
  "Never automatically merge",
  "Implementation: IMP-###",
];
/**
 * Deterministic markers required in the implementation workflow document.
 *
 * @remarks
 * Keeps the permanent tool-independent standard explicit in active policy.
 *
 */
const requiredWorkflowDocumentMarkers = [
  "## Permanent tool-independent delivery standard",
  "never implement directly on `main`",
  "independently review the implementation plan",
  "Execute real Husky hooks; never use `--no-verify`",
  "Leave the PR open and ready for manual owner merge; never automatically merge or enable auto-merge.",
  "After the owner merges, verify actual `main` CI, synchronize safely and finalize implementation delivery evidence.",
];
/**
 * Nested directory names whose subtrees may legitimately contain `.github`.
 *
 * @remarks
 * Dependency, generated-output, and test-fixture directories are excluded from
 * the nested GitHub configuration boundary check.
 *
 */
const nestedGithubExcludedDirectories = new Set([
  ".git",
  "node_modules",
  "vendor",
  ".tools",
  "build",
  "cache",
  "coverage",
  "dist",
  "generated",
  graphifyOutputDirectoryName,
  "temp",
  "tmp",
  "fixtures",
  "__fixtures__",
  "testdata",
  ...disposableOutputDirectoryNames,
]);
/**
 * Repository-wide configuration files required at the repository root.
 *
 * @remarks
 * Commitlint configuration and the AI instruction registry are repository-wide
 * ownership boundaries; frontend tool configuration remains in `frontend/`.
 *
 */
/**
 * Repository-root Commitlint configuration filename.
 *
 * @remarks
 * Commitlint configuration is repository-wide even though its dependencies are
 * owned by the frontend pnpm workspace.
 *
 */
const commitlintConfigFileName = "commitlint.config.mjs";
/**
 * Frontend Commitlint entry point that re-exports the repository-root config.
 *
 * @remarks
 * The frontend-managed Commitlint tooling and dependency analyzer resolve the
 * root configuration through this supported re-export, not a duplicate config.
 *
 */
const frontendCommitlintShimPath = "frontend/commitlint.config.mjs";
/**
 * Exact re-export statement required by the frontend Commitlint shim.
 *
 * @remarks
 * Any other frontend Commitlint configuration duplicates repository policy.
 *
 */
const commitlintReexportStatement =
  'export { default } from "../commitlint.config.mjs";';
/**
 * Repository-root AI instruction registry filename.
 *
 * @remarks
 * The registry owns the monorepo instruction boundaries and agent profiles.
 *
 */
const agentsConfigFileName = "agents.config.json";
/**
 * Repository-wide configuration files required at the repository root.
 *
 * @remarks
 * Commitlint configuration and the AI instruction registry are repository-wide
 * ownership boundaries; frontend tool configuration remains in `frontend/`.
 *
 */
const requiredRepositoryConfigurationFiles = new Set([
  commitlintConfigFileName,
  agentsConfigFileName,
]);
/**
 * Frontend subtrees that would duplicate repository-wide configuration.
 *
 * @remarks
 * Repository-wide GitHub, hook, editor, Serena, and AI-skill configuration
 * belongs at the repository root, not under `frontend/`.
 *
 */
const prohibitedFrontendConfigurationPaths = new Map([
  [
    "frontend/.github/",
    "Repository-wide GitHub configuration belongs in the repository-root .github/ directory.",
  ],
  [
    "frontend/.husky/",
    "Repository-wide Git hooks belong in the repository-root .husky/ directory.",
  ],
  [
    "frontend/.vscode/",
    "Repository-wide editor configuration is not stored in this repository; remove .vscode directories.",
  ],
  [
    "frontend/.serena/",
    "Repository-wide Serena configuration belongs in the repository-root .serena/ directory.",
  ],
  [
    "frontend/skills/",
    "Repository-owned AI skills belong in .agents/skills, not frontend/skills.",
  ],
  [
    "frontend/.agents/",
    "Repository-wide AI configuration belongs in the repository-root .agents/ directory.",
  ],
]);
/**
 * Allowed root entries and their required filesystem kinds.
 *
 * @remarks
 * Root ownership checks compare each entry kind against directory listings.
 *
 */
const allowedRootEntryKinds = new Map([
  [".agents", directoryEntryKind],
  [".github", directoryEntryKind],
  [".husky", directoryEntryKind],
  [gitIgnoreFileName, regularFileEntryKind],
  [".serena", directoryEntryKind],
  ["opencode.jsonc", regularFileEntryKind],
  ["AGENTS.md", regularFileEntryKind],
  ["CONTRIBUTING.md", regularFileEntryKind],
  ["Makefile", regularFileEntryKind],
  ["README.md", regularFileEntryKind],
  ["SECURITY.md", regularFileEntryKind],
  [agentsConfigFileName, regularFileEntryKind],
  [commitlintConfigFileName, regularFileEntryKind],
  ["contracts", directoryEntryKind],
  ["frontend", directoryEntryKind],
  [graphifyOutputDirectoryName, directoryEntryKind],
]);
/**
 * Application artifact directories that belong inside the frontend workspace.
 *
 * @remarks
 * These names receive a specific ownership diagnostic rather than a generic
 * unauthorized-root message.
 *
 */
const frontendRootDirectoryDestinations = new Map([
  ["node_modules", "frontend/node_modules"],
  [pnpmStoreDirectoryName, `frontend/${pnpmStoreDirectoryName}`],
  [".npm", "frontend/.npm"],
  [".yarn", "frontend/.yarn"],
  ["packages", "frontend/packages"],
  ["scripts", "frontend/scripts"],
  ["vendor", "frontend/vendor"],
  ["src", "frontend/src"],
  ["public", "frontend/public"],
  ["dist", "frontend/dist"],
  ["build", "frontend/build"],
  ["coverage", "frontend/coverage"],
  ["tests", "frontend/tests"],
  ["storybook", "frontend/storybook"],
  [".storybook", "frontend/.storybook"],
  ["docs", "frontend/docs"],
  [".cache", "frontend/.cache"],
  [".vite", "frontend/.vite"],
  [".next", "frontend/.next"],
  [".turbo", "frontend/.turbo"],
  ["cache", "frontend/cache"],
  ["temp", "frontend/temp"],
  ["tmp", "frontend/tmp"],
]);
/**
 * Backend-only configuration and source directory names prohibited at root.
 *
 * @remarks
 * The backend application is permitted only after it contains a Go module and
 * source; its implementation and tooling must remain under `backend/`.
 *
 */
const backendRootArtifactNames = new Set([
  "go.mod",
  "go.sum",
  "go.work",
  "go.work.sum",
  ".golangci.yml",
  ".golangci.yaml",
  ".golangci.toml",
  "cmd",
  "internal",
  "pkg",
  "migrations",
  "Dockerfile",
]);
/**
 * File paths considered when checking for workspace-boundary violations.
 *
 * @remarks
 * It includes both forbidden root tooling and required frontend workspace
 * files.
 *
 */
const workspaceBoundaryFiles = new Set([
  ...forbiddenRootWorkspaceFiles,
  ...requiredFrontendWorkspaceFiles,
]);
/**
 * JavaScript and TypeScript extensions that are not allowed at the repository
 * root.
 *
 * @remarks
 * Contract-source checks use the same extensions to distinguish data from
 * executable package content.
 *
 */
const rootJavaScriptTypescriptExtensions = new Set([
  ".cjs",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".ts",
  ".tsx",
]);
/**
 * Root configuration filename patterns that indicate misplaced workspace
 * tooling.
 *
 * @remarks
 * Matching is limited to root-level files by the workspace-boundary helper.
 *
 */
const rootConfigurationPattern =
  /^\.?(?:eslint|prettier|stylelint|tsconfig|jsconfig|vite|vitest|jest|tsdoc|dependency-cruiser|jscpd|babel|postcss|tailwind|typescript|pnpm|npm|yarn|bun|storybook|rollup)(?:[.-]|$)/;
/**
 * Contract tooling paths that are not canonical root-level contract data.
 *
 * @remarks
 * It identifies package manifests, source trees, and package-specific config.
 *
 */
const contractsToolingPattern =
  /(?:\/package\.json$|\/(?:src|scripts|tests)\/|\/tsconfig[^/]*\.json$|\/vitest\.config\.)/;
/**
 * Canonical language-independent API contract sources owned by the root.
 *
 * @remarks
 * These files are the single source of truth; frontend packages generate from
 * them and never duplicate them manually.
 *
 */
const canonicalContractSourceFiles = new Set([
  "contracts/openapi/envelopes.yaml",
  "contracts/errors/error-codes.json",
]);
/**
 * Generated TypeScript contract artifacts owned by the frontend contracts package.
 *
 * @remarks
 * They must exist for every canonical source and are verified as generated by
 * the contracts generation check.
 *
 */
const generatedContractFiles = new Set([
  "frontend/packages/contracts/src/generated/envelopes.generated.ts",
  "frontend/packages/contracts/src/generated/error-codes.generated.ts",
]);
/**
 * Paths under the frontend tree that would duplicate canonical API contracts.
 *
 * @remarks
 * OpenAPI documents and error-code catalogs are owned only by root `contracts/`.
 *
 */
const duplicatedContractSourceNames = new Set([
  "openapi.yaml",
  "openapi.yml",
  "openapi.json",
  "error-codes.json",
]);
/**
 * Root paths owned by the frontend application boundary.
 *
 * @remarks
 * Frontend documentation, changelog, and implementation plans stay under
 * `frontend/` and are never relocated to the repository root.
 *
 */
const frontendOwnedRootPaths = new Map([
  ["CHANGELOG.md", "The frontend CHANGELOG belongs under frontend/."],
  [
    "docs/",
    "Frontend documentation belongs under frontend/docs, not the repository root.",
  ],
  [
    "implementation-plan/",
    "Frontend implementation plans belong under frontend/docs/implementation-plan, not the repository root.",
  ],
]);
/**
 * Frontend workspace tooling that must not appear inside the future backend.
 *
 * @remarks
 * A future backend owns backend-specific configuration; it never duplicates the
 * frontend pnpm workspace or its dependencies.
 *
 */
const backendFrontendToolingPattern =
  /^backend\/(?:package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|node_modules\/)/u;
/**
 * Source formats that are scanned for comments and test-control calls.
 *
 * @remarks
 * Configuration files are added separately when they require structural checks.
 *
 */
const sourceExtensions = new Set([
  ".cjs",
  ".css",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".sh",
  ".ts",
  ".tsx",
]);
/**
 * Opening delimiter for CSS block comments.
 *
 * @remarks
 * The CSS tokenizer uses this value outside quoted strings.
 *
 */
const cssCommentStart = "/*";
/**
 * Closing delimiter for CSS block comments.
 *
 * @remarks
 * The CSS tokenizer searches for this value after an opening delimiter.
 *
 */
const cssCommentEnd = "*/";
/**
 * Shared diagnostic for comments that are not documentation.
 *
 * @remarks
 * JavaScript, CSS, and shell checks use the same policy wording.
 *
 */
const nonDocumentationCommentMessage = "Non-documentation source comment";
/**
 * Knip options that can hide unused project elements.
 *
 * @remarks
 * Keys beginning with `ignore` are also rejected during recursive inspection.
 *
 */
const bannedKnipKeys = new Set([
  "ignoreBinaries",
  "ignoreDependencies",
  "ignoreExportsUsedInFile",
  "ignoreFiles",
  "ignoreIssues",
  "ignoreMembers",
  "ignoreUnresolved",
  "ignoreWorkspaces",
]);
/**
 * Comment patterns for non-ESLint validation suppression mechanisms.
 *
 * @remarks
 * Each pattern is matched against normalized lines from actual source comments.
 *
 */
const prohibitedCommentPatterns = [
  {
    name: "TypeScript suppression",
    pattern: /^@ts-(?:ignore|nocheck|expect-error)\b/i,
  },
  {
    name: "coverage suppression",
    pattern: /^(?:istanbul|c8|v8)\s+ignore\b|^coverage\s+ignore\b/i,
  },
  {
    name: "security finding suppression",
    pattern:
      /^(?:NOSONAR|no(?:semgrep|sec)\b|semgrep\s*:\s*disable\b|(?:snyk|trivy)\s*:\s*ignore\b|codeql\s*\[)/i,
  },
];
/**
 * Patterns identifying prohibited ESLint directives in actual comments.
 *
 * @remarks
 * These patterns also cover CSS and shell comments that ESLint's JavaScript
 * parser does not tokenize.
 *
 */
const prohibitedEslintDirectivePatterns = [
  /^eslint-(?:disable|enable)\b/i,
  /^eslint-env\b/i,
  /^eslint\s+[\w@/.*-]+\s*:/i,
];
/**
 * Accepted modes for inline ESLint global declarations.
 *
 * @remarks
 * These values mirror the inline global syntax recognized by ESLint.
 *
 */
const eslintGlobalModes = new Set([
  "off",
  "readonly",
  "writable",
  "true",
  "false",
]);
/**
 * Test-control methods that can prevent tests from running.
 *
 * @remarks
 * The AST scanner checks test-control calls, including literal computed
 * properties and modifiers preceding parameterized `.each` calls.
 *
 */
const prohibitedTestMethods = new Set([
  "only",
  "runIf",
  "skip",
  "skipIf",
  "todo",
]);
/**
 * Built-in Vitest test and suite entry points that support chained modifiers.
 *
 * @remarks
 * Restricts chained-member detection to recognized test APIs.
 *
 */
const testControlRoots = new Set(["describe", "it", "suite", "test"]);
/**
 * Compiler options required for strict TypeScript validation.
 *
 * @remarks
 * Base options must be true and inherited child options cannot be false.
 *
 */
const strictOptions = [
  "strict",
  "noImplicitAny",
  "strictNullChecks",
  "noUncheckedIndexedAccess",
  "exactOptionalPropertyTypes",
  "noImplicitReturns",
  "noUnusedLocals",
  "noUnusedParameters",
];
/**
 * Glob patterns allowed to exclude generated and transient output.
 *
 * @remarks
 * ESLint and duplication-analysis exclusions are compared with this set.
 *
 */
const allowedGeneratedScopes = new Set([
  "**/*.generated.*",
  "**/coverage/**",
  "**/dist/**",
  "**/node_modules/**",
  "public/mockServiceWorker.js",
]);
/**
 * Shared ESLint Flat Config path inspected for weakened rules and ignores.
 *
 * @remarks
 * Inline configuration protections are also required in this config.
 *
 */
const eslintConfigPath = "frontend/packages/eslint-config/index.js";
/**
 * Base TypeScript config path whose strict options must remain enabled.
 *
 * @remarks
 * Child project configs may inherit these settings but cannot disable them.
 *
 */
const strictTypescriptConfigPath =
  "frontend/packages/typescript-config/base.json";
/**
 * Duplication-analysis config path checked for its threshold and exclusions.
 *
 * @remarks
 * Only approved generated scopes may be excluded from this check.
 *
 */
const jscpdConfigPath = "frontend/.jscpd.json";
/**
 * Directory containing CI workflow files subject to mandatory-gate checks.
 *
 * @remarks
 * YAML workflows are scanned for bypasses and missing required commands.
 *
 */
const workflowDirectory = ".github/workflows/";
/**
 * Package script name for the repository-wide validation-integrity scanner.
 *
 * @remarks
 * This exact script must be reachable from the quality command and hooks.
 *
 */
const suppressionScriptName = "quality:no-suppressions";
/**
 * Command required by the dedicated quality-integrity package script.
 *
 * @remarks
 * Requiring the direct Node invocation prevents a success-shaped placeholder.
 *
 */
const suppressionCheckerCommand =
  "node scripts/governance/validate-quality-integrity.mjs";
/**
 * Exact ESLint command required from the root lint script.
 *
 * @remarks
 * The explicit option ensures warnings cannot be tolerated.
 *
 */
const zeroWarningLintCommand = "eslint . --max-warnings=0";
/**
 * ESLint rules whose assignments are mandatory in the shared configuration.
 *
 * @remarks
 * Documentation type and source-comment policies stay explicitly configured.
 *
 */
const requiredEslintRules = [
  "nexsignvault/no-non-documentation-comments",
  "nexsignvault/no-redundant-jsdoc-types",
];
/**
 * Knip flags required for unsuppressed analysis and actionable config hints.
 *
 * @remarks
 * Knip must ignore no suppression files and fail on stale configuration hints.
 *
 */
const knipStrictCommand =
  "knip --no-suppressions --treat-config-hints-as-errors";
/**
 * Validation commands required in quality, CI, and Git hooks.
 *
 * @remarks
 * Package scripts may compose these commands through nested pnpm scripts.
 *
 */
const mandatoryGateCommands = [
  `pnpm ${suppressionScriptName}`,
  "pnpm agents:check",
];
/**
 * Supported Vitest config basenames.
 *
 * @remarks
 * Matching files are checked for test-discovery suppression.
 *
 */
const testConfigNames = new Set([
  "vitest.config.js",
  "vitest.config.mjs",
  "vitest.config.ts",
  "vitest.config.mts",
]);
/**
 * Filesystem names reserved for automated testing strategies outside unit tests.
 *
 * @remarks
 * Historical prose is not inspected; only actual repository paths are checked.
 *
 */
const unauthorizedTestingPathSegments = new Set([
  "e2e",
  "e2e-tests",
  "integration",
  "integration-tests",
  "visual-regression",
  "visual-snapshots",
  "browser-tests",
  "browser-automation",
  "acceptance-tests",
  "playwright",
  playwrightReportDirectoryName,
  "cypress",
  testResultsDirectoryName,
  "__image_snapshots__",
  "__screenshots__",
]);
/**
 * Dependency names reserved for browser automation testing.
 *
 * @remarks
 * Browser engines used by a legitimate runtime remain governed by their actual
 * use; development dependencies and test-runner packages are always rejected.
 *
 */
/**
 * Published Playwright test-runner package identifier.
 *
 * @remarks
 * It is rejected both as a dependency and as an executed testing command.
 *
 */
const playwrightTestPackageName = "@playwright/test";
/**
 * Cypress package identifier used for dependency and command checks.
 *
 * @remarks
 * Cypress belongs to the prohibited browser-automation strategy.
 *
 */
const cypressPackageName = "cypress";
/**
 * Selenium WebDriver package identifier used by testing-strategy checks.
 *
 * @remarks
 * WebDriver automation is prohibited as an automated test strategy.
 *
 */
const seleniumWebdriverPackageName = "selenium-webdriver";
/**
 * Playwright browser-runner package name used by command and dependency
 * inspection.
 *
 * @remarks
 * The CLI name is distinct from the `@playwright/test` package identifier.
 *
 */
const playwrightPackageName = "playwright";
/**
 * Package names that identify test runners regardless of dependency section.
 *
 * @remarks
 * These packages cannot be retained as runtime dependencies under the
 * unit-test-only policy.
 *
 */
const testRunnerDependencyNames = new Set([
  playwrightTestPackageName,
  cypressPackageName,
  seleniumWebdriverPackageName,
]);
/**
 * Browser automation packages rejected when declared as development tooling.
 *
 * @remarks
 * These packages may support legitimate runtime functionality outside tests.
 *
 */
const browserAutomationDependencyNames = new Set([
  playwrightPackageName,
  "playwright-core",
  "puppeteer",
  "puppeteer-core",
]);
/**
 * Package scripts that explicitly add a non-unit test suite or runner.
 *
 * @remarks
 * Unit, watch, coverage, lint, typecheck, and build scripts remain permitted.
 *
 */
const unauthorizedTestScriptPrefixes = new Set(["test", "check", "verify"]);
/**
 * Script-name segments reserved for prohibited automated test strategies.
 *
 * @remarks
 * These names are checked only after a `test`, `check`, or `verify` prefix.
 *
 */
const unauthorizedTestSuiteNames = new Set([
  "e2e",
  "integration",
  "visual",
  "browser",
  "acceptance",
]);
/**
 * Suite-name segments rejected for CI job identities.
 *
 * @remarks
 * Browser jobs need a more specific automation/test qualifier than other
 * explicitly prohibited suite names.
 *
 */
const unauthorizedWorkflowJobSuiteNames = new Set([
  "e2e",
  "integration",
  "visual",
  "acceptance",
]);
/**
 * Test-runner names that cannot appear as package script prefixes.
 *
 * @remarks
 * The check permits other scripts whose names do not invoke these runners.
 *
 */
const unauthorizedTestRunnerScriptPrefixes = new Set([
  playwrightPackageName,
  cypressPackageName,
]);
/**
 * Commands that launch or install browser automation testing infrastructure.
 *
 * @remarks
 * The tokens are matched only in manifests, CI, hooks, and build tooling.
 *
 */
const unauthorizedTestCommandTokens = new Set([
  ...testRunnerDependencyNames,
  ...browserAutomationDependencyNames,
  "test:e2e",
  "test:integration",
  "test:visual",
  "test:browser",
  "test:acceptance",
]);
/**
 * Generated and dependency directories excluded from physical policy inventory.
 *
 * @remarks
 * Their contents are third-party, compiled, or disposable rather than
 * repository-owned testing infrastructure.
 *
 */
const testingInventoryExcludedDirectories = new Set([
  ".git",
  pnpmStoreDirectoryName,
  ".yarn",
  "node_modules",
  "dist",
  "build",
  "coverage",
  graphifyOutputDirectoryName,
  "cache",
  ...disposableOutputDirectoryNames,
  "vendor",
]);
/**
 * Glob patterns that include visible files, hidden paths, and descendants of
 * hidden directories in repository inventories.
 *
 * @remarks
 * Node filesystem glob omits dot-prefixed entries unless the pattern matches
 * them explicitly.
 *
 */
const testingInventoryGlobPatterns = ["**/*", "**/.*", "**/.*/**"];
/**
 * Approved ESLint ignore pattern for generated JavaScript and TypeScript.
 *
 * @remarks
 * It is added to the same allowlist used for generated output scopes.
 *
 */
const generatedEslintPattern = "**/*.generated.{ts,tsx,js}";
allowedGeneratedScopes.add(generatedEslintPattern);

/**
 * Recognizes package manifests throughout the frontend workspace and the
 * forbidden legacy repository-root location.
 *
 * @remarks
 * The repository-root manifest remains detectable so the workspace-boundary
 * policy can reject its reintroduction.
 *
 * @param fileName - Repository-relative path to inspect.
 *
 * @returns Whether the path is a package manifest.
 *
 */
function isPackageManifest(fileName) {
  return (
    fileName === rootPackageManifestName ||
    fileName === rootPackagePath ||
    fileName.endsWith("/package.json")
  );
}

/**
 * Selects the TypeScript parser mode from a source file extension.
 *
 * @remarks
 * JSX/TSX and JavaScript files receive matching parser kinds; remaining
 * supported source formats use the TypeScript parser.
 *
 * @param fileName - Source path whose extension determines the parser mode.
 *
 * @returns The TypeScript script kind for the file.
 *
 */
function getScriptKind(fileName) {
  const extension = extname(fileName);

  if (extension === ".tsx" || extension === ".jsx") {
    return ts.ScriptKind.TSX;
  }

  if (extension === ".js" || extension === ".mjs" || extension === ".cjs") {
    return ts.ScriptKind.JS;
  }

  return ts.ScriptKind.TS;
}

/**
 * Checks whether a filename is a TypeScript configuration JSON file.
 *
 * @remarks
 * Both the base config name and dotted variants are recognized.
 *
 * @param fileName - Path to inspect.
 *
 * @returns Whether the basename matches the TypeScript config naming pattern.
 *
 */
function isTsConfigFile(fileName) {
  const name = basename(fileName);

  return (
    name === "tsconfig.json" ||
    (name.startsWith("tsconfig.") && name.endsWith(".json"))
  );
}

/**
 * Checks whether a filename uses a supported Knip configuration name/extension.
 *
 * @remarks
 * Names beginning with `knip` or `.knip` are accepted in supported formats.
 *
 * @param fileName - Path to inspect.
 *
 * @returns Whether the file is a supported Knip config.
 *
 */
function isKnipConfigFile(fileName) {
  const name = basename(fileName);
  const supportedExtensions = new Set([
    ".json",
    ".jsonc",
    ".js",
    ".mjs",
    ".cjs",
    ".ts",
    ".mts",
    ".cts",
  ]);
  const hasKnipConfigName = name.startsWith("knip") || name.startsWith(".knip");

  return hasKnipConfigName && supportedExtensions.has(extname(name));
}

/**
 * Checks whether a file has a recognized Vitest or Playwright config basename.
 *
 * @remarks
 * The basename is compared against the repository's supported config names.
 *
 * @param fileName - Path to inspect.
 *
 * @returns Whether the path identifies a supported test-runner config.
 *
 */
function isTestConfigFile(fileName) {
  return testConfigNames.has(basename(fileName));
}

/**
 * Extracts actual comment tokens from source text.
 *
 * @remarks
 * TypeScript's scanner ignores directive-like text inside strings and templates.
 *
 * @param fileName - Filename used to select the scanner language variant.
 *
 * @param sourceText - Complete source text to scan.
 *
 * @returns Comment token positions and their original text.
 *
 */
function getCommentTokens(fileName, sourceText) {
  const extension = extname(fileName);
  const isCssFile = extension === ".css";
  const isShellFile = extension === ".sh";

  if (isCssFile) {
    return getCssCommentTokens(sourceText);
  }

  if (isShellFile) {
    return [];
  }

  const isJsxFile = /\.(?:jsx|tsx)$/i.test(fileName);
  const parsedSource = parser.parseForESLint(sourceText, {
    ecmaVersion: "latest",
    ecmaFeatures: { jsx: isJsxFile },
    filePath: fileName,
    loc: true,
    range: true,
    sourceType: extension === ".cjs" ? "commonjs" : "module",
  });

  return parsedSource.ast.comments.map((comment) => ({
    column: comment.range[0],
    text: sourceText.slice(comment.range[0], comment.range[1]),
  }));
}

/**
 * Skips a CSS quoted string, including escaped characters.
 *
 * @remarks
 * Returning the position after the closing quote resumes token scanning.
 *
 * @param sourceText - Complete CSS source contents.
 *
 * @param start - Position of the opening quote.
 *
 * @param quote - Quote character that opened the string.
 *
 * @returns Position immediately after the string or at end-of-file.
 *
 */
function skipCssQuotedString(sourceText, start, quote) {
  let index = start + 1;

  while (index < sourceText.length) {
    const currentCharacter = sourceText[index];
    const isEscape = currentCharacter === "\\";
    const isClosingQuote = currentCharacter === quote;

    if (isEscape) {
      index += 2;
      continue;
    }

    if (isClosingQuote) {
      return index + 1;
    }

    index += 1;
  }

  return index;
}

/**
 * Extracts actual CSS comments while ignoring comment-like text in strings.
 *
 * @remarks
 * Quoted strings and escaped quote characters are skipped before matching
 * block-comment delimiters.
 *
 * @param sourceText - Complete CSS source contents.
 *
 * @returns Comment positions and their original text.
 *
 */
function getCssCommentTokens(sourceText) {
  const comments = [];
  let index = 0;

  while (index < sourceText.length) {
    const currentCharacter = sourceText[index];
    const isQuote = currentCharacter === '"' || currentCharacter === "'";

    if (isQuote) {
      index = skipCssQuotedString(sourceText, index, currentCharacter);
      continue;
    }

    const startsComment = sourceText.startsWith(cssCommentStart, index);

    if (!startsComment) {
      index += 1;
      continue;
    }

    const commentEnd = sourceText.indexOf(
      cssCommentEnd,
      index + cssCommentStart.length,
    );
    const isUnclosedComment = commentEnd < 0;
    const end = isUnclosedComment
      ? sourceText.length
      : commentEnd + cssCommentEnd.length;

    comments.push({
      column: index,
      text: sourceText.slice(index, end),
    });
    index = end;
  }

  return comments;
}

/**
 * Normalizes lines from a language-aware source comment token.
 *
 * @remarks
 * Comment delimiters and decorative JSDoc prefixes are removed before policy
 * patterns are evaluated.
 *
 * @param comment - Source comment token.
 *
 * @returns Trimmed, non-empty comment lines.
 *
 */
function getNormalizedCommentLines(comment) {
  return comment
    .replace(/^\/\//, "")
    .replace(/^\/\*/, "")
    .replace(/\*\/$/, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*?\s*/, "").trim())
    .filter(Boolean);
}

/**
 * Checks whether a comment line is a valid ESLint global declaration.
 *
 * @remarks
 * Global identifiers and optional modes are validated to avoid matching prose.
 *
 * @param line - Normalized comment line.
 *
 * @returns Whether the line declares ESLint globals.
 *
 */
function isEslintGlobalDirective(line) {
  const [directive, ...declarationParts] = line.split(/\s+/);
  const isGlobalDirective = ["global", "exported"].includes(
    directive?.toLowerCase() ?? "",
  );

  if (!isGlobalDirective) {
    return false;
  }

  const declaration = declarationParts.join(" ");
  const [names = "", mode = ""] = declaration
    .split(":")
    .map((part) => part.trim());
  const namesAreValid = names
    .split(",")
    .every((name) => /^[a-z_$]\w*$/i.test(name));
  const modeIsValid =
    mode.length === 0 || eslintGlobalModes.has(mode.toLowerCase());

  return namesAreValid && modeIsValid;
}

/**
 * Finds prohibited ESLint configuration directives in normalized comment lines.
 *
 * @remarks
 * The matching line is returned for a precise compliance diagnostic.
 *
 * @param commentLines - Trimmed source comment lines.
 *
 * @returns The prohibited directive line, or undefined when none is present.
 *
 */
function getProhibitedEslintDirective(commentLines) {
  return commentLines.find((line) => {
    const matchesStandardDirective = prohibitedEslintDirectivePatterns.some(
      (pattern) => pattern.test(line),
    );
    const matchesGlobalDirective = isEslintGlobalDirective(line);

    return matchesStandardDirective || matchesGlobalDirective;
  });
}

/**
 * Finds comment-policy violations for one parsed source comment.
 *
 * @remarks
 * Documentation comments remain allowed, but all comment forms are checked for
 * validation-suppression directives.
 *
 * @param fileName - Source path included in findings.
 *
 * @param sourceFile - Parsed TypeScript source used for line locations.
 *
 * @param comment - Comment token extracted by the language parser.
 *
 * @returns Findings for the comment.
 *
 */
function inspectSourceComment(fileName, sourceFile, comment) {
  const position = sourceFile.getLineAndCharacterOfPosition(comment.column);
  const line = position.line + 1;
  const isDocumentationComment = comment.text.startsWith("/**");
  const commentLines = getNormalizedCommentLines(comment.text);
  const findings = [];

  if (!isDocumentationComment) {
    findings.push({
      fileName,
      line,
      message: nonDocumentationCommentMessage,
    });
  }

  const eslintDirective = getProhibitedEslintDirective(commentLines);

  if (eslintDirective !== undefined) {
    findings.push({
      fileName,
      line,
      message: `ESLint suppression directive: ${eslintDirective}`,
    });
  }

  const pattern = prohibitedCommentPatterns.find(({ pattern: itemPattern }) =>
    commentLines.some((commentLine) => itemPattern.test(commentLine)),
  );

  if (pattern !== undefined) {
    findings.push({
      fileName,
      line,
      message: pattern.name,
    });
  }

  return findings;
}

/**
 * Checks shell comment lines for the documentation-only policy.
 *
 * @remarks
 * A shebang is not treated as a comment; other shell comment lines are
 * prohibited and checked for validation suppressions.
 *
 * @param fileName - Shell path included in findings.
 *
 * @param sourceText - Complete shell source contents.
 *
 * @returns Findings from actual shell comment lines.
 *
 */
function inspectShellComments(fileName, sourceText) {
  const lines = sourceText.split(/\r?\n/);
  const findings = [];

  for (const [index, line] of lines.entries()) {
    const isShellComment = /^\s*#(?!!).*/.test(line);

    if (!isShellComment) {
      continue;
    }

    const lineNumber = index + 1;
    const commentText = line.replace(/^\s*#\s?/, "");
    const eslintDirective = getProhibitedEslintDirective([commentText]);
    const pattern = prohibitedCommentPatterns.find(({ pattern: itemPattern }) =>
      itemPattern.test(commentText),
    );

    findings.push({
      fileName,
      line: lineNumber,
      message: nonDocumentationCommentMessage,
    });

    if (eslintDirective !== undefined) {
      findings.push({
        fileName,
        line: lineNumber,
        message: `ESLint suppression directive: ${eslintDirective}`,
      });
    }

    if (pattern !== undefined) {
      findings.push({
        fileName,
        line: lineNumber,
        message: pattern.name,
      });
    }
  }

  return findings;
}

/**
 * Finds prohibited comments and validation-suppression directives in a source file.
 *
 * @remarks
 * JavaScript and TypeScript use their parser's comment tokens; CSS and shell
 * use language-specific tokenization to avoid matching string contents.
 *
 * @param fileName - Source path included in findings.
 *
 * @param sourceText - Complete source contents.
 *
 * @returns Findings for non-documentation comments and active suppressions.
 *
 */
function inspectComments(fileName, sourceText) {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    false,
    getScriptKind(fileName),
  );
  const commentFindings = getCommentTokens(fileName, sourceText).flatMap(
    (comment) => inspectSourceComment(fileName, sourceFile, comment),
  );
  const shellFindings =
    extname(fileName) === ".sh"
      ? inspectShellComments(fileName, sourceText)
      : [];

  return [...commentFindings, ...shellFindings];
}

/**
 * Reads a supported property name from a TypeScript AST member.
 *
 * @remarks
 * Identifier, string, and numeric names are returned; computed names are ignored.
 *
 * @param property - AST member whose name should be read.
 *
 * @returns The static property name, or undefined when it is unsupported.
 *
 */
function getPropertyName(property) {
  if (
    ts.isPropertyAssignment(property) ||
    ts.isMethodDeclaration(property) ||
    ts.isPropertySignature(property)
  ) {
    const name = property.name;

    if (
      ts.isIdentifier(name) ||
      ts.isStringLiteral(name) ||
      ts.isNumericLiteral(name)
    ) {
      return name.text;
    }
  }

  return undefined;
}

/**
 * Finds a named property in an object literal expression.
 *
 * @remarks
 * Non-object expressions and absent properties produce undefined.
 *
 * @param object - AST expression to inspect.
 *
 * @param propertyName - Static property name to find.
 *
 * @returns The matching property assignment, or undefined.
 *
 */
function getObjectProperty(object, propertyName) {
  if (!ts.isObjectLiteralExpression(object)) {
    return undefined;
  }

  return object.properties.find(
    (property) => getPropertyName(property) === propertyName,
  );
}

/**
 * Reads the initializer of a named property assignment.
 *
 * @remarks
 * Missing properties and non-assignment members produce undefined.
 *
 * @param object - AST expression containing the property.
 *
 * @param propertyName - Static property name to read.
 *
 * @returns The property initializer, or undefined when it is unavailable.
 *
 */
function getPropertyValue(object, propertyName) {
  const property = getObjectProperty(object, propertyName);

  return property !== undefined && ts.isPropertyAssignment(property)
    ? property.initializer
    : undefined;
}

/**
 * Converts a supported literal AST node into its JavaScript value.
 *
 * @remarks
 * Strings, booleans, and numbers are recognized; other expressions are ignored.
 *
 * @param node - AST node to inspect.
 *
 * @returns The primitive literal value, or undefined for unsupported nodes.
 *
 */
function getLiteralValue(node) {
  if (node === undefined) {
    return undefined;
  }

  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }

  if (node.kind === ts.SyntaxKind.TrueKeyword) {
    return true;
  }

  if (node.kind === ts.SyntaxKind.FalseKeyword) {
    return false;
  }

  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }

  return undefined;
}

/**
 * Checks whether a source path identifies test code.
 *
 * @remarks
 * Test/spec filename suffixes and tests/e2e directory segments are recognized.
 *
 * @param fileName - Source path to inspect.
 *
 * @returns Whether the path is classified as a test source.
 *
 */
function isTestSource(fileName) {
  return /(?:\.test|\.spec)\.[cm]?[jt]sx?$|\/(?:tests?|e2e)\//i.test(fileName);
}

/**
 * Removes grouping around an expression before inspecting its syntax.
 *
 * @remarks
 * Grouping does not change the underlying member or literal being inspected.
 *
 * @param expression - AST expression that may have grouping parentheses.
 *
 * @returns The innermost expression without grouping parentheses.
 *
 */
function unwrapParentheses(expression) {
  let current = expression;
  while (ts.isParenthesizedExpression(current)) {
    current = current.expression;
  }
  return current;
}

/**
 * Extracts a property name from a member expression when statically known.
 *
 * @remarks
 * Identifier-based computed expressions are not treated as literal names.
 *
 * @param member - Property or element access from a call chain.
 *
 * @returns Its property name, or undefined for a dynamic element expression.
 *
 */
function getMemberName(member) {
  if (ts.isPropertyAccessExpression(member)) {
    return member.name.text;
  }
  if (member.argumentExpression === undefined) {
    return undefined;
  }
  const argument = unwrapParentheses(member.argumentExpression);
  return ts.isStringLiteralLike(argument) ? argument.text : undefined;
}

/**
 * Identifies whether a member chain starts from a recognized Vitest API.
 *
 * @remarks
 * Unrelated objects with similarly named nested properties are not test APIs.
 *
 * @param expression - Object expression of a chained member.
 *
 * @returns Whether the innermost object is a built-in test or suite name.
 *
 */
function hasTestControlRoot(expression) {
  let root = unwrapParentheses(expression);
  while (
    ts.isPropertyAccessExpression(root) ||
    ts.isElementAccessExpression(root)
  ) {
    root = unwrapParentheses(root.expression);
  }
  return ts.isIdentifier(root) && testControlRoots.has(root.text);
}

/**
 * Finds a prohibited test method within a callable member chain.
 *
 * @remarks
 * Preserve existing direct-call checks while restricting newly detected
 * chained modifiers to recognized Vitest roots.
 *
 * @param expression - AST expression used as a call target.
 *
 * @returns The prohibited method, or undefined when the call is allowed.
 *
 */
function getProhibitedTestMethod(expression) {
  let member = unwrapParentheses(expression);
  let isDirectMember = true;
  while (
    ts.isPropertyAccessExpression(member) ||
    ts.isElementAccessExpression(member)
  ) {
    const candidate = getMemberName(member);
    if (
      candidate !== undefined &&
      prohibitedTestMethods.has(candidate) &&
      (isDirectMember || hasTestControlRoot(member.expression))
    ) {
      return candidate;
    }
    member = unwrapParentheses(member.expression);
    isDirectMember = false;
  }
  return undefined;
}

/**
 * Detects prohibited test-control calls in a test source file.
 *
 * @remarks
 * Only AST property and literal element calls are reported, avoiding strings
 * and capability wiring.
 *
 * @param fileName - Source path included in findings.
 *
 * @param sourceText - Complete source contents.
 *
 * @returns Findings for prohibited test-control methods.
 *
 */
function inspectTestCalls(fileName, sourceText) {
  if (!isTestSource(fileName)) {
    return [];
  }

  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(fileName),
  );
  const findings = [];

  /**
   * Recursively finds calls to prohibited test-control methods.
   *
   * @remarks
   * Each match is recorded with its source line.
   *
   * @param node - AST node to inspect.
   *
   * @returns {void} Nothing; matches are appended to the enclosing findings.
   *
   * @sideEffects Appends prohibited calls to the findings collection.
   *
   */
  function visit(node) {
    if (!ts.isCallExpression(node)) {
      ts.forEachChild(node, visit);
      return;
    }

    const method = getProhibitedTestMethod(node.expression);
    const isBannedCall = method !== undefined;

    if (isBannedCall) {
      const position = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(),
      );
      findings.push({
        fileName,
        line: position.line + 1,
        message: `Prohibited test control method: ${method}`,
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return findings;
}

/**
 * Recursively finds Knip options that suppress unused-code analysis.
 *
 * @remarks
 * The scan reports banned keys at every nested object and array depth.
 *
 * @param value - Current configuration value to inspect.
 *
 * @param fileName - Configuration path included in findings.
 *
 * @param findings - Mutable collection receiving suppression findings.
 *
 * @param propertyPath - Property path leading to the current value.
 *
 * @returns {void} Nothing; findings are appended to the supplied collection.
 *
 * @sideEffects Appends prohibited Knip options to `findings`.
 *
 */
function inspectKnipConfig(value, fileName, findings, propertyPath = []) {
  if (Array.isArray(value)) {
    for (const item of value) {
      inspectKnipConfig(item, fileName, findings, propertyPath);
    }

    return;
  }

  if (value === null || typeof value !== "object") {
    return;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    const nextPath = [...propertyPath, key];

    if (bannedKnipKeys.has(key) || key.startsWith("ignore")) {
      findings.push({
        fileName,
        line: 1,
        message: `Knip suppression configuration: ${nextPath.join(".")}`,
      });
    }

    inspectKnipConfig(nestedValue, fileName, findings, nextPath);
  }
}

/**
 * Validates required strict TypeScript compiler options.
 *
 * @remarks
 * Base options must be explicitly enabled and children cannot turn them off.
 *
 * @param fileName - TypeScript config path included in findings.
 *
 * @param compilerOptions - Parsed compiler options to validate.
 *
 * @param isBaseConfig - Whether this is the shared strict base config.
 *
 * @returns Findings for disabled strict options or library checking.
 *
 */
function inspectCompilerOptions(fileName, compilerOptions, isBaseConfig) {
  const findings = [];
  const invalidOptions = strictOptions.filter((option) =>
    isBaseConfig
      ? compilerOptions[option] !== true
      : compilerOptions[option] === false,
  );

  for (const option of invalidOptions) {
    findings.push({
      fileName,
      line: 1,
      message: `Required TypeScript strict option must remain enabled: ${option}`,
    });
  }

  const invalidLibChecking =
    compilerOptions.skipLibCheck === true ||
    (isBaseConfig && compilerOptions.skipLibCheck !== false);

  if (invalidLibChecking) {
    findings.push({
      fileName,
      line: 1,
      message: "skipLibCheck must remain false.",
    });
  }

  return findings;
}

/**
 * Inspects a TypeScript config for weakened compiler settings and omissions.
 *
 * @remarks
 * Handwritten source and test project inclusion are protected from exclusions.
 *
 * @param fileName - Config path included in findings.
 *
 * @param sourceText - Complete JSON config contents.
 *
 * @returns Findings for invalid, weakened, or overly narrow config settings.
 *
 */
function inspectTypeScriptConfig(fileName, sourceText) {
  const parsedConfig = ts.parseConfigFileTextToJson(fileName, sourceText);
  const config = parsedConfig.config ?? {};

  if (parsedConfig.error !== undefined) {
    return [{ fileName, line: 1, message: "Invalid TypeScript config JSON." }];
  }

  const isBaseConfig = fileName === strictTypescriptConfigPath;
  const compilerOptions = config.compilerOptions ?? {};
  const findings = inspectCompilerOptions(
    fileName,
    compilerOptions,
    isBaseConfig,
  );
  const excludes = Array.isArray(config.exclude) ? config.exclude : [];
  const excludedHandwrittenSource = excludes.some((pattern) =>
    /(?:src|tests?|apps|packages|scripts)/i.test(pattern),
  );
  const includes = Array.isArray(config.include) ? config.include : [];
  const isTestProject = basename(fileName) === "tsconfig.test.json";
  const omitsTests =
    isTestProject && !includes.some((pattern) => /tests?/i.test(pattern));

  if (excludedHandwrittenSource || omitsTests) {
    findings.push({
      fileName,
      line: 1,
      message: "TypeScript config excludes handwritten source or tests.",
    });
  }

  return findings;
}

/**
 * Collects linter options, rule maps, and ignore arrays from Flat Config AST.
 *
 * @remarks
 * Nested config objects are traversed because shared configs compose arrays.
 *
 * @param sourceFile - Parsed ESLint configuration source.
 *
 * @returns The discovered linter options and rule/ignore collections.
 *
 */
function collectFlatConfigObjects(sourceFile) {
  const configObjects = { linterOptions: undefined, rules: [], ignores: [] };
  /**
   * Recursively records relevant properties from configuration objects.
   *
   * @remarks
   * The visitor retains each discovered rules and ignores object.
   *
   * @param node - AST node to inspect.
   *
   * @returns {void} Nothing; matching config values are stored in the enclosing object.
   *
   * @sideEffects Updates `configObjects` with discovered config values.
   *
   */
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const linterOptionsValue = getPropertyValue(node, "linterOptions");

      if (linterOptionsValue !== undefined) {
        configObjects.linterOptions = linterOptionsValue;
      }

      const rulesValue = getPropertyValue(node, "rules");
      if (
        rulesValue !== undefined &&
        ts.isObjectLiteralExpression(rulesValue)
      ) {
        configObjects.rules.push(rulesValue);
      }

      const ignoresValue = getPropertyValue(node, "ignores");
      if (
        ignoresValue !== undefined &&
        ts.isArrayLiteralExpression(ignoresValue)
      ) {
        configObjects.ignores.push(ignoresValue);
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return configObjects;
}

/**
 * Checks required ESLint protections against inline config directives.
 *
 * @remarks
 * Each required option must equal its exact expected literal value.
 *
 * @param fileName - ESLint config path included in findings.
 *
 * @param linterOptions - AST object containing the configured linter options.
 *
 * @returns Findings for missing or weakened required options.
 *
 */
function inspectRequiredLinterOptions(fileName, linterOptions) {
  const requiredLinterOptions = [
    ["noInlineConfig", true],
    ["reportUnusedDisableDirectives", "error"],
    ["reportUnusedInlineConfigs", "error"],
  ];
  const findings = [];

  for (const [name, expected] of requiredLinterOptions) {
    const actual = getLiteralValue(getPropertyValue(linterOptions, name));

    if (actual !== expected) {
      findings.push({
        fileName,
        line: 1,
        message: `Required ESLint linter option is missing or weakened: ${name}`,
      });
    }
  }

  return findings;
}

/**
 * Detects an ESLint rule configured below error severity.
 *
 * @remarks
 * Direct severities and the first element of severity arrays are recognized;
 * every configured rule must retain error severity.
 *
 * @param fileName - ESLint config path included in findings.
 *
 * @param sourceFile - Parsed config used to locate the rule's source line.
 *
 * @param rule - Rule property assignment to inspect.
 *
 * @returns A finding for reduced severity, or an empty array.
 *
 */
function inspectRuleSeverity(fileName, sourceFile, rule) {
  if (!ts.isPropertyAssignment(rule)) {
    return [];
  }

  const value = rule.initializer;
  const severityNode = ts.isArrayLiteralExpression(value)
    ? value.elements[0]
    : value;
  const severity = getLiteralValue(severityNode);
  const isReducedSeverity =
    severity === "off" ||
    severity === "warn" ||
    severity === 0 ||
    severity === 1;
  if (!isReducedSeverity) {
    return [];
  }

  const position = sourceFile.getLineAndCharacterOfPosition(rule.getStart());
  return [
    {
      fileName,
      line: position.line + 1,
      message: `ESLint rule severity must be error: ${getPropertyName(rule)}`,
    },
  ];
}

/**
 * Checks every discovered Flat Config rule assignment for reduced severity.
 *
 * @remarks
 * Each invalid rule is reported at its source location.
 *
 * @param fileName - ESLint config path included in findings.
 *
 * @param sourceFile - Parsed config used to locate rule assignments.
 *
 * @param ruleSets - Rule object expressions found in the config.
 *
 * @returns Findings for rules configured below error severity.
 *
 */
function inspectRuleSets(fileName, sourceFile, ruleSets) {
  const findings = [];

  for (const rules of ruleSets) {
    for (const rule of rules.properties) {
      findings.push(...inspectRuleSeverity(fileName, sourceFile, rule));
    }
  }

  return findings;
}

/**
 * Ensures the mandatory JSDoc rules have explicit Flat Config assignments.
 *
 * @remarks
 * Reduced severities are reported separately by `inspectRuleSets`.
 *
 * @param fileName - ESLint config path included in findings.
 *
 * @param ruleSets - Rule object expressions found in the config.
 *
 * @returns Findings for required rule assignments that are absent.
 *
 */
function inspectRequiredRuleAssignments(fileName, ruleSets) {
  const configuredRules = new Set(
    ruleSets.flatMap((rules) =>
      rules.properties.map((rule) => getPropertyName(rule)),
    ),
  );
  const missingRules = requiredEslintRules.filter(
    (ruleName) => !configuredRules.has(ruleName),
  );

  return missingRules.map((ruleName) => ({
    fileName,
    line: 1,
    message: `Required ESLint rule assignment is missing: ${ruleName}`,
  }));
}

/**
 * Rejects ESLint ignore patterns outside approved generated-file scopes.
 *
 * @remarks
 * Every item in each discovered ignore array must be an approved literal.
 *
 * @param fileName - ESLint config path included in findings.
 *
 * @param ignoreArrays - Ignore arrays found in the config.
 *
 * @returns Findings for unapproved ignore patterns.
 *
 */
function inspectGeneratedIgnorePatterns(fileName, ignoreArrays) {
  const findings = [];

  for (const ignoreArray of ignoreArrays) {
    for (const patternNode of ignoreArray.elements) {
      const pattern = getLiteralValue(patternNode);

      if (!allowedGeneratedScopes.has(pattern)) {
        findings.push({
          fileName,
          line: 1,
          message: `ESLint ignores an unapproved scope: ${String(pattern)}`,
        });
      }
    }
  }

  return findings;
}

/**
 * Parses a Flat Config file and checks its required integrity properties.
 *
 * @remarks
 * Required linter options, rule severities, and ignore scopes are inspected.
 *
 * @param fileName - ESLint config path.
 *
 * @param sourceText - Complete configuration source.
 *
 * @returns Combined findings from the Flat Config checks.
 *
 */
function inspectFlatEslintConfig(fileName, sourceText) {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const configObjects = collectFlatConfigObjects(sourceFile);

  return [
    ...inspectRequiredLinterOptions(fileName, configObjects.linterOptions),
    ...inspectRuleSets(fileName, sourceFile, configObjects.rules),
    ...inspectRequiredRuleAssignments(fileName, configObjects.rules),
    ...inspectGeneratedIgnorePatterns(fileName, configObjects.ignores),
  ];
}

/**
 * Checks a test-runner config for test-discovery and retry suppression.
 *
 * @remarks
 * Vitest discovery and Playwright retry/exclusion properties are both inspected.
 *
 * @param fileName - Test config path included in findings.
 *
 * @param sourceText - Complete configuration source.
 *
 * @returns Findings for suppressed discovery or active retries.
 *
 */
function inspectTestConfig(fileName, sourceText) {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(fileName),
  );
  const testObject = findVitestTestObject(sourceFile);
  const findings = [];

  if (fileName.includes("vitest.config") && testObject !== undefined) {
    findings.push(...inspectVitestDiscovery(fileName, testObject));
  }

  return findings;
}

/**
 * Finds the object-valued `test` property in a Vitest config.
 *
 * @remarks
 * Object literals are traversed recursively; the last matching object is kept.
 *
 * @param sourceFile - Parsed test config source.
 *
 * @returns The test options object, or undefined when absent.
 *
 */
function findVitestTestObject(sourceFile) {
  let testObject;

  /**
   * Searches object literals for the Vitest test options object.
   *
   * @remarks
   * Matching object-valued `test` properties update the enclosing variable.
   *
   * @param node - AST node to inspect.
   *
   * @returns {void} Nothing; the matched object is stored in `testObject`.
   *
   * @sideEffects Updates the enclosing `testObject` variable.
   *
   */
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const testValue = getPropertyValue(node, "test");

      if (testValue !== undefined && ts.isObjectLiteralExpression(testValue)) {
        testObject = testValue;
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return testObject;
}

/**
 * Requires Vitest to retain explicit test discovery without exclusions.
 *
 * @remarks
 * A non-empty include array is accepted when no exclude property is configured.
 *
 * @param fileName - Vitest config path included in findings.
 *
 * @param testObject - Parsed Vitest options object.
 *
 * @returns A finding when explicit discovery is missing or exclusions are set.
 *
 */
function inspectVitestDiscovery(fileName, testObject) {
  const include = getPropertyValue(testObject, "include");
  const exclude = getPropertyValue(testObject, "exclude");
  const hasTestIncludes =
    include !== undefined &&
    ts.isArrayLiteralExpression(include) &&
    include.elements.length > 0;

  if (hasTestIncludes && exclude === undefined) {
    return [];
  }

  return [
    {
      fileName,
      line: 1,
      message: "Vitest must retain explicit discovery without test exclusions.",
    },
  ];
}

/**
 * Verifies dependency-cruiser rules retain error severity.
 *
 * @remarks
 * Every `severity` property in the configuration AST is inspected.
 *
 * @param fileName - Dependency-cruiser config path included in findings.
 *
 * @param sourceText - Complete configuration source.
 *
 * @returns Findings for rules configured below error severity.
 *
 */
function inspectDependencyCruiser(fileName, sourceText) {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const findings = [];

  /**
   * Recursively finds severity properties in the configuration AST.
   *
   * @remarks
   * Each severity must be the literal string `error`.
   *
   * @param node - AST node to inspect.
   *
   * @returns {void} Nothing; severity findings are appended to the enclosing array.
   *
   * @sideEffects Appends invalid severities to `findings`.
   *
   */
  function visit(node) {
    if (ts.isPropertyAssignment(node)) {
      const isSeverity = getPropertyName(node) === "severity";
      const severity = getLiteralValue(node.initializer);

      if (isSeverity && severity !== "error") {
        const position = sourceFile.getLineAndCharacterOfPosition(
          node.getStart(),
        );
        findings.push({
          fileName,
          line: position.line + 1,
          message: `Dependency-cruiser severity must remain error: ${String(severity)}`,
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return findings;
}

/**
 * Checks the duplication threshold and allowed exclusion patterns.
 *
 * @remarks
 * Handwritten source cannot be omitted from duplication analysis.
 *
 * @param fileName - Path of the jscpd config included in findings.
 *
 * @param sourceText - Complete JSON config contents.
 *
 * @returns Findings for a nonzero threshold or unapproved exclusions.
 *
 * @throws {SyntaxError} When the config is invalid JSON.
 *
 */
function inspectJscpdConfig(fileName, sourceText) {
  const config = JSON.parse(sourceText);
  const findings = [];

  if (config.threshold !== 0) {
    findings.push({
      fileName,
      line: 1,
      message: "Duplication threshold must remain zero.",
    });
  }

  for (const pattern of config.ignore ?? []) {
    if (!allowedGeneratedScopes.has(pattern)) {
      findings.push({
        fileName,
        line: 1,
        message: `Duplication analysis excludes an unapproved scope: ${pattern}`,
      });
    }
  }

  return findings;
}

/**
 * Checks one YAML entry for validation bypasses and records run commands.
 *
 * @remarks
 * CI steps that continue after failure or swallow validation are prohibited.
 *
 * @param key - YAML property name being inspected.
 *
 * @param value - Value associated with the property.
 *
 * @param fileName - Workflow path included in findings.
 *
 * @param findings - Mutable collection receiving policy violations.
 *
 * @param commands - Mutable collection receiving workflow run commands.
 *
 * @returns {void} Nothing; findings and commands are appended to their collections.
 *
 * @sideEffects Updates the supplied findings and command collections.
 *
 */
function inspectYamlEntry(key, value, fileName, findings, commands) {
  if (key === "continue-on-error" && value === true) {
    findings.push({
      fileName,
      line: 1,
      message: "CI must not continue after a mandatory validation failure.",
    });
  }

  if (key === "run" && typeof value === "string") {
    commands.push(value);

    if (hasValidationBypass(value)) {
      findings.push({
        fileName,
        line: 1,
        message: "CI command bypasses or swallows mandatory validation.",
      });
    }
  }
}

/**
 * Recursively inspects parsed YAML objects and arrays.
 *
 * @remarks
 * Every key/value pair is checked for CI bypasses and command declarations.
 *
 * @param value - Current YAML value to inspect.
 *
 * @param fileName - Workflow path included in findings.
 *
 * @param findings - Mutable collection receiving policy violations.
 *
 * @param commands - Mutable collection receiving workflow run commands.
 *
 * @returns {void} Nothing; nested entries are inspected recursively.
 *
 * @sideEffects Updates the supplied findings and command collections.
 *
 */
function visitYaml(value, fileName, findings, commands) {
  if (Array.isArray(value)) {
    for (const item of value) {
      visitYaml(item, fileName, findings, commands);
    }

    return;
  }

  const isYamlObject = value !== null && typeof value === "object";

  if (!isYamlObject) {
    return;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    inspectYamlEntry(key, nestedValue, fileName, findings, commands);
    visitYaml(nestedValue, fileName, findings, commands);
  }
}

/**
 * Inspects JavaScript/TypeScript Knip configs for ignore properties.
 *
 * @remarks
 * JSON configs use recursive object checks; source configs use the TypeScript AST.
 *
 * @param fileName - Knip config path included in findings.
 *
 * @param content - Complete config contents.
 *
 * @returns Findings for Knip options that suppress unused-code analysis.
 *
 * @throws {SyntaxError} When a JSON Knip config is invalid.
 *
 */
function inspectKnipSource(fileName, content) {
  const findings = [];
  const isJson = extname(fileName) === ".json";

  if (isJson) {
    inspectKnipConfig(JSON.parse(content), fileName, findings);
    return findings;
  }

  const sourceFile = ts.createSourceFile(
    fileName,
    content,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(fileName),
  );

  /**
   * Recursively finds Knip suppression properties in source config objects.
   *
   * @remarks
   * Any property name beginning with `ignore` is prohibited.
   *
   * @param node - AST node to inspect.
   *
   * @returns {void} Nothing; findings are appended to the enclosing array.
   *
   * @sideEffects Appends matching Knip properties to `findings`.
   *
   */
  function visit(node) {
    const propertyName = ts.isPropertyAssignment(node)
      ? getPropertyName(node)
      : undefined;
    const isKnipSuppression = propertyName?.startsWith("ignore") ?? false;

    if (isKnipSuppression) {
      findings.push({
        fileName,
        line: 1,
        message: `Knip suppression configuration: ${propertyName}`,
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return findings;
}

/**
 * Checks command text for known validation-bypass patterns.
 *
 * @remarks
 * Ignored failures, Git verification bypasses, and quiet ESLint are rejected.
 *
 * @param command - Shell command text to inspect.
 *
 * @returns Whether the command bypasses or swallows a mandatory check.
 *
 */
function hasValidationBypass(command) {
  return (
    typeof command === "string" &&
    (/\|\|\s*true\b|--no-verify\b/.test(command) ||
      /eslint\b[^&|]*--quiet\b/.test(command))
  );
}

/**
 * Checks package scripts and Knip settings for validation bypasses.
 *
 * @remarks
 * Every package script is inspected, alongside any inline Knip configuration.
 *
 * @param fileName - Package manifest path included in findings.
 *
 * @param content - Complete JSON manifest content.
 *
 * @returns Findings for suppression options or bypassing scripts.
 *
 * @throws {SyntaxError} When the manifest is invalid JSON.
 *
 */
function inspectPackageManifest(fileName, content) {
  const packageData = JSON.parse(content);
  const findings = [];
  const packageScripts = packageData.scripts ?? {};

  if (packageData.knip !== undefined) {
    inspectKnipConfig(packageData.knip, fileName, findings, ["knip"]);
  }

  for (const [scriptName, command] of Object.entries(packageScripts)) {
    if (hasValidationBypass(command)) {
      findings.push({
        fileName,
        line: 1,
        message: `Package script bypasses validation: ${scriptName}`,
      });
    }
  }

  return findings;
}

/**
 * Checks a workflow for validation bypasses and quality workflows for gates.
 *
 * @remarks
 * Parsed YAML commands are traversed recursively; named quality workflows must
 * run all mandatory checks.
 *
 * @param fileName - Workflow path included in findings.
 *
 * @param content - Complete YAML workflow contents.
 *
 * @param packageScripts - Root package scripts used to resolve nested checks.
 *
 * @returns Findings for bypasses or missing mandatory commands.
 *
 * @throws {Error} When YAML parsing fails.
 *
 */
function inspectWorkflow(fileName, content, packageScripts = {}) {
  const findings = [];
  const commands = [];
  const workflow = parseYaml(content);
  visitYaml(workflow, fileName, findings, commands);
  const workflowName =
    typeof workflow.name === "string" ? workflow.name.toLowerCase() : "";
  const isQualityWorkflow =
    fileName.toLowerCase().includes("quality") ||
    workflowName.includes("quality");

  if (isQualityWorkflow) {
    for (const command of mandatoryGateCommands) {
      const commandIsPresent = commands.some((entry) =>
        commandIncludesRequiredGate(entry, packageScripts, command),
      );

      if (!commandIsPresent) {
        findings.push({
          fileName,
          line: 1,
          message: `CI workflow is missing mandatory check: ${command}`,
        });
      }
    }
  }

  return findings;
}

/**
 * Collects repository-owned files and paths relevant to unit-test governance.
 *
 * @remarks
 * Physical traversal includes hidden and ignored repository files while
 * excluding dependencies and generated output.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @param indexedFiles - Files already read by the standard integrity checker.
 *
 * @returns File contents for policy inspection and every physical repository path.
 *
 * @throws {Error} When a relevant repository file cannot be read.
 *
 */
function listTestingStrategyInventory(rootDirectory, indexedFiles) {
  const contentByPath = new Map(
    indexedFiles.map(({ fileName, content }) => [fileName, content]),
  );
  const repositoryPaths = new Set(contentByPath.keys());
  const resolvedRootDirectory = resolve(rootDirectory);
  const entriesByPath = new Map(
    testingInventoryGlobPatterns
      .flatMap((pattern) =>
        globSync(pattern, {
          cwd: resolvedRootDirectory,
          withFileTypes: true,
          exclude: (entry) =>
            entry.isDirectory() &&
            testingInventoryExcludedDirectories.has(entry.name),
        }),
      )
      .map((entry) => [resolve(entry.parentPath, entry.name), entry]),
  );

  for (const [absolutePath, entry] of entriesByPath) {
    const fileName = relative(resolvedRootDirectory, absolutePath);
    repositoryPaths.add(fileName);

    if (!entry.isFile() || contentByPath.has(fileName)) {
      continue;
    }

    const isRelevantFile =
      sourceExtensions.has(extname(fileName)) ||
      isPackageManifest(fileName) ||
      basename(fileName) === frontendWorkspaceLockfileName ||
      extname(fileName) === ".json" ||
      extname(fileName) === ".yaml" ||
      extname(fileName) === ".yml" ||
      basename(fileName) === "Makefile" ||
      basename(fileName) === gitIgnoreFileName ||
      basename(fileName) === prettierIgnoreFileName ||
      fileName.startsWith(".husky/") ||
      basename(fileName).startsWith("Dockerfile") ||
      basename(fileName).startsWith(dockerComposeFilePrefix);

    if (!isRelevantFile) {
      continue;
    }

    const content = ts.sys.readFile(absolutePath);
    const isContentUnavailable = content === undefined;

    if (isContentUnavailable) {
      throw new Error(`Could not read repository file: ${fileName}`);
    }

    contentByPath.set(fileName, content);
  }

  return {
    files: Array.from(contentByPath, ([fileName, content]) => ({
      fileName,
      content,
    })),
    paths: Array.from(repositoryPaths),
  };
}

/**
 * Determines whether a physical path belongs to an unauthorized test strategy.
 *
 * @remarks
 * Unit-test files may use either `.test` or `.spec`; only explicit browser,
 * integration, acceptance, and visual test conventions are rejected.
 *
 * @param fileName - Repository-relative file or directory path.
 *
 * @returns Whether the path identifies prohibited test infrastructure.
 *
 */
function isUnauthorizedTestingPath(fileName) {
  const segments = fileName.toLowerCase().split("/");
  const hasUnauthorizedDirectory = segments.some((segment) =>
    unauthorizedTestingPathSegments.has(segment),
  );
  const fileBaseName = basename(fileName);
  const isFrameworkConfiguration =
    /^(?:playwright|cypress)\.config\./i.test(fileBaseName) ||
    /^tsconfig\.e2e\./i.test(fileBaseName);
  const isUnauthorizedTestFile =
    /\.(?:e2e|integration|visual|browser|acceptance)(?:\.(?:test|spec))?\.[cm]?[jt]sx?$/i.test(
      fileBaseName,
    ) || /\.cy\.[cm]?[jt]sx?$/i.test(fileBaseName);

  return (
    hasUnauthorizedDirectory ||
    isFrameworkConfiguration ||
    isUnauthorizedTestFile
  );
}

/**
 * Determines whether a dependency is dedicated to automated browser testing.
 *
 * @remarks
 * Runtime browser engines are allowed unless their package is a test runner;
 * browser automation engines in development dependencies are always rejected.
 *
 * @param packageName - Dependency name from a manifest or lockfile importer.
 *
 * @param dependencySection - Manifest section that owns the dependency.
 *
 * @returns Whether the dependency belongs to the prohibited test strategy.
 *
 */
function isUnauthorizedTestingDependency(packageName, dependencySection) {
  const isCypressTooling =
    packageName === "cypress" || packageName.startsWith("@cypress/");
  const isTestRunner =
    testRunnerDependencyNames.has(packageName) || isCypressTooling;
  const isDevelopmentBrowserAutomation =
    dependencySection === "devDependencies" &&
    browserAutomationDependencyNames.has(packageName);

  return isTestRunner || isDevelopmentBrowserAutomation;
}

/**
 * Detects prohibited suite names in an executable package-script name.
 *
 * @remarks
 * Only the first suite segment is considered, so descriptive suffixes such as
 * `test:e2e:ci` remain covered without matching unrelated historical prose.
 *
 * @param scriptName - Package script name to inspect.
 *
 * @returns Whether the script name identifies a prohibited runner or suite.
 *
 */
function isUnauthorizedTestingScriptName(scriptName) {
  const [prefix, suiteName] = scriptName.toLowerCase().split(":");
  const isRunnerScript =
    prefix !== undefined && unauthorizedTestRunnerScriptPrefixes.has(prefix);
  const isNonUnitSuite =
    prefix !== undefined &&
    unauthorizedTestScriptPrefixes.has(prefix) &&
    suiteName !== undefined &&
    unauthorizedTestSuiteNames.has(suiteName);

  return isRunnerScript || isNonUnitSuite;
}

/**
 * Detects prohibited test commands in active execution configuration.
 *
 * @remarks
 * Token matching avoids broad substring checks against documentation or
 * unrelated browser-facing runtime code.
 *
 * @param command - Manifest, hook, or CI command text to inspect.
 *
 * @returns Whether a prohibited runner or suite command is present.
 *
 */
function containsUnauthorizedTestingCommand(command) {
  const tokens = command
    .toLowerCase()
    .split(/[^a-z0-9@._:/-]+/)
    .filter((token) => token.length > 0);

  return tokens.some(
    (token) =>
      unauthorizedTestCommandTokens.has(token) ||
      isUnauthorizedTestingScriptName(token),
  );
}

/**
 * Appends findings for prohibited packages in one dependency section.
 *
 * @remarks
 * `scope` identifies an importer when checking a lockfile; manifests leave it
 * empty so diagnostics retain their concise section name.
 *
 * @param fileName - Manifest or lockfile path associated with findings.
 *
 * @param section - Dependency section such as `devDependencies`.
 *
 * @param dependencies - Packages declared by the section.
 *
 * @param scope - Optional lockfile importer context.
 *
 * @param findings - Mutable findings list shared by the inspection.
 *
 * @returns No value; prohibited packages are appended to `findings`.
 *
 */
function inspectDeclaredTestingDependencies(
  fileName,
  section,
  dependencies,
  scope,
  findings,
) {
  for (const packageName of Object.keys(dependencies ?? {})) {
    if (!isUnauthorizedTestingDependency(packageName, section)) {
      continue;
    }

    const scopePrefix = scope.length > 0 ? `${scope} ` : "";
    findings.push({
      fileName,
      line: 1,
      message: `Unauthorized testing dependency in ${scopePrefix}${section}: ${packageName}`,
    });
  }
}

/**
 * Inspects package declarations for unauthorized testing packages and scripts.
 *
 * @remarks
 * Manifest dependency sections and runnable scripts are checked separately.
 *
 * @param fileName - Package manifest path included in findings.
 *
 * @param content - Complete JSON package manifest.
 *
 * @returns Findings for non-unit dependencies or commands.
 *
 * @throws {SyntaxError} When the manifest is invalid JSON.
 *
 */
function inspectPackageTestingStrategy(fileName, content) {
  const manifest = JSON.parse(content);
  const findings = [];

  for (const section of [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
  ]) {
    inspectDeclaredTestingDependencies(
      fileName,
      section,
      manifest[section],
      "",
      findings,
    );
  }

  for (const [scriptName, command] of Object.entries(manifest.scripts ?? {})) {
    const hasUnauthorizedName = isUnauthorizedTestingScriptName(scriptName);
    const hasUnauthorizedCommand =
      typeof command === "string" &&
      containsUnauthorizedTestingCommand(command);

    if (hasUnauthorizedName || hasUnauthorizedCommand) {
      findings.push({
        fileName,
        line: 1,
        message: `Unauthorized non-unit testing script: ${scriptName}`,
      });
    }
  }

  return findings;
}

/**
 * Parses the importer document from pnpm's multi-document lockfile.
 *
 * @remarks
 * pnpm separates lockfile sections with YAML document markers; importers
 * remain in the document that declares package manager dependencies.
 *
 * @param content - Complete pnpm lockfile text.
 *
 * @returns Parsed importer mapping, or an empty mapping when absent.
 *
 * @throws {Error} When any lockfile document contains invalid YAML.
 *
 */
function readPnpmLockfileImporters(content) {
  const lockfileDocuments = parseAllDocuments(content);
  const invalidLockfileDocument = lockfileDocuments.find(
    (document) => document.errors.length > 0,
  );
  const firstLockfileError = invalidLockfileDocument?.errors[0];

  if (firstLockfileError) {
    throw firstLockfileError;
  }

  const lockfile = lockfileDocuments
    .map((document) => document.toJSON())
    .find(
      (document) =>
        typeof document === "object" &&
        document !== null &&
        "importers" in document,
    );

  return lockfile?.importers ?? {};
}

/**
 * Inspects direct dependencies recorded in pnpm workspace importers.
 *
 * @remarks
 * Transitive package entries do not imply that a test runner is installed
 * directly in the workspace.
 *
 * @param fileName - Lockfile path included in findings.
 *
 * @param content - Complete pnpm lockfile text.
 *
 * @returns Findings for unauthorized direct importer dependencies.
 *
 * @throws {Error} When a lockfile YAML document is invalid.
 *
 */
function inspectPnpmLockfileTestingStrategy(fileName, content) {
  const findings = [];
  const importers = readPnpmLockfileImporters(content);

  for (const [importerName, importer] of Object.entries(importers)) {
    for (const section of [
      "dependencies",
      "devDependencies",
      "optionalDependencies",
    ]) {
      inspectDeclaredTestingDependencies(
        fileName,
        section,
        importer[section],
        `lockfile importer ${importerName}`,
        findings,
      );
    }
  }

  return findings;
}

/**
 * Determines whether a job name identifies a prohibited automated test suite.
 *
 * @remarks
 * Browser jobs are rejected only when their name identifies automation or
 * browser tests, avoiding unrelated jobs that merely mention browser support.
 *
 * @param jobName - Workflow job key to inspect.
 *
 * @returns Whether the job is an unauthorized testing job.
 *
 */
function isUnauthorizedTestingJob(jobName) {
  const segments = jobName.toLowerCase().split(/[-_ ]+/);
  const hasReservedSuiteName = segments.some((segment) =>
    unauthorizedWorkflowJobSuiteNames.has(segment),
  );
  const browserSegment = segments.indexOf("browser");
  const followingBrowserSegment = segments[browserSegment + 1];
  const isBrowserAutomationJob =
    browserSegment >= 0 &&
    ["automation", "test", "tests"].includes(followingBrowserSegment);

  return hasReservedSuiteName || isBrowserAutomationJob;
}

/**
 * Inspects a workflow for prohibited testing jobs and commands.
 *
 * @remarks
 * Job names and serialized workflow steps are both considered active CI policy.
 *
 * @param fileName - Workflow path included in findings.
 *
 * @param content - Complete workflow YAML contents.
 *
 * @returns Findings for unauthorized testing jobs or runner commands.
 *
 * @throws {Error} When the workflow YAML is invalid.
 *
 */
function inspectTestingWorkflow(fileName, content) {
  const workflow = parseYaml(content);
  const findings = [];
  const jobs = workflow?.jobs ?? {};

  for (const jobName of Object.keys(jobs)) {
    if (isUnauthorizedTestingJob(jobName)) {
      findings.push({
        fileName,
        line: 1,
        message: `Unauthorized automated testing job: ${jobName}`,
      });
    }
  }

  const workflowText = JSON.stringify(workflow);
  const hasUnauthorizedCommand =
    containsUnauthorizedTestingCommand(workflowText);

  if (hasUnauthorizedCommand) {
    findings.push({
      fileName,
      line: 1,
      message:
        "CI workflows may run unit tests and quality checks only; remove browser automation commands and artifacts.",
    });
  }

  return findings;
}

/**
 * Inspects hooks and build configuration for prohibited runner commands.
 *
 * @remarks
 * These files can execute testing commands outside package scripts and CI.
 *
 * @param fileName - Hook or build configuration path included in findings.
 *
 * @param content - Complete hook or configuration contents.
 *
 * @returns Findings for prohibited testing commands.
 *
 */
function inspectTestingCommandConfiguration(fileName, content) {
  if (!containsUnauthorizedTestingCommand(content)) {
    return [];
  }

  return [
    {
      fileName,
      line: 1,
      message:
        "Git hooks and build configuration may invoke unit tests only; remove browser automation commands.",
    },
  ];
}

/**
 * Converts one prohibited repository path into an actionable finding.
 *
 * @remarks
 * Path checks include directories even when they contain no files.
 *
 * @param fileName - Repository-relative physical path to inspect.
 *
 * @returns A finding when the path identifies prohibited test infrastructure.
 *
 */
function inspectUnauthorizedTestingPath(fileName) {
  if (!isUnauthorizedTestingPath(fileName)) {
    return [];
  }

  return [
    {
      fileName,
      line: 1,
      message:
        "Automated testing must use isolated unit-test files; remove browser, integration, acceptance, or visual test infrastructure.",
    },
  ];
}

/**
 * Inspects one repository file for testing-strategy configuration.
 *
 * @remarks
 * File ownership determines whether the manifest, lockfile, workflow, or
 * command-configuration inspector applies.
 *
 * @param fileName - Repository-relative path to inspect.
 *
 * @param content - Complete file contents.
 *
 * @returns Findings from all applicable configuration checks.
 *
 */
function inspectTestingStrategyFile(fileName, content) {
  const findings = [];

  if (isPackageManifest(fileName)) {
    findings.push(...inspectPackageTestingStrategy(fileName, content));
  }

  const isPnpmLockfile =
    basename(fileName) === frontendWorkspaceLockfileName ||
    basename(fileName) === "pnpm-lock.yml";

  if (isPnpmLockfile) {
    findings.push(...inspectPnpmLockfileTestingStrategy(fileName, content));
  }

  const isWorkflow =
    fileName.startsWith(workflowDirectory) ||
    fileName.startsWith(".github/actions/");
  const isHook = fileName.startsWith(".husky/");
  const fileBaseName = basename(fileName);
  const isBuildOrIgnoreConfiguration =
    fileBaseName === "Makefile" ||
    fileBaseName.startsWith("Dockerfile") ||
    fileBaseName.startsWith(dockerComposeFilePrefix) ||
    fileBaseName === gitIgnoreFileName ||
    fileBaseName === prettierIgnoreFileName;

  if (isWorkflow) {
    findings.push(...inspectTestingWorkflow(fileName, content));
  } else if (isHook || isBuildOrIgnoreConfiguration) {
    findings.push(...inspectTestingCommandConfiguration(fileName, content));
  }

  return findings;
}

/**
 * Inspects manifests, lockfiles, CI, hooks, and physical paths for prohibited
 * automated testing infrastructure.
 *
 * @remarks
 * Historical prose is excluded so archived audit evidence does not become an
 * active requirement or a false-positive finding.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @param repositoryPaths - Physical files and directories, including hidden
 * and ignored paths.
 *
 * @returns Actionable findings for non-unit testing strategy resources.
 *
 * @throws {SyntaxError} When a package manifest or workflow YAML is invalid.
 *
 */
function inspectTestingStrategy(
  files,
  repositoryPaths = files.map(({ fileName }) => fileName),
) {
  const pathFindings = repositoryPaths.flatMap(inspectUnauthorizedTestingPath);
  const fileFindings = files.flatMap(({ fileName, content }) =>
    inspectTestingStrategyFile(fileName, content),
  );

  return [...pathFindings, ...fileFindings];
}

/**
 * Applies comment and test-call checks to one source file.
 *
 * @remarks
 * Test-control checks run only for recognized test source paths.
 *
 * @param fileName - Source path included in findings.
 *
 * @param content - Complete source contents.
 *
 * @returns Combined source-level integrity findings.
 *
 */
function inspectSourceFile(fileName, content) {
  return [
    ...inspectComments(fileName, content),
    ...inspectTestCalls(fileName, content),
  ];
}

/**
 * Runs a file inspector only when its input satisfies a condition.
 *
 * @remarks
 * A false condition returns an empty finding list without invoking the inspector.
 *
 * @param condition - Whether the inspector applies to the file.
 *
 * @param inspector - Function that returns findings for a file and its content.
 *
 * @param fileName - Path passed through to the inspector.
 *
 * @param content - File contents passed through to the inspector.
 *
 * @returns Inspector findings, or an empty array when not applicable.
 *
 */
function inspectWhen(condition, inspector, fileName, content) {
  return condition ? inspector(fileName, content) : [];
}

/**
 * Applies all relevant integrity checks to one repository file.
 *
 * @remarks
 * File extension and path determine which source, config, manifest, and
 * workflow inspectors are run.
 *
 * @param root0 - File record containing the path and its contents.
 *
 * @param root0.fileName - Repository-relative path to inspect.
 *
 * @param root0.content - Complete file contents to inspect.
 *
 * @param packageScripts - Root scripts used to resolve nested workflow checks.
 *
 * @returns Findings from every applicable inspector.
 *
 */
function inspectFile({ fileName, content }, packageScripts = {}) {
  const extension = extname(fileName);
  const hasPackageManifest = isPackageManifest(fileName);
  const isWorkflowFile =
    (extension === ".yml" || extension === ".yaml") &&
    fileName.startsWith(workflowDirectory);

  return [
    inspectWhen(
      sourceExtensions.has(extension),
      inspectSourceFile,
      fileName,
      content,
    ),
    inspectWhen(
      isKnipConfigFile(fileName),
      inspectKnipSource,
      fileName,
      content,
    ),
    inspectWhen(hasPackageManifest, inspectPackageManifest, fileName, content),
    inspectWhen(
      isTsConfigFile(fileName),
      inspectTypeScriptConfig,
      fileName,
      content,
    ),
    inspectWhen(
      fileName === eslintConfigPath,
      inspectFlatEslintConfig,
      fileName,
      content,
    ),
    inspectWhen(
      fileName.endsWith(dependencyCruiserConfigFileSuffix),
      inspectDependencyCruiser,
      fileName,
      content,
    ),
    inspectWhen(
      fileName === jscpdConfigPath,
      inspectJscpdConfig,
      fileName,
      content,
    ),
    inspectWhen(
      isTestConfigFile(fileName),
      inspectTestConfig,
      fileName,
      content,
    ),
    isWorkflowFile ? inspectWorkflow(fileName, content, packageScripts) : [],
  ].flat();
}

/**
 * Checks whether a command reaches a required gate through pnpm scripts.
 *
 * @remarks
 * Nested script references are traversed while visited names prevent cycles.
 *
 * @param command - Shell command text to inspect.
 *
 * @param scripts - Root package scripts available for recursive inspection.
 *
 * @param requiredCommand - Mandatory command that must eventually run.
 *
 * @param visitedScripts - Script names already visited during traversal.
 *
 * @returns Whether the command or a nested script includes the required gate.
 *
 */
function commandIncludesRequiredGate(
  command,
  scripts,
  requiredCommand,
  visitedScripts = new Set(),
) {
  if (command.includes(requiredCommand)) {
    return true;
  }

  const nestedScriptNames = [...command.matchAll(/\bpnpm\s+([\w:-]+)/g)].map(
    ([, scriptName]) => scriptName,
  );

  return nestedScriptNames.some((scriptName) => {
    const hasVisitedScript = visitedScripts.has(scriptName);
    const nestedCommand = scripts[scriptName];
    const isScriptDefined = typeof nestedCommand === "string";

    if (hasVisitedScript || !isScriptDefined) {
      return false;
    }

    const nextVisitedScripts = new Set(visitedScripts);
    nextVisitedScripts.add(scriptName);
    return commandIncludesRequiredGate(
      nestedCommand,
      scripts,
      requiredCommand,
      nextVisitedScripts,
    );
  });
}

/**
 * Verifies canonical quality, suppression, and lint scripts in package.json.
 *
 * @remarks
 * Mandatory gates are resolved through nested pnpm scripts before validation.
 *
 * @param content - Complete root package manifest JSON.
 *
 * @returns Findings for missing or weakened canonical scripts.
 *
 * @throws {SyntaxError} When the manifest is invalid JSON.
 *
 */
function inspectRootPackage(content) {
  const packageData = JSON.parse(content);
  const scripts = packageData.scripts ?? {};
  const quality = scripts.quality ?? "";
  const findings = [];

  for (const command of mandatoryGateCommands) {
    if (!commandIncludesRequiredGate(quality, scripts, command)) {
      findings.push({
        fileName: rootPackagePath,
        line: 1,
        message: `Canonical quality command is missing: ${command}`,
      });
    }
  }

  if (!commandIncludesRequiredGate(quality, scripts, "pnpm lint:dead-code")) {
    findings.push({
      fileName: rootPackagePath,
      line: 1,
      message:
        "The canonical quality command is missing Knip dead-code analysis.",
    });
  }

  if (scripts[suppressionScriptName] !== suppressionCheckerCommand) {
    findings.push({
      fileName: rootPackagePath,
      line: 1,
      message: `${suppressionScriptName} must execute the repository checker.`,
    });
  }

  const hasZeroWarningLint =
    typeof scripts.lint === "string" &&
    scripts.lint.includes(zeroWarningLintCommand);

  if (!hasZeroWarningLint) {
    findings.push({
      fileName: rootPackagePath,
      line: 1,
      message: "The lint command must enforce zero tolerated ESLint warnings.",
    });
  }

  if (
    !commandIncludesRequiredGate(
      scripts.lint ?? "",
      scripts,
      `pnpm ${suppressionScriptName}`,
    )
  ) {
    findings.push({
      fileName: rootPackagePath,
      line: 1,
      message:
        "The lint command must execute the repository quality-integrity scanner.",
    });
  }

  const hasStrictKnip =
    typeof scripts["lint:dead-code"] === "string" &&
    scripts["lint:dead-code"].includes(knipStrictCommand);

  if (!hasStrictKnip) {
    findings.push({
      fileName: rootPackagePath,
      line: 1,
      message:
        "The dead-code lint command must disable Knip suppressions and treat config hints as errors.",
    });
  }

  return findings;
}

/**
 * Checks mandatory validation gates and bypass patterns in Git hooks.
 *
 * @remarks
 * Both pre-commit and pre-push hooks must reach all mandatory gates.
 *
 * @param contentByPath - Repository contents indexed by relative path.
 *
 * @param packageScripts - Root scripts used to resolve nested pnpm commands.
 *
 * @returns Findings for missing checks or bypassing hook commands.
 *
 */
function inspectHooks(contentByPath, packageScripts) {
  const findings = [];

  for (const hookName of [".husky/pre-commit", ".husky/pre-push"]) {
    const hook = contentByPath.get(hookName) ?? "";

    for (const command of mandatoryGateCommands) {
      if (!commandIncludesRequiredGate(hook, packageScripts, command)) {
        findings.push({
          fileName: hookName,
          line: 1,
          message: `Git hook is missing mandatory check: ${command}`,
        });
      }
    }

    if (hasValidationBypass(hook)) {
      findings.push({
        fileName: hookName,
        line: 1,
        message: "Git hook bypasses or swallows mandatory validation.",
      });
    }
  }

  return findings;
}

/**
 * Detects workspace source and tooling misplaced outside the frontend folder.
 *
 * @remarks
 * Canonical contract data is allowed at the repository root, but package
 * implementation files and tooling are not.
 *
 * @param fileName - Repository-relative path to inspect.
 *
 * @returns Whether the path violates the workspace boundary.
 *
 */
function isWorkspaceArtifactOutsideFrontend(fileName) {
  const isRootPackagesTree =
    fileName === "packages" || fileName.startsWith("packages/");
  const isRootScriptsTree =
    fileName === "scripts" || fileName.startsWith("scripts/");
  const isContractsTooling =
    fileName.startsWith(contractsDirectoryPrefix) &&
    (rootJavaScriptTypescriptExtensions.has(extname(fileName)) ||
      contractsToolingPattern.test(fileName));

  return (
    fileName.includes("/") &&
    (isRootPackagesTree || isRootScriptsTree || isContractsTooling)
  );
}

/**
 * Reads every direct repository-root entry, including hidden and ignored items.
 *
 * @remarks
 * Filesystem enumeration is intentionally independent of Git's tracked and
 * untracked file lists so ignored dependency or build directories remain
 * visible to the root ownership policy.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Sorted root entries with their filesystem kinds.
 *
 */
function listRootDirectoryEntries(rootDirectory) {
  return withWorkingDirectory(rootDirectory, () =>
    readdirSync(".", { withFileTypes: true })
      .map((entry) => {
        let kind = "other";

        if (entry.isDirectory()) {
          kind = directoryEntryKind;
        } else if (entry.isFile()) {
          kind = regularFileEntryKind;
        }

        return { name: entry.name, kind };
      })
      .sort((left, right) => left.name.localeCompare(right.name)),
  );
}

/**
 * Runs a synchronous filesystem operation from a selected directory.
 *
 * @remarks
 * The original working directory is restored even when the operation fails.
 *
 * @param directory - Directory used as the operation's working directory.
 *
 * @param operation - Synchronous filesystem operation to execute.
 *
 * @returns The operation result.
 *
 */
function withWorkingDirectory(directory, operation) {
  const originalDirectory = process.cwd();

  try {
    process.chdir(directory);
    return operation();
  } finally {
    process.chdir(originalDirectory);
  }
}

/**
 * Searches the current directory and descendants for a Go source file.
 *
 * @remarks
 * Recursive directory traversal uses relative `readdirSync(".")` calls.
 *
 * @returns Whether any descendant is a Go source file.
 *
 */
function containsGoSourceInCurrentDirectory() {
  for (const entry of readdirSync(".", { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".go")) {
      return true;
    }

    if (
      entry.isDirectory() &&
      withWorkingDirectory(entry.name, containsGoSourceInCurrentDirectory)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks that an optional backend contains a module manifest and Go source.
 *
 * @remarks
 * This allows a future implementation without permitting an empty placeholder
 * directory or root-level Go configuration.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Whether `backend/` contains `go.mod` and at least one `.go` file.
 *
 */
function hasImplementedBackend(rootDirectory) {
  return withWorkingDirectory(rootDirectory, () => {
    const backendDirectoryExists = readdirSync(".", {
      withFileTypes: true,
    }).some((entry) => entry.name === "backend" && entry.isDirectory());

    if (!backendDirectoryExists) {
      return false;
    }

    return withWorkingDirectory("backend", () => {
      const hasModuleManifest = readdirSync(".", {
        withFileTypes: true,
      }).some((entry) => entry.name === "go.mod" && entry.isFile());

      return hasModuleManifest && containsGoSourceInCurrentDirectory();
    });
  });
}

/**
 * Creates an actionable root ownership finding for a misplaced application
 * artifact.
 *
 * @remarks
 * Frontend and backend paths are suggested only when ownership is
 * unambiguous; unknown entries must be justified before being allowlisted.
 *
 * @param entry - Root entry name and its actual filesystem kind.
 *
 * @returns A specific ownership finding or a generic allowlist finding.
 *
 */
function inspectRootEntryOwnership(entry) {
  const isDirectory = entry.kind === directoryEntryKind;
  const pathName = `${entry.name}${isDirectory ? "/" : ""}`;
  const backendDirectory = backendRootArtifactNames.has(entry.name);
  const backendConfiguration =
    entry.name === "Dockerfile" ||
    entry.name.endsWith(".go") ||
    entry.name.startsWith(".golangci") ||
    entry.name === ".env.backend";

  if (backendDirectory || backendConfiguration) {
    const expectedPath = `backend/${pathName}`;

    return {
      fileName: pathName,
      line: 1,
      message: `Monorepo root ownership violation. Detected ownership: backend. Expected location: ./${expectedPath}. Backend-specific source and configuration belong inside backend/.`,
    };
  }

  const isAlternateLockfile = alternateFrontendLockfiles.has(entry.name);

  if (isAlternateLockfile) {
    return {
      fileName: pathName,
      line: 1,
      message: `Monorepo root ownership violation. Detected ownership: frontend. The only frontend lockfile is ./frontend/pnpm-lock.yaml; remove the duplicate ${entry.name} instead of adding another lockfile.`,
    };
  }

  const frontendDirectoryPath = frontendRootDirectoryDestinations.get(
    entry.name,
  );
  const frontendConfiguration =
    forbiddenRootWorkspaceFiles.has(entry.name) ||
    rootConfigurationPattern.test(entry.name) ||
    rootJavaScriptTypescriptExtensions.has(extname(entry.name)) ||
    /^\.env(?:\.|$)/.test(entry.name) ||
    entry.name === "index.html" ||
    entry.name.endsWith(".css");

  if (frontendDirectoryPath !== undefined || frontendConfiguration) {
    const expectedPath =
      frontendDirectoryPath === undefined
        ? `frontend/${pathName}`
        : `${frontendDirectoryPath}${isDirectory ? "/" : ""}`;

    return {
      fileName: pathName,
      line: 1,
      message: `Monorepo root ownership violation. Detected ownership: frontend. Expected location: ./${expectedPath}. Frontend dependencies, source, configuration, scripts, and generated artifacts must live under frontend/.`,
    };
  }

  return {
    fileName: pathName,
    line: 1,
    message: `Monorepo root ownership violation. Path ./${pathName} is not in the explicit repository-wide allowlist. Move it into its owning application or document and register its genuine repository-wide responsibility.`,
  };
}

/**
 * Validates the Git metadata entry's filesystem kind.
 *
 * @remarks
 * Linked worktrees represent `.git` as a file; normal repositories use a
 * directory.
 *
 * @param entry - Root entry to inspect.
 *
 * @returns Findings when malformed, an empty array when allowed, or undefined
 * when this is not the Git metadata entry.
 *
 */
function inspectGitMetadataEntry(entry) {
  if (entry.name !== ".git") {
    return undefined;
  }

  if (
    entry.kind === directoryEntryKind ||
    entry.kind === regularFileEntryKind
  ) {
    return [];
  }

  return [
    {
      fileName: ".git",
      line: 1,
      message: "Git metadata must be a directory or a worktree .git file.",
    },
  ];
}

/**
 * Rejects an unimplemented root-level backend placeholder.
 *
 * @remarks
 * A backend is permitted only after its module manifest and Go source exist.
 *
 * @param entry - Root entry to inspect.
 *
 * @param rootDirectory - Repository root containing the optional backend.
 *
 * @returns Findings when empty, an empty array when implemented, or undefined
 * when this is not a backend directory.
 *
 */
function inspectBackendEntry(entry, rootDirectory) {
  if (entry.name !== "backend" || entry.kind !== directoryEntryKind) {
    return undefined;
  }

  if (hasImplementedBackend(rootDirectory)) {
    return [];
  }

  return [
    {
      fileName: "backend/",
      line: 1,
      message:
        "Do not create an empty backend application. Add backend/ only after implementation begins and it contains backend/go.mod plus at least one .go source file.",
    },
  ];
}

/**
 * Checks a documented repository-wide root entry's filesystem kind.
 *
 * @remarks
 * Entries outside the allowlist are handled by ownership diagnostics.
 *
 * @param entry - Root entry to inspect.
 *
 * @returns Findings for a kind mismatch, an empty array when correct, or
 * undefined when the entry is not allowlisted.
 *
 */
function inspectAllowedRootEntry(entry) {
  const expectedKind = allowedRootEntryKinds.get(entry.name);

  if (expectedKind === undefined) {
    return undefined;
  }

  if (entry.kind === expectedKind) {
    return [];
  }

  return [
    {
      fileName: entry.name,
      line: 1,
      message: `Repository-wide root entry ./${entry.name} must be a ${expectedKind}.`,
    },
  ];
}

/**
 * Validates the explicit repository-root allowlist against physical entries.
 *
 * @remarks
 * The `.git` entry is managed by Git. `backend/` is conditionally permitted
 * only after it contains both a Go module manifest and Go source.
 *
 * @param rootEntries - Actual direct entries returned by
 * `listRootDirectoryEntries`.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Findings for unapproved entries, incorrect entry kinds, and an
 * empty backend placeholder.
 *
 */
function inspectRootDirectoryEntries(rootEntries, rootDirectory) {
  const findings = [];

  for (const entry of rootEntries) {
    const entryFindings = inspectGitMetadataEntry(entry) ??
      inspectBackendEntry(entry, rootDirectory) ??
      inspectAllowedRootEntry(entry) ?? [inspectRootEntryOwnership(entry)];
    findings.push(...entryFindings);
  }

  return findings;
}

/**
 * Enforces frontend workspace placement and the physical repository-root
 * allowlist.
 *
 * @remarks
 * Required workspace paths are checked through Git-visible files, while root
 * ownership is checked from direct filesystem entries to include ignored
 * files and directories.
 *
 * @param fileNames - Repository-relative paths visible to Git.
 *
 * @param rootEntries - Actual direct entries returned by
 * `listRootDirectoryEntries`.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Findings for missing frontend workspace files and misplaced
 * workspace content or unauthorized root entries.
 *
 */
function inspectWorkspaceBoundary(
  fileNames,
  rootEntries,
  rootDirectory = repositoryRoot,
) {
  const findings = [];
  const fileNameSet = new Set(fileNames);

  for (const requiredFile of requiredFrontendWorkspaceFiles) {
    if (!fileNameSet.has(requiredFile)) {
      findings.push({
        fileName: requiredFile,
        line: 1,
        message: "Required frontend workspace file is missing.",
      });
    }
  }

  for (const fileName of fileNames) {
    if (isWorkspaceArtifactOutsideFrontend(fileName)) {
      findings.push({
        fileName,
        line: 1,
        message:
          "JavaScript/TypeScript workspace files and tooling must live under frontend/.",
      });
    }
  }

  return findings.concat(
    inspectFrontendGlobalTooling(rootDirectory),
    inspectRootDirectoryEntries(rootEntries, rootDirectory),
  );
}

/**
 * Prevents repository-wide developer tooling from being duplicated under the
 * frontend application boundary.
 *
 * @remarks
 * The matching root directories are independently checked against the
 * repository-wide allowlist.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Findings for global tooling directories nested under `frontend/`.
 *
 */
function inspectFrontendGlobalTooling(rootDirectory) {
  const repositoryToolingDirectories = new Set([
    ".agents",
    ".github",
    ".husky",
    ".serena",
    ".vscode",
    "skills",
  ]);

  return withWorkingDirectory(rootDirectory, () =>
    readdirSync("frontend", { withFileTypes: true })
      .filter((entry) => repositoryToolingDirectories.has(entry.name))
      .map((entry) => {
        let message = `Repository-wide tooling ${entry.name}/ must live at the monorepo root, not under frontend/.`;
        if (entry.name === "skills") {
          message =
            "Repository-owned AI skills must live in .agents/skills, not under frontend/.";
        } else if (entry.name === ".vscode") {
          message =
            "Repository-wide tooling .vscode/ must not exist; remove .vscode directories from the repository.";
        }
        return {
          fileName: `frontend/${entry.name}`,
          line: 1,
          message,
        };
      }),
  );
}

/**
 * Reports violations of the monorepo ownership boundaries.
 *
 * @remarks
 * Root owns repository governance and canonical language-independent API
 * contracts; frontend owns application packages, dependencies, docs, changelog,
 * and implementation plans; generated TypeScript contracts live in the
 * frontend contracts package; the future backend owns backend-specific
 * configuration only.
 *
 * @param filePaths - Repository-relative paths visible to Git.
 *
 * @returns Findings for missing canonical contracts or misplaced ownership.
 *
 */
function inspectMonorepoOwnership(filePaths) {
  const findings = [];
  const fileSet = new Set(filePaths);
  for (const required of canonicalContractSourceFiles) {
    if (!fileSet.has(required)) {
      findings.push({
        fileName: required,
        line: 1,
        message: `Canonical API contract source is missing at the repository root: ${required}.`,
      });
    }
  }
  for (const required of generatedContractFiles) {
    if (!fileSet.has(required)) {
      findings.push({
        fileName: required,
        line: 1,
        message: `Generated TypeScript contract artifact is missing from the frontend contracts package: ${required}.`,
      });
    }
  }
  for (const filePath of [...fileSet].sort()) {
    findings.push(...inspectMonorepoOwnershipPath(filePath));
  }
  for (const [prefix, message] of frontendOwnedRootPaths) {
    const misplaced = [...fileSet].some((filePath) =>
      prefix.endsWith("/") ? filePath.startsWith(prefix) : filePath === prefix,
    );
    if (misplaced) {
      findings.push({
        fileName: prefix.replace(/\/$/u, ""),
        line: 1,
        message,
      });
    }
  }
  return findings;
}

/**
 * Reports whether a frontend path duplicates a canonical API contract source.
 *
 * @remarks
 * OpenAPI documents and error-code catalogs are owned only by root `contracts/`.
 *
 * @param filePath - Repository-relative path to inspect.
 *
 * @returns Whether the path is a duplicated manual contract source.
 *
 */
function isDuplicatedContractSourcePath(filePath) {
  if (!filePath.startsWith("frontend/")) return false;
  const fileName = basename(filePath);
  return (
    duplicatedContractSourceNames.has(fileName) ||
    /\.openapi\.(?:yaml|yml|json)$/u.test(fileName)
  );
}

/**
 * Reports one path that violates the monorepo ownership boundaries.
 *
 * @remarks
 * Root `contracts/` holds only canonical data files; frontend never duplicates
 * OpenAPI or error-code sources; the future backend never duplicates frontend
 * pnpm workspace files.
 *
 * @param filePath - Repository-relative path to inspect.
 *
 * @returns Findings for the supplied path.
 *
 */
function inspectMonorepoOwnershipPath(filePath) {
  const findings = [];
  const isContractsTooling =
    filePath.startsWith(contractsDirectoryPrefix) &&
    (rootJavaScriptTypescriptExtensions.has(extname(filePath)) ||
      basename(filePath) === rootPackageManifestName ||
      /^tsconfig[^/]*\.json$/u.test(basename(filePath)) ||
      /^vitest\.config\./u.test(basename(filePath)));
  if (isContractsTooling) {
    findings.push({
      fileName: filePath,
      line: 1,
      message:
        "Root contracts/ owns only language-independent API sources; tooling and generated code belong under frontend/.",
    });
  }
  if (isDuplicatedContractSourcePath(filePath)) {
    findings.push({
      fileName: filePath,
      line: 1,
      message:
        "Canonical API contracts belong to repository-root contracts/; do not duplicate manually maintained OpenAPI or error-code sources under frontend/.",
    });
  }
  if (backendFrontendToolingPattern.test(filePath)) {
    findings.push({
      fileName: filePath,
      line: 1,
      message:
        "The future backend owns backend-specific configuration and must not duplicate frontend pnpm workspace files or dependencies.",
    });
  }
  return findings;
}

/**
 * Validates repository-wide configuration ownership against the file list.
 *
 * @remarks
 * Repository-wide Commitlint, AI registry, GitHub, hooks, editor, Serena,
 * and skill configuration belongs at the repository root; frontend
 * package, build, and tool configuration remains under `frontend/`.
 *
 * @param filePaths - Repository-relative paths visible to Git.
 *
 * @param contentByPath - Optional map of repository-relative paths to content
 * used to verify the frontend Commitlint re-export shim.
 *
 * @returns Findings for missing root configuration or misplaced frontend
 * configuration.
 *
 */
function inspectRepositoryConfigurationOwnership(filePaths, contentByPath) {
  const findings = [];
  const fileSet = new Set(filePaths);

  for (const required of requiredRepositoryConfigurationFiles) {
    if (!fileSet.has(required)) {
      findings.push({
        fileName: required,
        line: 1,
        message: `Required repository-wide configuration file is missing at the repository root: ${required}.`,
      });
    }
  }

  findings.push(
    ...inspectProhibitedFrontendConfiguration(fileSet, contentByPath),
  );

  return findings;
}

/**
 * Reports repository-wide configuration duplicated under the frontend tree.
 *
 * @remarks
 * Each prohibited directory reports once; misplaced individual configuration
 * files are reported by path.
 *
 * @param fileSet - Repository-relative paths visible to Git.
 *
 * @param contentByPath - Optional map of repository-relative paths to content.
 *
 * @returns Findings for misplaced frontend configuration.
 *
 */
function inspectProhibitedFrontendConfiguration(fileSet, contentByPath) {
  const findings = [];
  for (const [prefix, message] of prohibitedFrontendConfigurationPaths) {
    if ([...fileSet].some((filePath) => filePath.startsWith(prefix))) {
      findings.push({
        fileName: prefix.replace(/\/$/u, ""),
        line: 1,
        message,
      });
    }
  }
  findings.push(
    ...inspectFrontendCommitlintConfiguration(fileSet, contentByPath),
  );
  const misplacedAgentsConfig = "frontend/agents.config.json";
  if (fileSet.has(misplacedAgentsConfig)) {
    findings.push({
      fileName: misplacedAgentsConfig,
      line: 1,
      message:
        "Repository-wide AI instruction registry belongs at the repository root: agents.config.json.",
    });
  }
  return findings;
}

/**
 * Reports frontend Commitlint configuration that duplicates the root config.
 *
 * @remarks
 * Only the exact re-export shim for the root `commitlint.config.mjs` is
 * accepted under `frontend/`.
 *
 * @param fileSet - Repository-relative paths visible to Git.
 *
 * @param contentByPath - Optional map of repository-relative paths to content.
 *
 * @returns Findings for duplicate frontend Commitlint configuration.
 *
 */
function inspectFrontendCommitlintConfiguration(fileSet, contentByPath) {
  const findings = [];
  for (const filePath of [...fileSet].sort()) {
    if (!/^frontend\/commitlint\.config\./u.test(filePath)) continue;
    const content = contentByPath?.get(filePath) ?? "";
    const isVerifiedShim =
      filePath === frontendCommitlintShimPath &&
      content.includes(commitlintReexportStatement);
    if (!isVerifiedShim) {
      findings.push({
        fileName: filePath,
        line: 1,
        message:
          "Repository-wide Commitlint configuration belongs at the repository root: commitlint.config.mjs.",
      });
    }
  }
  return findings;
}

/**
 * Finds `.github` directories nested below the repository root.
 *
 * @remarks
 * GitHub-specific configuration belongs to the repository-root `.github`
 * boundary. Dependency, generated-output, and test-fixture subtrees are
 * skipped; an empty nested directory is still reported.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Findings for nested `.github` directories.
 *
 */
function inspectNestedGithubDirectories(rootDirectory = repositoryRoot) {
  const resolvedRoot = resolve(rootDirectory);
  const nested = globSync("**/.github", {
    cwd: resolvedRoot,
    withFileTypes: true,
    exclude: (entry) =>
      entry.isDirectory() && nestedGithubExcludedDirectories.has(entry.name),
  })
    .filter((entry) => entry.isDirectory())
    .map((entry) =>
      relative(
        resolvedRoot,
        resolve(entry.parentPath ?? entry.path, entry.name),
      ).replaceAll("\\", "/"),
    )
    .filter((directory) => directory !== ".github")
    .sort();

  return nested.map((directory) => ({
    fileName: `${directory}/`,
    line: 1,
    message: `Nested .github directories are not allowed outside the repository root: ${directory}/.`,
  }));
}

/**
 * Validates deterministic permanent delivery-standard markers in governance files.
 *
 * @remarks
 * Missing files or markers fail closed. This check never performs semantic
 * review; existing skills and independent reviewers own those requirements.
 *
 * @param rootDirectory - Absolute or relative path to the repository root.
 *
 * @returns Findings for missing delivery-standard files or markers.
 *
 */
function inspectDeliveryStandard(rootDirectory = repositoryRoot) {
  const resolvedRoot = resolve(rootDirectory);
  const requirements = [
    {
      path: "frontend/docs/engineering/implementation-workflow.md",
      markers: requiredWorkflowDocumentMarkers,
      label: "delivery standard marker",
    },
    {
      path: "frontend/docs/implementation-plan/TEMPLATE.md",
      markers: requiredImplementationTemplateMarkers,
      label: "implementation template marker",
    },
    {
      path: ".github/PULL_REQUEST_TEMPLATE.md",
      markers: requiredPullRequestTemplateMarkers,
      label: "pull request template marker",
    },
  ];
  const findings = [];
  for (const requirement of requirements) {
    const absolute = resolve(resolvedRoot, requirement.path);
    const content = ts.sys.readFile(absolute);
    if (content === undefined) {
      findings.push({
        fileName: requirement.path,
        line: 1,
        message: `Missing required delivery governance file: ${requirement.path}.`,
      });
      continue;
    }
    for (const marker of requirement.markers) {
      if (!content.includes(marker)) {
        findings.push({
          fileName: requirement.path,
          line: 1,
          message: `Missing required ${requirement.label}: ${marker}`,
        });
      }
    }
  }
  return findings;
}

/**
 * Finds the first line containing a text fragment for actionable diagnostics.
 *
 * @param content - Complete file content.
 *
 * @param needle - Text fragment to locate.
 *
 * @remarks
 * The first matching line is reported for actionable diagnostics.
 *
 * @returns One-based line number, or one when not found.
 *
 */
function findLineNumber(content, needle) {
  const lineIndex = content
    .split(/\r?\n/u)
    .findIndex((line) => line.includes(needle));
  return lineIndex < 0 ? 1 : lineIndex + 1;
}

/**
 * Records findings for one pinned or vendored Nex UI dependency specifier.
 *
 * @param name - Dependency package name from the manifest section.
 *
 * @param specifier - Dependency version or file specifier.
 *
 * @param packageFile - Root package manifest path and contents.
 *
 * @param findings - Collection receiving governance findings.
 *
 * @param state - Shared canonical and legacy dependency presence flags.
 *
 * @remarks
 * Canonical dependencies require exact published versions, legacy dependencies
 * stay frozen, and vendored tarballs are rejected.
 *
 * @returns Nothing; violations are appended to the findings collection.
 *
 */
function inspectNexUiDependency(name, specifier, packageFile, findings, state) {
  const line = findLineNumber(packageFile.content, `"${name}"`);
  const isCanonicalDependency = name === nexUiPackageName;
  if (isCanonicalDependency) {
    state.hasCanonicalDependency = true;
    const hasExactVersion = isExactSemanticVersion(specifier);
    if (!hasExactVersion) {
      findings.push({
        fileName: packageFile.fileName,
        line,
        message: `Nex UI dependency must pin an exact published semantic version from GitHub Packages; found ${name} = ${specifier}.`,
      });
    }
    return;
  }
  const isLegacyDependency = name === legacyNexUiDependencyName;
  if (isLegacyDependency) {
    state.hasLegacyDependency = true;
    const hasFrozenSpecifier = specifier === legacyNexUiDependencySpecifier;
    if (!hasFrozenSpecifier) {
      findings.push({
        fileName: packageFile.fileName,
        line,
        message: `Legacy @nex-ui/react dependency is frozen to ${legacyNexUiDependencySpecifier}; vendored tarballs must not be added or refreshed.`,
      });
    }
    return;
  }
  if (obsoleteNexUiPackageNames.has(name)) {
    findings.push({
      fileName: packageFile.fileName,
      line,
      message: `Obsolete Nex UI package name ${name} is not authorized; use ${nexUiPackageName} from GitHub Packages or the frozen active legacy baseline until publication.`,
    });
    return;
  }
  const isVendoredTarball =
    /(?:^|\/)vendor\/[^\s]+\.tgz$/iu.test(specifier) ||
    /nex-ui[^/\s]*\.tgz$/iu.test(specifier);
  if (isVendoredTarball) {
    findings.push({
      fileName: packageFile.fileName,
      line,
      message: `Nex UI dependency ${name} must consume a published exact version from GitHub Packages, not a vendored tarball.`,
    });
  }
}

/**
 * Inspects every dependency section of the root package manifest.
 *
 * @param packageFile - Root package manifest path and contents.
 *
 * @param manifest - Parsed package manifest object.
 *
 * @param findings - Collection receiving governance findings.
 *
 * @remarks
 * Every supported dependency section is scanned so aliases cannot hide in one
 * section.
 *
 * @returns Presence flags for canonical and legacy Nex UI dependencies.
 *
 */
function inspectNexUiDependencySections(packageFile, manifest, findings) {
  const dependencySections = [
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies",
  ];
  const state = {
    hasCanonicalDependency: false,
    hasLegacyDependency: false,
  };
  for (const section of dependencySections) {
    const dependencies = manifest[section];
    const hasDependencyObject =
      dependencies !== undefined &&
      dependencies !== null &&
      typeof dependencies === "object";
    if (!hasDependencyObject) continue;
    for (const [name, specifier] of Object.entries(dependencies)) {
      const hasStringSpecifier = typeof specifier === "string";
      if (!hasStringSpecifier) continue;
      inspectNexUiDependency(name, specifier, packageFile, findings, state);
    }
  }
  return state;
}

/**
 * Reports a conflict when canonical and legacy Nex UI dependencies coexist.
 *
 * @param packageFile - Root package manifest path and contents.
 *
 * @param state - Presence flags collected from dependency sections.
 *
 * @param findings - Collection receiving governance findings.
 *
 * @remarks
 * Canonical and legacy package dependencies must never coexist during migration.
 *
 * @returns Nothing; a conflict finding is appended when both dependencies exist.
 *
 */
function reportNexUiDependencyConflict(packageFile, state, findings) {
  const hasDependencyConflict =
    state.hasCanonicalDependency && state.hasLegacyDependency;
  if (!hasDependencyConflict) return;
  findings.push({
    fileName: packageFile.fileName,
    line: findLineNumber(packageFile.content, `"${legacyNexUiDependencyName}"`),
    message: `Canonical ${nexUiPackageName} and legacy ${legacyNexUiDependencyName} dependencies must not coexist.`,
  });
}

/**
 * Validates the root package manifest's Nex UI dependency declarations.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @param findings - Collection receiving governance findings.
 *
 * @remarks
 * Manifest parsing failures are ignored so separate schema checks can report
 * malformed package metadata.
 *
 * @returns Nothing; manifest findings are appended to the collection.
 *
 */
function inspectNexUiManifest(files, findings) {
  const packageFile = files.find(
    ({ fileName }) => fileName === rootPackagePath,
  );
  if (packageFile === undefined) return;
  let manifest;
  try {
    manifest = JSON.parse(packageFile.content);
  } catch {
    manifest = undefined;
  }
  const hasManifestObject =
    manifest !== undefined && typeof manifest === "object" && manifest !== null;
  if (!hasManifestObject) return;
  const state = inspectNexUiDependencySections(packageFile, manifest, findings);
  reportNexUiDependencyConflict(packageFile, state, findings);
}

/**
 * Validates that only recognized legacy Nex UI vendor tarballs remain.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @param findings - Collection receiving governance findings.
 *
 * @remarks
 * Only tarballs listed in the frozen legacy baseline are recognized.
 *
 * @returns Nothing; unrecognized vendor artifacts are appended as findings.
 *
 */
function inspectNexUiVendorArtifacts(files, findings) {
  for (const { fileName } of files) {
    if (!fileName.startsWith(vendorDirectoryPrefix)) continue;
    const artifactName = fileName.slice(vendorDirectoryPrefix.length);
    const isRecognizedArtifact = legacyNexUiVendorArtifacts.has(artifactName);
    if (!isRecognizedArtifact) {
      findings.push({
        fileName,
        line: 1,
        message:
          "New or unrecognized vendored Nex UI tarball is prohibited; consume an exact published GitHub Packages version instead.",
      });
    }
  }
}

/**
 * Validates Nex UI dependency pinning and vendor-tarball governance.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @remarks
 * Package dependencies must pin exact GitHub Packages versions and vendor
 * tarballs must remain limited to recognized legacy baselines.
 *
 * @returns Findings for unpinned, aliased, or newly vendored Nex UI usage.
 *
 */
function inspectNexUiConsumption(files) {
  const findings = [];
  inspectNexUiManifest(files, findings);
  inspectNexUiVendorArtifacts(files, findings);
  return findings;
}

/**
 * Determines whether a repository filename is a prohibited credential file.
 *
 * @param baseName - File basename without directories.
 *
 * @remarks
 * Environment files and private key extensions are never allowed in version
 * control.
 *
 * @returns Whether the path itself must be rejected.
 *
 */
function isCredentialFileName(baseName) {
  if (baseName === ".env") return true;
  if (/\.(?:pem|key|p12|pfx|p8|crt|cer)$/iu.test(baseName)) return true;
  return /^id_(?:rsa|ed25519|ecdsa)$/iu.test(baseName);
}

/**
 * Determines whether a repository file should be scanned for secret content.
 *
 * @param fileName - Repository-relative file path.
 *
 * @param baseName - File basename without directories.
 *
 * @remarks
 * Registry configuration, environment files, and known text extensions are
 * scanned for embedded credential values.
 *
 * @returns Whether the file is a credential-text candidate.
 *
 */
function isCredentialTextFile(fileName, baseName) {
  if (baseName === ".npmrc") return true;
  if (baseName === ".env" || baseName.startsWith(".env.")) return true;
  return credentialTextExtensions.has(extname(fileName));
}

/**
 * Determines whether a repository path must be included for credential checks.
 *
 * @param fileName - Repository-relative file path.
 *
 * @remarks
 * Credential-shaped paths are always considered candidates for hygiene checks.
 *
 * @returns Whether the file is a credential-scan candidate.
 *
 */
function isCredentialCandidateFile(fileName) {
  const baseName = basename(fileName);
  if (baseName === ".npmrc") return true;
  if (baseName === ".env" || baseName.startsWith(".env.")) return true;
  if (/\.(?:pem|key|p12|pfx|p8|crt|cer)$/iu.test(baseName)) return true;
  return /^id_(?:rsa|ed25519|ecdsa)$/iu.test(baseName);
}

/**
 * Detects credential-shaped repository paths and embedded secret values.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @remarks
 * Both prohibited path names and embedded values produce findings with line
 * context.
 *
 * @returns Credential-hygiene findings with path and line context.
 *
 */
function inspectCredentialHygiene(files) {
  const findings = [];
  for (const { fileName, content } of files) {
    const baseName = basename(fileName);
    if (isCredentialFileName(baseName)) {
      findings.push({
        fileName,
        line: 1,
        message:
          "Credential-bearing file is prohibited; keep secrets outside version control.",
      });
    }
    if (!isCredentialTextFile(fileName, baseName)) continue;
    const lines = content.split(/\r?\n/u);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? "";
      const match = credentialContentPatterns.find(({ pattern }) =>
        pattern.test(line),
      );
      if (match !== undefined) {
        findings.push({
          fileName,
          line: index + 1,
          message: `Possible committed ${match.category}; use environment variables or secret placeholders.`,
        });
        break;
      }
    }
  }
  return findings;
}

/**
 * Validates root Git ignore policy and rejects tracked generated artifacts.
 *
 * @remarks
 * The function is independent of Git command execution so unit tests can pass
 * explicit ignore content and tracked path inventories.
 *
 * @param options - Ignore file contents and working-tree tracked paths.
 *
 * @param options.gitIgnore - Root Git ignore file content, when present.
 *
 * @param options.trackedPaths - Repository-relative tracked paths to validate.
 *
 * @returns Findings for missing ignore rules, broad exclusions, or tracked generated artifacts.
 *
 */
function inspectRepositoryHygiene({ gitIgnore, trackedPaths = [] }) {
  const findings = [];
  const entries = new Set(
    (gitIgnore ?? "")
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#")),
  );

  if (entries.size === 0) {
    return [
      {
        fileName: gitIgnoreFileName,
        line: 1,
        message: "Root .gitignore must declare repository hygiene patterns.",
      },
    ];
  }

  for (const pattern of requiredRepositoryIgnorePatterns) {
    if (!entries.has(pattern)) {
      findings.push({
        fileName: gitIgnoreFileName,
        line: 1,
        message: `Root .gitignore must retain required hygiene pattern: ${pattern}`,
      });
    }
  }

  for (const pattern of entries) {
    if (forbiddenBroadIgnorePatterns.has(pattern)) {
      findings.push({
        fileName: gitIgnoreFileName,
        line: 1,
        message: `Root .gitignore must not apply broad exclusion that hides intentional assets: ${pattern}`,
      });
    }
  }

  findings.push(...inspectTrackedGeneratedArtifacts(trackedPaths));

  return findings;
}

/**
 * Reports tracked paths that are disposable generated artifacts.
 *
 * @remarks
 * Explicitly intentional generated artifacts remain accepted.
 *
 * @param trackedPaths - Repository-relative tracked paths to inspect.
 *
 * @returns Findings for tracked disposable artifacts.
 *
 */
function inspectTrackedGeneratedArtifacts(trackedPaths) {
  const findings = [];
  for (const fileName of trackedPaths) {
    if (intentionalTrackedGeneratedArtifacts.has(fileName)) continue;
    if (
      forbiddenTrackedArtifactPatterns.some((pattern) => pattern.test(fileName))
    ) {
      findings.push({
        fileName,
        line: 1,
        message:
          "Tracked generated artifact must be removed from version control without rewriting history.",
      });
    }
  }
  return findings;
}

/**
 * Applies file-level and repository-level quality-integrity checks.
 *
 * @remarks
 * Package scripts are shared with hook checks to resolve nested quality gates.
 *
 * @param files - Repository paths paired with their contents.
 *
 * @param repositoryPaths - Physical repository paths, including empty and
 * ignored directories when the caller provides them.
 *
 * @returns All findings discovered by the repository checks.
 *
 * @throws {SyntaxError} When the root package manifest is invalid JSON.
 *
 */
function inspectRepositoryPolicy(
  files,
  repositoryPaths = files.map(({ fileName }) => fileName),
) {
  const contentByPath = new Map(
    files.map(({ fileName, content }) => [fileName, content]),
  );
  const rootPackage = contentByPath.get(rootPackagePath);
  const packageScripts =
    rootPackage === undefined ? {} : (JSON.parse(rootPackage).scripts ?? {});
  const findings = files.flatMap((file) => inspectFile(file, packageScripts));

  if (rootPackage !== undefined) {
    findings.push(...inspectRootPackage(rootPackage));
  }

  findings.push(...inspectHooks(contentByPath, packageScripts));
  findings.push(...inspectTestingStrategy(files, repositoryPaths));
  findings.push(...inspectNexUiConsumption(files));
  findings.push(...inspectCredentialHygiene(files));
  return findings;
}

/**
 * Lists tracked repository paths that still exist in the working tree.
 *
 * @remarks
 * Deleted working-tree files remain in the Git index until the deletion is
 * committed, so presence in the current worktree distinguishes pending local
 * removals from active tracked artifacts.
 *
 * @param rootDirectory - Repository root whose current tracked files are inspected.
 *
 * @returns Repository-relative tracked paths that exist on disk.
 *
 */
function listTrackedWorkingTreePaths(rootDirectory = repositoryRoot) {
  return execFileSync(
    gitExecutableName,
    [gitListFilesCommand, "--cached", "-z"],
    { cwd: rootDirectory, encoding: "utf8" },
  )
    .split("\0")
    .filter(
      (fileName) =>
        fileName !== "" && ts.sys.fileExists(resolve(rootDirectory, fileName)),
    );
}

/**
 * Lists Git-visible source and quality-configuration files for inspection.
 *
 * @remarks
 * Cached and unignored untracked files are included, then filtered to existing
 * worktree paths and known source, manifest, config, workflow, and hook paths.
 *
 * @param rootDirectory - Repository root whose current files are inspected.
 *
 * @returns Repository-relative file paths to inspect.
 *
 * @throws {Error} When Git cannot enumerate repository files.
 *
 */
function listRepositoryFiles(rootDirectory = repositoryRoot) {
  return execFileSync(
    gitExecutableName,
    [gitListFilesCommand, "--cached", ...gitUntrackedPathOptions],
    { cwd: rootDirectory, encoding: "utf8" },
  )
    .split("\0")
    .filter((fileName) => ts.sys.fileExists(resolve(rootDirectory, fileName)))
    .filter((fileName) => {
      const extension = extname(fileName);
      const hasPackageManifest = isPackageManifest(fileName);
      const isQualityConfig =
        fileName === jscpdConfigPath ||
        fileName === strictTypescriptConfigPath ||
        isTsConfigFile(fileName) ||
        isKnipConfigFile(fileName) ||
        workspaceBoundaryFiles.has(fileName) ||
        (!fileName.includes("/") &&
          /^\.?(?:eslint|prettier|stylelint|tsconfig|jsconfig|vite|vitest|playwright|tsdoc|dependency-cruiser|jscpd|babel|postcss|tailwind|typescript)(?:[.-]|$)/.test(
            fileName,
          )) ||
        fileName.includes(".dependency-cruiser") ||
        isTestConfigFile(fileName);
      const isWorkflow = fileName.startsWith(workflowDirectory);
      const isHook =
        fileName.startsWith(".husky/") && !fileName.includes("/_/");

      return (
        sourceExtensions.has(extension) ||
        hasPackageManifest ||
        isQualityConfig ||
        isWorkflow ||
        isHook ||
        isCredentialCandidateFile(fileName) ||
        fileName.startsWith(vendorDirectoryPrefix)
      );
    });
}

/**
 * Runs all integrity checks over the repository and reports failures.
 *
 * @remarks
 * Every finding is printed with its path and line before returning a status.
 *
 * @returns Zero when the repository passes; one when violations are found.
 *
 * @throws {Error} When a repository file cannot be read.
 *
 * @sideEffects Writes findings or a success summary to the console.
 *
 */
function runCheck() {
  const fileNames = listRepositoryFiles();
  const rootEntries = listRootDirectoryEntries(repositoryRoot);
  const indexedFiles = fileNames.map((fileName) => {
    const content = ts.sys.readFile(resolve(repositoryRoot, fileName));

    if (content === undefined) {
      throw new Error(`Could not read repository file: ${fileName}`);
    }

    return { fileName, content };
  });
  const trackedPaths = listTrackedWorkingTreePaths();
  const ownershipPaths = [...new Set([...trackedPaths, ...fileNames])];
  const rootGitIgnore =
    ts.sys.readFile(resolve(repositoryRoot, gitIgnoreFileName)) ?? "";
  const testingInventory = listTestingStrategyInventory(
    repositoryRoot,
    indexedFiles,
  );
  const testingStrategyOnly = process.argv.includes("--testing-strategy");
  const files = testingInventory.files;
  const findings = testingStrategyOnly
    ? inspectTestingStrategy(files, testingInventory.paths)
    : [
        ...inspectRepositoryPolicy(files, testingInventory.paths),
        ...inspectWorkspaceBoundary(fileNames, rootEntries, repositoryRoot),
        ...inspectMonorepoOwnership(ownershipPaths),
        ...inspectRepositoryConfigurationOwnership(
          ownershipPaths,
          new Map(
            indexedFiles.map(({ fileName, content }) => [fileName, content]),
          ),
        ),
        ...inspectNestedGithubDirectories(repositoryRoot),
        ...inspectDeliveryStandard(repositoryRoot),
        ...inspectRepositoryHygiene({
          gitIgnore: rootGitIgnore,
          trackedPaths,
        }),
      ];

  if (findings.length > 0) {
    console.error("Quality integrity violations were found:");

    for (const finding of findings) {
      console.error(`${finding.fileName}:${finding.line}: ${finding.message}`);
    }

    return 1;
  }

  const summary = testingStrategyOnly
    ? `Unit-test-only policy passed across ${testingInventory.paths.length} physical repository paths.`
    : `No prohibited comments, validation suppressions, testing strategies, or root ownership violations found across ${files.length} source and configuration files.`;
  console.log(summary);
  return 0;
}

/**
 * Entry-point path supplied by Node when this module is executed.
 *
 * @remarks
 * It may be undefined when the runtime does not provide a script path.
 *
 */
const invokedFile = process.argv[1];
/**
 * Whether the current module is the script Node was asked to execute.
 *
 * @remarks
 * Direct execution runs the repository check; imports only expose helper APIs.
 *
 */
const isInvokedDirectly =
  invokedFile !== undefined &&
  import.meta.url === pathToFileURL(resolve(invokedFile)).href;

if (isInvokedDirectly) {
  process.exitCode = runCheck();
}

export {
  inspectComments,
  inspectCredentialHygiene,
  inspectNexUiConsumption,
  inspectDependencyCruiser,
  inspectFlatEslintConfig,
  inspectJscpdConfig,
  inspectRepositoryPolicy,
  inspectRepositoryHygiene,
  inspectWorkflow,
  inspectTestCalls,
  inspectTestConfig,
  inspectTestingStrategy,
  listTestingStrategyInventory,
  listRepositoryFiles,
  inspectTypeScriptConfig,
  listRootDirectoryEntries,
  inspectWorkspaceBoundary,
  inspectNestedGithubDirectories,
  inspectDeliveryStandard,
  inspectRepositoryConfigurationOwnership,
  inspectMonorepoOwnership,
  visitYaml,
};
