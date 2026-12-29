import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { describe, expect, it } from "vitest";
import { parse as parseWorkflowYaml } from "yaml";

import {
  inspectComments,
  inspectCredentialHygiene,
  inspectDependencyCruiser,
  inspectFlatEslintConfig,
  inspectJscpdConfig,
  inspectDeliveryStandard,
  inspectRepositoryPolicy,
  inspectRepositoryHygiene,
  inspectTestCalls,
  inspectTestConfig,
  inspectNexUiConsumption,
  inspectTestingStrategy,
  inspectTypeScriptConfig,
  inspectWorkflow,
  listRepositoryFiles,
  listTestingStrategyInventory,
  listRootDirectoryEntries,
  inspectWorkspaceBoundary,
  inspectNestedGithubDirectories,
  inspectRepositoryConfigurationOwnership,
  inspectMonorepoOwnership,
  visitYaml,
} from "#scripts/governance/validate-quality-integrity.mjs";

/**
 * Fixture path for the delivery workflow policy document.
 *
 * @remarks
 * Shared by positive and negative delivery-standard fixture tests.
 *
 */
const deliveryWorkflowPath =
  "frontend/docs/engineering/implementation-workflow.md";
/**
 * Fixture path for the implementation plan template.
 *
 * @remarks
 * Shared by positive and negative delivery-standard fixture tests.
 *
 */
const deliveryTemplatePath = "frontend/docs/implementation-plan/TEMPLATE.md";
/**
 * Fixture path for the pull request template.
 *
 * @remarks
 * Shared by positive and negative delivery-standard fixture tests.
 *
 */
const deliveryPullRequestPath = ".github/PULL_REQUEST_TEMPLATE.md";
/**
 * Required heading for the implementation plan workflow checklist.
 *
 * @remarks
 * Reused in fixture generation and negative assertions.
 *
 */
const implementationWorkflowHeading =
  "## 40. Mandatory Implementation Workflow";
/**
 * Filesystem kind used by regular-file root fixture entries.
 *
 * @remarks
 * It mirrors `Dirent.isFile()` results from physical root enumeration.
 *
 */
const fileEntryKind = "file";
/**
 * Filesystem kind used by directory root fixture entries.
 *
 * @remarks
 * It mirrors `Dirent.isDirectory()` results from physical root enumeration.
 *
 */
const directoryEntryKind = "directory";
/**
 * Empty contents for fixture files that need no semantic data.
 *
 * @remarks
 * The repository fixture only needs those files to exist physically.
 *
 */
const emptyFileContents = "";
/**
 * Expected diagnostic path for a physically present root node_modules folder.
 *
 * @remarks
 * It documents the sole JavaScript workspace's dependency ownership.
 *
 */
const nodeModulesEntryFileName = "node_modules/";
/**
 * Legacy vendored Nex UI tarball specifier used by migration baselines.
 *
 * @remarks
 * It keeps frozen legacy dependency checks deterministic across cases.
 *
 */
const legacyVendoredTarballSpecifier =
  "file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz";
/**
 * Root contribution guide path used by workspace boundary fixtures.
 *
 * @remarks
 * Repository-wide contribution documentation is owned by the root.
 *
 */
const contributingPath = "CONTRIBUTING.md";
/**
 * Root security policy path used by workspace boundary fixtures.
 *
 * @remarks
 * Repository-wide security documentation is owned by the root.
 *
 */
const securityPath = "SECURITY.md";
/**
 * Frontend npm configuration path used by credential hygiene cases.
 *
 * @remarks
 * Registry configuration files are valid credential-scan candidates.
 *
 */
const frontendNpmrcPath = "frontend/.npmrc";
/**
 * Ignore rule used to prove Git-hidden root dependencies are still detected.
 *
 * @remarks
 * The physical root validator must not rely on Git-visible path listings.
 *
 */
const nodeModulesIgnorePattern = `${nodeModulesEntryFileName}\n`;
/**
 * Root Git ignore file name reused by hygiene fixtures.
 *
 * @remarks
 * It anchors missing-file and required-pattern assertions.
 *
 */
const gitIgnoreFileName = ".gitignore";
/**
 * Frontend-owned ESLint configuration path used by boundary cases.
 *
 * @remarks
 * It is included in valid and duplicated-config file inventories.
 *
 */
const frontendEslintConfigPath = "frontend/eslint.config.mjs";
/**
 * Expected destination for root-level ESLint configuration.
 *
 * @remarks
 * The root copy must be moved into the frontend workspace.
 *
 */
const frontendEslintConfigDestination = "./frontend/eslint.config.mjs";
/**
 * Diagnostic phrase for root entries without a registered owner.
 *
 * @remarks
 * Both hidden files and generated directories receive the same policy error.
 *
 */
const rootAllowlistDiagnosticFragment = "explicit repository-wide allowlist";
/**
 * Unregistered hidden file used to exercise the strict root allowlist.
 *
 * @remarks
 * It is added only to a synthetic root-entry list.
 *
 */
const unregisteredRootPolicyEntryName = ".unregistered-policy";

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
 * Runs a callback with an isolated filesystem representation of the repository
 * root and frontend workspace.
 *
 * @remarks
 * Temporary directories are removed after the callback, including when an
 * assertion or filesystem operation throws.
 *
 * @param callback - Synchronous operation that inspects the fixture.
 *
 * @returns The callback result.
 *
 * @throws {Error} When the fixture directory already exists.
 *
 */
function withRepositoryRoot(callback) {
  const originalDirectory = process.cwd();
  const createdDirectory = mkdirSync(".quality-fixture", { recursive: true });
  if (createdDirectory === undefined) {
    throw new Error("The quality fixture directory already exists.");
  }
  const rootDirectory = join(originalDirectory, createdDirectory);

  try {
    process.chdir(rootDirectory);
    mkdirSync(".agents");
    mkdirSync(".github");
    mkdirSync(".husky");
    mkdirSync(".serena");
    mkdirSync("contracts");
    mkdirSync("frontend");
    mkdirSync("graphify-out");
    writeFileSync(gitIgnoreFileName, nodeModulesIgnorePattern);
    writeFileSync("AGENTS.md", emptyFileContents);
    writeFileSync(contributingPath, emptyFileContents);
    writeFileSync("Makefile", emptyFileContents);
    writeFileSync("README.md", emptyFileContents);
    writeFileSync(securityPath, emptyFileContents);
    writeFileSync(agentsConfigPath, "{}");

    return callback(rootDirectory);
  } finally {
    process.chdir(originalDirectory);
    rmSync(rootDirectory, { recursive: true, force: true });
  }
}

/**
 * Source path used by generic scanner cases.
 *
 * @remarks
 * It avoids test-path-specific control checks unless a case requests them.
 *
 */
const sampleSourceFile = "src/example.ts";
/**
 * Source path used to enable test-control inspection.
 *
 * @remarks
 * Its suffix identifies an isolated unit test to the scanner.
 *
 */
const sampleTestSourceFile = "src/example.test.ts";
/**
 * Scanner diagnostic used for banned source comments.
 *
 * @remarks
 * Shared by cases covering both ESLint suppressions and ordinary comments.
 *
 */
const nonDocumentationCommentMessage = "Non-documentation source comment";
/**
 * ESLint config path used to label Flat Config integrity findings.
 *
 * @remarks
 * The parser accepts the filename separately from the configuration source.
 *
 */
const eslintConfigFile = "eslint.config.js";
/**
 * Path of the jscpd config used by duplication-policy test cases.
 *
 * @remarks
 * Findings identify this path when exclusion or threshold checks fail.
 *
 */
const jscpdConfigFile = ".jscpd.json";
/**
 * Generated-output glob accepted by integrity-checker test cases.
 *
 * @remarks
 * It distinguishes generated exclusions from handwritten source exclusions.
 *
 */
const generatedDistPattern = "**/dist/**";
/**
 * Mandatory checker command used in quality workflow fixtures.
 *
 * @remarks
 * Fixtures verify the command is recognized as a required gate.
 *
 */
const suppressionCommand = "pnpm quality:no-suppressions";
/**
 * Canonical quality command used by hook and CI fixtures.
 *
 * @remarks
 * Shared across fixture content to keep the tested command consistent.
 *
 */
const qualityCommand = "pnpm quality";
/**
 * Required check workflow path used by CI integrity fixtures.
 *
 * @remarks
 * Shared across workflow checks to keep fixture paths consistent.
 *
 */
const qualityWorkflowFile = ".github/workflows/quality.yml";
/**
 * TypeScript suppression directive assembled for scanner test input.
 *
 * @remarks
 * Splitting the words keeps the directive out of this test source's comments.
 *
 */
const tsIgnoreDirective = ["@", "ts-ignore"].join("");
/**
 * ESLint severity used by Flat Config integrity fixtures.
 *
 * @remarks
 * A single value prevents duplicate-string lint findings in the fixture.
 *
 */
const errorSeverity = "error";
/**
 * Enabled inline configuration option used by Flat Config fixtures.
 *
 * @remarks
 * It is interpolated into the fixture and reused by the mutation assertion.
 *
 */
const enabledInlineConfigOption = "noInlineConfig: true";
/**
 * Disabled inline configuration option used by a negative fixture.
 *
 * @remarks
 * The checker must reject this mutation.
 *
 */
const disabledInlineConfigOption = "noInlineConfig: false";
/**
 * Enabled sample rule assignment used by Flat Config fixtures.
 *
 * @remarks
 * The assignment is mutated to verify that reduced severities are reported.
 *
 */
const enabledExampleRule = `"example/rule": "${errorSeverity}"`;
/**
 * Required custom JSDoc rule assignment used by Flat Config fixtures.
 *
 * @remarks
 * It is removed in a negative fixture to verify mandatory-rule enforcement.
 *
 */
const requiredJSDocTypeRule = `"nexsignvault/no-redundant-jsdoc-types": "${errorSeverity}"`;
/**
 * Required source-comment policy assignment used by Flat Config fixtures.
 *
 * @remarks
 * It ensures non-documentation comments remain a lint error.
 *
 */
const requiredDocumentationCommentsRule = `"nexsignvault/no-non-documentation-comments": "${errorSeverity}"`;
/**
 * Disabled sample rule assignment used by a negative fixture.
 *
 * @remarks
 * The integrity checker must report an explicitly disabled rule.
 *
 */
const disabledExampleRule = '"example/rule": "off"';
/**
 * Knip option prohibited in package configuration.
 *
 * @remarks
 * The test uses this key to verify repository-wide suppression detection.
 *
 */
const knipIgnoredDependencyOption = "ignoreDependencies";
/**
 * Root manifest path used by package-script integrity fixtures.
 *
 * @remarks
 * It identifies the manifest whose canonical scripts are under test.
 *
 */
const rootManifestPath = "frontend/package.json";
/**
 * README screenshot path reused by hygiene retention fixtures.
 *
 * @remarks
 * Intentional documentation screenshots remain tracked.
 *
 */
const readmeScreenshotPath = "frontend/docs/screenshots/readme/home.webp";
/**
 * OS metadata file name reused by ignore and tracked-artifact fixtures.
 *
 * @remarks
 * Finder metadata must remain ignored and never tracked.
 *
 */
const dsStoreFileName = ".DS_Store";
/**
 * Frontend pnpm workspace declaration path.
 *
 * @remarks
 * The declaration is part of every valid workspace fixture.
 *
 */
const frontendWorkspaceConfigPath = "frontend/pnpm-workspace.yaml";
/**
 * Frontend pnpm lockfile path.
 *
 * @remarks
 * The lockfile is required for a reproducible workspace installation.
 *
 */
const frontendWorkspaceLockPath = "frontend/pnpm-lock.yaml";
/**
 * Pnpm lockfile version declaration shared by multi-document fixtures.
 *
 * @remarks
 * Each fixture uses the same canonical lockfile version header.
 *
 */
const pnpmLockVersionDeclaration = "lockfileVersion: '9.0'";
/**
 * Importer header shared by valid and prohibited dependency lockfile fixtures.
 *
 * @remarks
 * Only the dependency entry below the header varies between these fixtures.
 *
 */
const pnpmLockImporterHeader = [
  pnpmLockVersionDeclaration,
  "importers:",
  "  frontend:",
  "    devDependencies:",
];
/**
 * Unit-test command used by valid and invalid package-script fixtures.
 *
 * @remarks
 * The governance policy permits Vitest as the repository's unit runner.
 *
 */
const vitestRunCommand = "vitest run";
/**
 * Prohibited testing dependency used by package and lockfile fixtures.
 *
 * @remarks
 * Its presence must be rejected when it is a direct dependency.
 *
 */
const playwrightTestPackageName = "@playwright/test";
/**
 * Diagnostic fragment expected for unauthorized testing resources.
 *
 * @remarks
 * The checker reports this category for prohibited paths and configurations.
 *
 */
const unauthorizedTestingDiagnostic = "Automated testing";
/**
 * Hidden test source path used to verify ignored paths remain discoverable.
 *
 * @remarks
 * The inventory includes this fixture even though its parent is ignored.
 *
 */
const hiddenBrowserTestFixturePath = "frontend/.ignored/e2e/browser.spec.ts";
/**
 * Dependency test configuration path excluded from repository inventory.
 *
 * @remarks
 * The checker avoids scanning dependency contents as project-owned sources.
 *
 */
const dependencyBrowserConfigFixturePath =
  "frontend/node_modules/example/playwright.config.ts";
/**
 * Minimal JavaScript module used by synthetic repository inventory fixtures.
 *
 * @remarks
 * It creates a source file without adding behavior that affects scanning.
 *
 */
const emptyModuleFixtureSource = "export {};";
/**
 * Required workspace paths used by boundary-policy test cases.
 *
 * @remarks
 * Individual cases spread this list before applying their specific mutations.
 *
 */
const frontendWorkspaceFiles = [
  rootManifestPath,
  frontendWorkspaceConfigPath,
  frontendWorkspaceLockPath,
];
/**
 * Root package manifest filename rejected by the workspace-boundary policy.
 *
 * @remarks
 * It is shared by the invalid workspace fixture and its expected findings.
 *
 */
const rootPackageManifestName = "package.json";
/**
 * Legacy package manifest path used by workspace-boundary fixtures.
 *
 * @remarks
 * It represents a package manifest left outside the canonical workspace.
 *
 */
const legacyPackageManifestPath = "packages/legacy/package.json";
/**
 * Root ESLint configuration path rejected by the workspace-boundary policy.
 *
 * @remarks
 * The configuration belongs inside the frontend workspace.
 *
 */
const rootEslintConfigPath = "eslint.config.mjs";
/**
 * Contract implementation path that must remain inside a workspace package.
 *
 * @remarks
 * Only canonical contract data is allowed at the repository root.
 *
 */
const rootContractSourcePath = "contracts/src/index.ts";
/**
 * Canonical root OpenAPI contract source used by ownership tests.
 *
 * @remarks
 * Shared language-independent API contract data owned by the repository root.
 *
 */
const canonicalOpenApiContractPath = "contracts/openapi/envelopes.yaml";
/**
 * Canonical root error-code catalog used by ownership tests.
 *
 * @remarks
 * Shared language-independent contract data owned by the repository root.
 *
 */
const canonicalErrorCodesPath = "contracts/errors/error-codes.json";
/**
 * Frontend contracts package directory used by workspace boundary tests.
 *
 * @remarks
 * Frontend contract package manifests and generated output belong under frontend/.
 *
 */
const contractsPackageManifestPath = "frontend/packages/contracts/package.json";
/**
 * Frontend application entry path used by workspace boundary tests.
 *
 * @remarks
 * Frontend application source belongs under frontend/.
 *
 */
const frontendMainSourcePath = "frontend/src/main.tsx";
/**
 * Root contracts directory package manifest used by ownership tests.
 *
 * @remarks
 * Root contracts/ owns only language-independent API sources, not tooling.
 *
 */
const rootContractsManifestPath = "contracts/package.json";
/**
 * Future backend module path used by workspace boundary tests.
 *
 * @remarks
 * A future backend may own backend-specific Go files.
 *
 */
const backendGoModPath = "backend/go.mod";
/**
 * Future backend entrypoint path used by workspace boundary tests.
 *
 * @remarks
 * A future backend may own backend-specific Go files.
 *
 */
const backendMainPath = "backend/cmd/server/main.go";
/**
 * Canonical Graphify file path used by hygiene fixtures.
 *
 * @remarks
 * Root Graphify core outputs remain intentionally versioned.
 *
 */
const rootGraphPath = "graphify-out/graph.json";
/**
 * Retained Graphify snapshot path used by hygiene fixtures.
 *
 * @remarks
 * Deliberate dated snapshots remain versioned of historical audit evidence.
 *
 */
const datedGraphSnapshotPath = "graphify-out/2026-12-25/graph.json";
/**
 * Active legacy Nex UI tarball path used by dependency and hygiene fixtures.
 *
 * @remarks
 * The single active artifact remains until registry publication completes.
 *
 */
const activeVendorArtifactPath =
  "frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz";
/**
 * Sanitized demo environment path used by hygiene fixtures.
 *
 * @remarks
 * Non-secret demo configuration is intentionally versioned.
 *
 */
const demoEnvironmentPath = "frontend/.env.demo";
/**
 * Generated contracts path used by hygiene fixtures.
 *
 * @remarks
 * Contract TypeScript generated from root sources is intentionally versioned.
 *
 */
const generatedContractsPath =
  "frontend/packages/contracts/src/generated/envelopes.generated.ts";
/**
 * Expected finding text for rejected tracked artifacts.
 *
 * @remarks
 * Shared by positive and negative hygiene assertions.
 *
 */
const trackedGeneratedArtifactMessage = "Tracked generated artifact";
/**
 * Pre-commit hook path used by repository policy fixtures.
 *
 * @remarks
 * Both positive and negative policy cases reuse this path.
 *
 */
/**
 * Repository-root Commitlint configuration filename used by ownership tests.
 *
 * @remarks
 * Commitlint configuration is repository-wide although its dependencies live
 * in the frontend workspace.
 *
 */
const commitlintConfigPath = "commitlint.config.mjs";
/**
 * Repository-root AI instruction registry filename used by ownership tests.
 *
 * @remarks
 * The registry belongs to the monorepo root rather than the frontend workspace.
 *
 */
const agentsConfigPath = "agents.config.json";
/**
 * Frontend Commitlint re-export shim path used by ownership tests.
 *
 * @remarks
 * The shim resolves the repository-root Commitlint configuration from the
 * frontend workspace without duplicating rules.
 *
 */
const frontendCommitlintConfigPath = "frontend/commitlint.config.mjs";
/**
 * Exact re-export content verified for the frontend Commitlint shim.
 *
 * @remarks
 * Any other content is rejected as a duplicate configuration.
 *
 */
const commitlintReexportContent =
  'export { default } from "../commitlint.config.mjs";\n';
/**
 * Invalid frontend Commitlint content used to test duplicate rejection.
 *
 * @remarks
 * Any content that is not the exact root re-export is rejected.
 *
 */
const invalidCommitlintShimContent = "export default {};\n";

/**
 * Observed frontend skills directory used by duplicate-location tests.
 *
 * @remarks
 * Repository-owned AI skills live in `.agents/skills`.
 *
 */
const frontendSkillsPath = "frontend/skills";
/**
 * Pre-commit hook path used by repository policy fixtures.
 *
 * @remarks
 * Both positive and negative policy cases reuse this path.
 *
 */
const preCommitHookPath = ".husky/pre-commit";
/**
 * Pre-push hook path used by repository policy fixtures.
 *
 * @remarks
 * Both positive and negative policy cases reuse this path.
 *
 */
const prePushHookPath = ".husky/pre-push";
/**
 * Direct hook commands used to satisfy required integrity checks.
 *
 * @remarks
 * The Knip package-manifest fixture has no root scripts to resolve.
 *
 */
const directHookContent = "pnpm quality:no-suppressions\npnpm agents:check\n";
/**
 * Required command for strict, unsuppressed Knip analysis.
 *
 * @remarks
 * The repository integrity checker enforces both Knip flags through this script.
 *
 */
const strictKnipScript =
  "knip --no-suppressions --treat-config-hints-as-errors";
/**
 * Deliberately incomplete Knip command used by integrity regression coverage.
 *
 * @remarks
 * It omits mandatory suppression and configuration-hint enforcement.
 *
 */
const looseKnipScript = "knip";

describe("quality integrity checks", () => {
  it("requires explicit Vitest discovery without exclusions", () => {
    const file = "vitest.config.ts";
    expect(
      inspectTestConfig(
        file,
        'export default { test: { include: ["**/*.test.ts"] } };',
      ),
    ).toEqual([]);
    for (const options of [
      "include: []",
      'include: ["**/*.test.ts"], exclude: ["src/**"]',
      "include: patterns",
    ]) {
      expect(
        inspectTestConfig(file, `export default { test: { ${options} } };`),
      ).toEqual([
        {
          fileName: file,
          line: 1,
          message:
            "Vitest must retain explicit discovery without test exclusions.",
        },
      ]);
    }
  });

  it("reports non-error dependency-cruiser severities with their source lines", () => {
    const file = ".dependency-cruiser.mjs";
    const source = [
      "export default { forbidden: [",
      '  { severity: "error" },',
      '  { severity: "warn" },',
      '  { nested: { severity: "ignore" } },',
      "] };",
    ].join("\n");
    const findings = inspectDependencyCruiser(file, source);

    expect(findings).toEqual([
      {
        fileName: file,
        line: 3,
        message: "Dependency-cruiser severity must remain error: warn",
      },
      {
        fileName: file,
        line: 4,
        message: "Dependency-cruiser severity must remain error: ignore",
      },
    ]);
  });

  it("detects active suppression comments but ignores strings and prose", () => {
    const activeComment = `const value = 1;\n// ${tsIgnoreDirective}`;
    const inertText = [
      'const directive = "/* eslint-disable */";',
      `/** Do not use ${tsIgnoreDirective} to hide type failures. */`,
    ].join("\n");
    const activeFindings = inspectComments(sampleSourceFile, activeComment);

    expect(activeFindings).toContainEqual(
      expect.objectContaining({ message: "TypeScript suppression" }),
    );
    expect(activeFindings).toContainEqual(
      expect.objectContaining({
        message: nonDocumentationCommentMessage,
      }),
    );
    expect(inspectComments(sampleSourceFile, inertText)).toEqual([]);
  });

  it("rejects non-documentation comments but ignores strings and JSDoc", () => {
    const nonDocumentationComment = "const value = 1;\n// explanation";
    const documentationAndString = [
      "/** Documents the value. */",
      'const value = "/* ordinary text */";',
      "const template = `// ordinary text`;",
    ].join("\n");

    expect(
      inspectComments(sampleSourceFile, nonDocumentationComment),
    ).toContainEqual(
      expect.objectContaining({
        line: 2,
        message: nonDocumentationCommentMessage,
      }),
    );
    expect(inspectComments(sampleSourceFile, documentationAndString)).toEqual(
      [],
    );
  });

  it("scans actual CSS comments without matching quoted text", () => {
    const stylesheet = [
      '.card::after { content: "/* literal text */"; }',
      "/* stylesheet note */",
      "/* eslint-disable color-no-invalid-hex */",
    ].join("\n");

    const findings = inspectComments("src/styles.css", stylesheet);

    expect(findings).toContainEqual(
      expect.objectContaining({
        line: 2,
        message: nonDocumentationCommentMessage,
      }),
    );
    expect(findings).toContainEqual(
      expect.objectContaining({
        line: 3,
        message:
          "ESLint suppression directive: eslint-disable color-no-invalid-hex",
      }),
    );
  });

  it("detects ESLint directives in shell source comments", () => {
    const shellScript = [
      "#!/bin/sh",
      "# eslint-disable no-console",
      "printf 'ready\\n'",
    ].join("\n");

    expect(inspectComments("scripts/example.sh", shellScript)).toContainEqual(
      expect.objectContaining({
        line: 2,
        message: "ESLint suppression directive: eslint-disable no-console",
      }),
    );
  });

  it("detects skipped tests without flagging RuleTester capability wiring", () => {
    const testSource = [
      "RuleTester.itOnly = it.only;",
      "it.skip('unfinished behavior', () => {});",
      'test["only"]("focused behavior", () => {});',
      "describe[`skipIf`](true)('unfinished group', () => {});",
      'test[("only")]("focused behavior", () => {});',
      "test.only.each([[1]])('focused parameter', () => {});",
      "describe.skip.concurrent('unfinished group', () => {});",
      "options.only.values();",
      'const message = "test.only is not an active test";',
    ].join("\n");

    expect(inspectTestCalls(sampleTestSourceFile, testSource)).toHaveLength(6);
    expect(inspectTestCalls(sampleSourceFile, testSource)).toEqual([]);
  });

  it("follows package scripts to verify mandatory quality gates", () => {
    const packageContent = JSON.stringify({
      scripts: {
        quality: `${suppressionCommand} && pnpm docs:check && pnpm lint:dead-code && pnpm format:check`,
        "quality:no-suppressions":
          "node scripts/governance/validate-quality-integrity.mjs",
        "docs:check": "pnpm lint && pnpm agents:check",
        "lint:governance": suppressionCommand,
        lint: "pnpm lint:governance && pnpm --filter @nexsignvault/eslint-plugin-nexsignvault build && pnpm build:workspace-deps && eslint . --max-warnings=0",
        "lint:dead-code": strictKnipScript,
      },
    });
    const hookContent = `${qualityCommand}\n`;
    const files = [
      { fileName: rootManifestPath, content: packageContent },
      { fileName: preCommitHookPath, content: hookContent },
      { fileName: prePushHookPath, content: hookContent },
    ];

    expect(inspectRepositoryPolicy(files)).toEqual([]);
    const weakenedFiles = files.map((file) =>
      file.fileName === rootManifestPath
        ? {
            ...file,
            content: file.content.replace(strictKnipScript, looseKnipScript),
          }
        : file,
    );

    expect(inspectRepositoryPolicy(weakenedFiles)).toContainEqual(
      expect.objectContaining({
        message:
          "The dead-code lint command must disable Knip suppressions and treat config hints as errors.",
      }),
    );

    const missingLintIntegrity = files.map((file) =>
      file.fileName === rootManifestPath
        ? {
            ...file,
            content: JSON.stringify({
              scripts: {
                ...JSON.parse(file.content).scripts,
                lint: "eslint . --max-warnings=0",
              },
            }),
          }
        : file,
    );
    expect(inspectRepositoryPolicy(missingLintIntegrity)).toContainEqual(
      expect.objectContaining({
        message:
          "The lint command must execute the repository quality-integrity scanner.",
      }),
    );
  });

  it("requires the shared ESLint no-inline-config policy and error severities", () => {
    const config = `
      export default [{
        linterOptions: {
          ${enabledInlineConfigOption},
          reportUnusedDisableDirectives: "${errorSeverity}",
          reportUnusedInlineConfigs: "${errorSeverity}"
        },
        rules: {
          ${requiredJSDocTypeRule},
          ${requiredDocumentationCommentsRule},
          ${enabledExampleRule}
        }
      }];
    `;

    expect(inspectFlatEslintConfig(eslintConfigFile, config)).toEqual([]);
    expect(
      inspectFlatEslintConfig(
        eslintConfigFile,
        config.replace(enabledExampleRule, disabledExampleRule),
      ),
    ).toHaveLength(1);
    expect(
      inspectFlatEslintConfig(
        eslintConfigFile,
        config.replace(enabledInlineConfigOption, disabledInlineConfigOption),
      ),
    ).toHaveLength(1);
    expect(
      inspectFlatEslintConfig(
        eslintConfigFile,
        config.replace(requiredJSDocTypeRule, ""),
      ),
    ).toContainEqual(
      expect.objectContaining({
        message:
          "Required ESLint rule assignment is missing: nexsignvault/no-redundant-jsdoc-types",
      }),
    );
    expect(
      inspectFlatEslintConfig(
        eslintConfigFile,
        config.replace(requiredDocumentationCommentsRule, ""),
      ),
    ).toContainEqual(
      expect.objectContaining({
        message:
          "Required ESLint rule assignment is missing: nexsignvault/no-non-documentation-comments",
      }),
    );
  });

  it("rejects Knip ignore configuration in package manifests", () => {
    const packageContent = JSON.stringify({
      name: "example",
      knip: {
        [knipIgnoredDependencyOption]: ["eslint-import-resolver-typescript"],
      },
    });

    expect(
      inspectRepositoryPolicy([
        { fileName: "packages/example/package.json", content: packageContent },
        {
          fileName: preCommitHookPath,
          content: directHookContent,
        },
        {
          fileName: prePushHookPath,
          content: directHookContent,
        },
      ]),
    ).toEqual([
      expect.objectContaining({
        message: `Knip suppression configuration: knip.${knipIgnoredDependencyOption}`,
      }),
    ]);
  });

  it("allows unit tools and historical browser-testing documentation", () => {
    const files = [
      {
        fileName: rootManifestPath,
        content: JSON.stringify({
          scripts: {
            test: vitestRunCommand,
            "test:coverage": "vitest run --coverage",
          },
          devDependencies: {
            "@testing-library/react": "16.0.0",
            vitest: "5.0.0",
            storybook: "9.0.0",
          },
        }),
      },
      {
        fileName: frontendWorkspaceLockPath,
        content: [
          ...pnpmLockImporterHeader,
          "      vitest:",
          "        specifier: 5.0.0",
          "        version: 5.0.0",
        ].join("\n"),
      },
      {
        fileName: "frontend/docs/audits/old-e2e-results.md",
        content:
          "Historical Playwright results are retained as audit evidence.",
      },
    ];

    expect(
      inspectTestingStrategy(
        files,
        files.map(({ fileName }) => fileName),
      ),
    ).toEqual([]);
  });

  it("rejects hidden E2E paths and browser-test config conventions", () => {
    const paths = [
      "frontend/.ignored/e2e/create-envelope.spec.ts",
      "frontend/.local/playwright.config.ts",
    ];

    expect(inspectTestingStrategy([], paths)).toEqual([
      expect.objectContaining({
        fileName: paths[0],
        message: expect.stringContaining(unauthorizedTestingDiagnostic),
      }),
      expect.objectContaining({
        fileName: paths[1],
        message: expect.stringContaining(unauthorizedTestingDiagnostic),
      }),
    ]);
  });

  it("rejects browser test dependencies and non-unit package scripts", () => {
    const packagePath = "frontend/packages/example/package.json";
    const files = [
      {
        fileName: packagePath,
        content: JSON.stringify({
          devDependencies: {
            [playwrightTestPackageName]: "1.0.0",
            puppeteer: "1.0.0",
          },
          scripts: {
            "test:e2e": "playwright test",
            "test:unit": vitestRunCommand,
          },
        }),
      },
    ];

    expect(inspectTestingStrategy(files)).toEqual([
      expect.objectContaining({
        fileName: packagePath,
        message: expect.stringContaining(playwrightTestPackageName),
      }),
      expect.objectContaining({
        fileName: packagePath,
        message: expect.stringContaining("puppeteer"),
      }),
      expect.objectContaining({
        fileName: packagePath,
        message: expect.stringContaining("test:e2e"),
      }),
    ]);
  });

  it("rejects CI browser jobs and direct dependencies retained by the lockfile", () => {
    const lockPath = frontendWorkspaceLockPath;
    const workflowPath = ".github/workflows/e2e.yml";
    const files = [
      {
        fileName: lockPath,
        content: [
          ...pnpmLockImporterHeader,
          `      '${playwrightTestPackageName}':`,
          "        specifier: 1.0.0",
          "        version: 1.0.0",
          "---",
          pnpmLockVersionDeclaration,
          "snapshots: {}",
        ].join("\n"),
      },
      {
        fileName: workflowPath,
        content: [
          "name: E2E browser tests",
          "jobs:",
          "  e2e:",
          "    steps:",
          "      - name: Install browser",
          "        run: pnpm exec playwright install --with-deps",
          "      - uses: actions/upload-artifact@v4",
          "        with:",
          "          name: playwright-report",
        ].join("\n"),
      },
    ];
    const findings = inspectTestingStrategy(
      files,
      files.map(({ fileName }) => fileName),
    );

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: lockPath,
        message: expect.stringContaining(playwrightTestPackageName),
      }),
    );
    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: workflowPath,
        message: expect.stringContaining("automated testing job"),
      }),
    );
    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: workflowPath,
        message: expect.stringContaining("CI workflows"),
      }),
    );
  });

  it("ignores cached source paths deleted from the worktree", () => {
    const deletedSourcePath = "frontend/src/deleted-source.ts";

    withRepositoryRoot((rootDirectory) => {
      execFileSync("git", ["init", "--quiet"], {
        cwd: rootDirectory,
        env: isolatedGitEnvironment(),
      });
      mkdirSync("frontend/src", { recursive: true });
      writeFileSync(deletedSourcePath, emptyModuleFixtureSource);
      execFileSync("git", ["add", deletedSourcePath], {
        cwd: rootDirectory,
        env: isolatedGitEnvironment(),
      });
      rmSync(deletedSourcePath);

      expect(listRepositoryFiles(rootDirectory)).not.toContain(
        deletedSourcePath,
      );
    });
  });

  it("enumerates hidden and ignored repository paths without reading dependencies", () => {
    withRepositoryRoot((rootDirectory) => {
      mkdirSync("frontend/.ignored/e2e", { recursive: true });
      writeFileSync(hiddenBrowserTestFixturePath, emptyModuleFixtureSource);
      mkdirSync("frontend/node_modules/example", { recursive: true });
      writeFileSync(
        dependencyBrowserConfigFixturePath,
        emptyModuleFixtureSource,
      );
      const inventory = listTestingStrategyInventory(rootDirectory, []);

      expect(inventory.paths).toContain(hiddenBrowserTestFixturePath);
      expect(inventory.paths).not.toContain(dependencyBrowserConfigFixturePath);
    });
  });

  it("requires zero tolerated duplication and only generated-file scopes", () => {
    const config = {
      threshold: 1,
      ignore: [generatedDistPattern, "frontend/src/**"],
    };

    expect(
      inspectJscpdConfig(jscpdConfigFile, JSON.stringify(config)),
    ).toHaveLength(2);
    expect(
      inspectJscpdConfig(
        jscpdConfigFile,
        JSON.stringify({ threshold: 0, ignore: [generatedDistPattern] }),
      ),
    ).toEqual([]);
  });

  it("preserves strict TypeScript validation and lib checking", () => {
    const config = {
      compilerOptions: {
        strict: true,
        noImplicitAny: true,
        strictNullChecks: true,
        noUncheckedIndexedAccess: true,
        exactOptionalPropertyTypes: true,
        noImplicitReturns: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        skipLibCheck: true,
      },
    };

    expect(
      inspectTypeScriptConfig(
        "frontend/packages/typescript-config/base.json",
        JSON.stringify(config),
      ),
    ).toHaveLength(1);
  });

  it("rejects CI steps that continue after mandatory validation fails", () => {
    const findings = [];
    const commands = [];

    visitYaml(
      {
        jobs: {
          check: {
            steps: [
              { "continue-on-error": true, run: qualityCommand },
              { run: suppressionCommand },
            ],
          },
        },
      },
      qualityWorkflowFile,
      findings,
      commands,
    );

    expect(findings).toHaveLength(1);
    expect(commands).toContain(suppressionCommand);
  });

  it("requires mandatory gates only in quality workflows", () => {
    const codeqlWorkflow = [
      "name: CodeQL",
      "jobs:",
      "  analyze:",
      "    steps:",
      "      - run: codeql",
    ].join("\n");
    const qualityWorkflow = [
      "name: Quality",
      "jobs:",
      "  quality:",
      "    steps:",
      `      - run: ${qualityCommand}`,
    ].join("\n");
    const packageScripts = {
      quality: `${suppressionCommand} && pnpm agents:check`,
    };

    expect(
      inspectWorkflow(".github/workflows/codeql.yml", codeqlWorkflow),
    ).toEqual([]);
    expect(
      inspectWorkflow(qualityWorkflowFile, qualityWorkflow, packageScripts),
    ).toEqual([]);
    expect(inspectWorkflow(qualityWorkflowFile, qualityWorkflow)).toHaveLength(
      2,
    );
  });

  it("allows documented repository-wide entries and frontend-owned config", () => {
    const workspaceFiles = [
      ...frontendWorkspaceFiles,
      frontendEslintConfigPath,
      frontendMainSourcePath,
      contractsPackageManifestPath,
      canonicalOpenApiContractPath,
    ];
    const findings = withRepositoryRoot((rootDirectory) =>
      inspectWorkspaceBoundary(
        workspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      ),
    );

    expect(findings).toEqual([]);
  });

  it.each([
    {
      toolingDirectory: ".husky",
      createDirectory: () => mkdirSync("frontend/.husky"),
    },
    {
      toolingDirectory: ".github",
      createDirectory: () => mkdirSync("frontend/.github"),
    },
    {
      toolingDirectory: ".serena",
      createDirectory: () => mkdirSync("frontend/.serena"),
    },
    {
      toolingDirectory: ".vscode",
      createDirectory: () => mkdirSync("frontend/.vscode"),
    },
    {
      toolingDirectory: ".agents",
      createDirectory: () => mkdirSync("frontend/.agents"),
    },
  ])(
    "rejects duplicated repository-wide tooling under frontend: $toolingDirectory",
    ({ toolingDirectory, createDirectory }) => {
      const findings = withRepositoryRoot((rootDirectory) => {
        createDirectory();
        return inspectWorkspaceBoundary(
          frontendWorkspaceFiles,
          listRootDirectoryEntries(rootDirectory),
          rootDirectory,
        );
      });

      expect(findings).toContainEqual(
        expect.objectContaining({
          fileName: `frontend/${toolingDirectory}`,
          message: expect.stringContaining("Repository-wide tooling"),
        }),
      );
    },
  );

  it.each([
    {
      path: rootPackageManifestName,
      kind: fileEntryKind,
      expectedLocation: `./${rootManifestPath}`,
    },
    {
      path: "pnpm-lock.yaml",
      kind: fileEntryKind,
      expectedLocation: `./${frontendWorkspaceLockPath}`,
    },
    {
      path: "package-lock.json",
      kind: fileEntryKind,
      expectedLocation: `./${frontendWorkspaceLockPath}`,
    },
    {
      path: "pnpm-workspace.yaml",
      kind: fileEntryKind,
      expectedLocation: `./${frontendWorkspaceConfigPath}`,
    },
    {
      path: rootEslintConfigPath,
      kind: fileEntryKind,
      expectedLocation: frontendEslintConfigDestination,
    },
    {
      path: "tsconfig.json",
      kind: fileEntryKind,
      expectedLocation: "./frontend/tsconfig.json",
    },
    {
      path: ".stylelintrc.json",
      kind: fileEntryKind,
      expectedLocation: "./frontend/.stylelintrc.json",
    },
    {
      path: "go.mod",
      kind: fileEntryKind,
      expectedLocation: "./backend/go.mod",
    },
    {
      path: "dist",
      kind: directoryEntryKind,
      expectedLocation: "./frontend/dist/",
    },
    {
      path: "coverage",
      kind: directoryEntryKind,
      expectedLocation: "./frontend/coverage/",
    },
    {
      path: "test-results",
      kind: directoryEntryKind,
      expectedLocation: "./test-results/",
    },
  ])(
    "rejects root-owned application artifact $path",
    ({ path, kind, expectedLocation }) => {
      const findings = withRepositoryRoot((rootDirectory) =>
        inspectWorkspaceBoundary(
          frontendWorkspaceFiles,
          [...listRootDirectoryEntries(rootDirectory), { name: path, kind }],
          rootDirectory,
        ),
      );

      expect(findings).toContainEqual(
        expect.objectContaining({
          fileName: `${path}${kind === directoryEntryKind ? "/" : ""}`,
          message: expect.stringContaining(expectedLocation),
        }),
      );
    },
  );

  it("rejects root configurations duplicated by frontend-owned configs", () => {
    const workspaceFiles = [
      ...frontendWorkspaceFiles,
      rootEslintConfigPath,
      frontendEslintConfigPath,
    ];
    const findings = withRepositoryRoot((rootDirectory) =>
      inspectWorkspaceBoundary(
        workspaceFiles,
        [
          ...listRootDirectoryEntries(rootDirectory),
          { name: rootEslintConfigPath, kind: fileEntryKind },
        ],
        rootDirectory,
      ),
    );

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: rootEslintConfigPath,
        message: expect.stringContaining(frontendEslintConfigDestination),
      }),
    );
  });

  it("rejects unauthorized hidden root entries", () => {
    const findings = withRepositoryRoot((rootDirectory) =>
      inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        [
          ...listRootDirectoryEntries(rootDirectory),
          { name: unregisteredRootPolicyEntryName, kind: fileEntryKind },
          { name: "scratch-output", kind: directoryEntryKind },
        ],
        rootDirectory,
      ),
    );

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fileName: unregisteredRootPolicyEntryName,
          message: expect.stringContaining(rootAllowlistDiagnosticFragment),
        }),
        expect.objectContaining({
          fileName: "scratch-output/",
          message: expect.stringContaining(rootAllowlistDiagnosticFragment),
        }),
      ]),
    );
  });

  it("detects physically present root node_modules even when Git ignores it", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync("node_modules");
      execFileSync("git", ["init", "--quiet"], {
        cwd: rootDirectory,
        env: isolatedGitEnvironment(),
      });
      execFileSync("git", ["check-ignore", "--no-index", "node_modules"], {
        cwd: rootDirectory,
        env: isolatedGitEnvironment(),
        stdio: "ignore",
      });

      return inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      );
    });

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: nodeModulesEntryFileName,
        message: expect.stringContaining("./frontend/node_modules/"),
      }),
    );
  });

  it("rejects an empty backend placeholder", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync("backend");
      return inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      );
    });

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: "backend/",
        message: expect.stringContaining("Do not create an empty backend"),
      }),
    );
  });

  it("allows a backend only after Go implementation begins", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync("backend/cmd/server", { recursive: true });
      writeFileSync(backendGoModPath, "module example.test\n");
      writeFileSync(backendMainPath, "package main\n");

      return inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      );
    });

    expect(findings).toEqual([]);
  });

  it("requires the frontend workspace manifest and lockfile", () => {
    const findings = withRepositoryRoot((rootDirectory) =>
      inspectWorkspaceBoundary(
        [rootManifestPath, frontendWorkspaceConfigPath],
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      ),
    );

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: frontendWorkspaceLockPath,
        message: "Required frontend workspace file is missing.",
      }),
    );
  });

  it("rejects misplaced package code and non-data contract tooling", () => {
    const workspaceFiles = [
      ...frontendWorkspaceFiles,
      legacyPackageManifestPath,
      rootContractSourcePath,
    ];
    const findings = withRepositoryRoot((rootDirectory) =>
      inspectWorkspaceBoundary(
        workspaceFiles,
        [
          ...listRootDirectoryEntries(rootDirectory),
          { name: "packages", kind: directoryEntryKind },
        ],
        rootDirectory,
      ),
    );

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fileName: "packages/" }),
        expect.objectContaining({ fileName: legacyPackageManifestPath }),
        expect.objectContaining({ fileName: rootContractSourcePath }),
      ]),
    );
  });
  it("accepts an exact published Nex UI dependency and the frozen legacy vendor baseline", () => {
    expect(
      inspectNexUiConsumption([
        {
          fileName: rootManifestPath,
          content: JSON.stringify({
            dependencies: {
              "@nexglobalorg/nex-ui": "0.13.0",
            },
          }),
        },
      ]),
    ).toEqual([]);
    expect(
      inspectNexUiConsumption([
        {
          fileName: rootManifestPath,
          content: JSON.stringify({
            dependencies: {
              "@nex-ui/react": legacyVendoredTarballSpecifier,
            },
          }),
        },
        {
          fileName: activeVendorArtifactPath,
          content: "",
        },
      ]),
    ).toEqual([]);
  });

  it("rejects unpinned, aliased, conflicting, and newly vendored Nex UI dependencies", () => {
    for (const specifier of [
      "^0.13.0",
      "~0.13.0",
      "latest",
      "workspace:*",
      "file:vendor/nex-ui.tgz",
      "link:../nex-ui",
    ]) {
      expect(
        inspectNexUiConsumption([
          {
            fileName: rootManifestPath,
            content: JSON.stringify({
              dependencies: {
                "@gabrielalmeidaflores/nex-ui": specifier,
              },
            }),
          },
        ]),
      ).not.toEqual([]);
    }

    const obsoleteFindings = inspectNexUiConsumption([
      {
        fileName: rootManifestPath,
        content: JSON.stringify({
          dependencies: {
            "@gabrielalmeidaflores/nex-ui": "0.13.0",
          },
        }),
      },
    ]);
    expect(
      obsoleteFindings.map((finding) => finding.message).join("\n"),
    ).toContain(
      "Obsolete Nex UI package name @gabrielalmeidaflores/nex-ui is not authorized",
    );

    const conflictFindings = inspectNexUiConsumption([
      {
        fileName: rootManifestPath,
        content: JSON.stringify({
          dependencies: {
            "@nexglobalorg/nex-ui": "0.13.0",
            "@nex-ui/react": legacyVendoredTarballSpecifier,
          },
        }),
      },
    ]);
    expect(
      conflictFindings.map((finding) => finding.message).join("\n"),
    ).toContain("must not coexist");

    const newVendorFindings = inspectNexUiConsumption([
      {
        fileName: rootManifestPath,
        content: JSON.stringify({
          dependencies: {
            "@nex-ui/react": legacyVendoredTarballSpecifier,
          },
        }),
      },
      {
        fileName: "frontend/vendor/gabrielalmeidaflores-nex-ui-9.9.9.tgz",
        content: "",
      },
      {
        fileName: "frontend/vendor/nex-ui-react-0.9.4.tgz",
        content: "",
      },
    ]);
    expect(
      newVendorFindings.map((finding) => finding.message).join("\n"),
    ).toContain("New or unrecognized vendored Nex UI tarball is prohibited");

    const changedLegacy = inspectNexUiConsumption([
      {
        fileName: rootManifestPath,
        content: JSON.stringify({
          dependencies: {
            "@nex-ui/react": "file:vendor/other.tgz",
          },
        }),
      },
    ]);
    expect(
      changedLegacy.map((finding) => finding.message).join("\n"),
    ).toContain("vendored tarballs must not be added or refreshed");
  });

  it("enforces credential hygiene while allowing documented placeholders", () => {
    const literalToken = ["literal-token-value-", "123456"].join("");
    const githubToken = ["ghp_", "abcdefghijklmnopqrstuvwxyz123456"].join("");
    const privateKey = ["-----BEGIN ", "PRIVATE KEY-----"].join("");
    expect(
      inspectCredentialHygiene([
        {
          fileName: frontendNpmrcPath,
          content: [
            "@gabrielalmeidaflores:registry=https://npm.pkg.github.com",
            "//npm.pkg.github.com/:_authToken=${GH_PACKAGES_READ_TOKEN}",
          ].join("\n"),
        },
        {
          fileName: "frontend/docs/auth.md",
          content: "NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}",
        },
      ]),
    ).toEqual([]);

    const findings = inspectCredentialHygiene([
      {
        fileName: frontendNpmrcPath,
        content: ["//npm.pkg.github.com/:_authToken=", literalToken].join(""),
      },
      {
        fileName: "frontend/docs/token.md",
        content: ["token: ", githubToken].join(""),
      },
      {
        fileName: "frontend/docs/private.md",
        content: privateKey,
      },
      { fileName: "frontend/secrets/private.pem", content: "placeholder" },
      { fileName: "frontend/.env", content: "TOKEN=value" },
    ]);
    const report = findings
      .map(
        (finding) => `${finding.fileName}:${finding.line}: ${finding.message}`,
      )
      .join("\n");

    expect(report).toContain("Possible committed literal npm auth token");
    expect(report).toContain("Possible committed GitHub token");
    expect(report).toContain("Possible committed private key");
    expect(report).toContain(
      "frontend/secrets/private.pem:1: Credential-bearing file",
    );
    expect(report).toContain("frontend/.env:1: Credential-bearing file");
    expect(report).not.toContain(literalToken);
    expect(report).not.toContain(githubToken);
  });
});

describe("repository hygiene policy", () => {
  const validIgnore = [
    nodeModulesEntryFileName,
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
    dsStoreFileName,
    "/*/graphify-out/",
    "/graphify-out/20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]/",
    "**/graphify-out/cache/",
    "**/graphify-out/.graphify_build_state.json",
    "**/graphify-out/.graphify_partition_cache.json",
    "**/graphify-out/.graphify_labels.pending.json",
  ].join("\n");

  it("accepts required ignore rules and intentional artifacts", () => {
    expect(
      inspectRepositoryHygiene({
        gitIgnore: validIgnore,
        trackedPaths: [
          rootGraphPath,
          datedGraphSnapshotPath,
          readmeScreenshotPath,
          "frontend/packages/contracts/src/generated/api.ts",
          demoEnvironmentPath,
          activeVendorArtifactPath,
        ],
      }),
    ).toEqual([]);
  });

  it("reports an absent ignore file before tracked-artifact checks", () => {
    expect(
      inspectRepositoryHygiene({ gitIgnore: undefined, trackedPaths: [] }),
    ).toEqual([
      {
        fileName: gitIgnoreFileName,
        line: 1,
        message: "Root .gitignore must declare repository hygiene patterns.",
      },
    ]);
  });

  it("reports missing required and broad forbidden ignore rules", () => {
    const findings = inspectRepositoryHygiene({
      gitIgnore: "node_modules/\nfrontend/\n",
      trackedPaths: [],
    });
    const report = findings.map((finding) => finding.message).join("\n");

    expect(report).toContain(
      "Root .gitignore must retain required hygiene pattern: **/graphify-out/cache/",
    );
    expect(report).toContain(
      "Root .gitignore must retain required hygiene pattern: /*/graphify-out/",
    );
    expect(report).toContain(
      "Root .gitignore must not apply broad exclusion that hides intentional assets: frontend/",
    );
    expect(report).toContain(
      "Root .gitignore must retain required hygiene pattern: /.playwright-mcp/",
    );
    expect(report).toContain(
      "Root .gitignore must retain required hygiene pattern: /frontend/.cache/",
    );
  });

  it("rejects tracked Graphify caches, nested outputs, build state, and temporary screenshots", () => {
    const findings = inspectRepositoryHygiene({
      gitIgnore: validIgnore,
      trackedPaths: [
        "graphify-out/cache/ast/example.json",
        "graphify-out/.graphify_build_state.json",
        "graphify-out/.graphify_labels.pending.json",
        "frontend/graphify-out/graph.json",
        "backend/graphify-out/graph.json",
        ".playwright-progress-doc.png",
      ],
    });

    expect(findings).toHaveLength(6);
    for (const finding of findings) {
      expect(finding.message).toContain(trackedGeneratedArtifactMessage);
    }
  });

  it("rejects tracked disposable build, dependency, cache, report, and temporary artifacts", () => {
    const findings = inspectRepositoryHygiene({
      gitIgnore: validIgnore,
      trackedPaths: [
        "node_modules/pkg/index.js",
        "frontend/node_modules/pkg/index.js",
        "frontend/coverage/lcov.info",
        "frontend/packages/contracts/coverage/lcov.info",
        "frontend/packages/contracts/dist/index.js",
        "frontend/packages/contracts/tsconfig.tsbuildinfo",
        "frontend/dist/index.html",
        "frontend/storybook-static/index.html",
        "frontend/test-results/report.json",
        "frontend/playwright-report/index.html",
        "frontend/.cache/state.json",
        ".cache/root-state.json",
        dsStoreFileName,
        "frontend/.DS_Store",
        ".playwright-mcp/session/log.json",
        "frontend/.playwright-mcp/trace.zip",
        "frontend/.playwright-shot.webp",
        "frontend/.vite/deps/chunk.js",
        "frontend/.turbo/cache.json",
        "frontend/.next/build-manifest.json",
        ".npm/_cacache/index",
        ".husky/_/pre-commit",
        "frontend/tsconfig.tsbuildinfo",
        "frontend/debug.log",
        "frontend/archive.tgz",
        "frontend/archive.zip",
        "frontend/coverage-summary.out",
        "frontend/temp.tmp",
        "frontend/build.temp",
      ],
    });

    expect(findings).toHaveLength(29);
    for (const finding of findings) {
      expect(finding.message).toContain(trackedGeneratedArtifactMessage);
    }
  });

  it("preserves intentionally versioned generated artifacts and lockfiles", () => {
    expect(
      inspectRepositoryHygiene({
        gitIgnore: validIgnore,
        trackedPaths: [
          rootGraphPath,
          datedGraphSnapshotPath,
          generatedContractsPath,
          "frontend/public/mockServiceWorker.js",
          readmeScreenshotPath,
          "frontend/src/fixtures/sample.json",
          "contracts/openapi.yaml",
          rootManifestPath,
          frontendWorkspaceLockPath,
          demoEnvironmentPath,
          activeVendorArtifactPath,
        ],
      }),
    ).toEqual([]);
  });
});

describe("workflow actions policy", () => {
  /**
   * Workflow sources owned by the repository root.
   *
   * @remarks
   * The frontend workspace validates the canonical root workflows.
   *
   */
  const workflowSources = [
    readFileSync("../.github/workflows/codeql.yml", "utf8"),
    readFileSync(`../${qualityWorkflowFile}`, "utf8"),
  ];

  it("pins every action to a commit SHA with a version comment", () => {
    for (const source of workflowSources) {
      const usesLines = source
        .split("\n")
        .filter((line) => line.includes("uses:"));
      expect(usesLines.length).toBeGreaterThan(0);
      for (const line of usesLines) {
        expect(line).toMatch(/@[0-9a-f]{40} # v\d+$/u);
      }
    }
  });

  it("declares least-privilege permissions, timeouts, and concurrency", () => {
    for (const source of workflowSources) {
      const workflow = parseWorkflowYaml(source);
      expect(workflow.permissions).toBeTypeOf("object");
      expect(workflow.concurrency).toMatchObject({
        "cancel-in-progress": true,
      });
      for (const job of Object.values(workflow.jobs)) {
        expect(job.permissions).toBeTypeOf("object");
        expect(job["timeout-minutes"]).toBeTypeOf("number");
        expect(job["runs-on"]).toBe("ubuntu-latest");
      }
    }
  });

  it("passes raw commit-range event values to the central validator", () => {
    const workflow = parseWorkflowYaml(
      readFileSync(`../${qualityWorkflowFile}`, "utf8"),
    );
    const step = workflow.jobs.quality.steps.find(
      (candidate) =>
        candidate.name === "Validate implementation records and commit range",
    );
    expect(step).toBeDefined();
    expect(step["working-directory"]).toBe("frontend");
    expect(step.env).toEqual({
      BASE_SHA:
        "${{ github.event.pull_request.base.sha || github.event.before || '0000000000000000000000000000000000000000' }}",
      HEAD_SHA: "${{ github.event.pull_request.head.sha || github.sha }}",
      DEFAULT_BRANCH: "${{ github.event.repository.default_branch }}",
    });
    expect(step.run.trim()).toBe(
      'pnpm lint:commits -- "$BASE_SHA" "$HEAD_SHA"',
    );
    expect(step.run).not.toMatch(/(?:merge-base|cat-file\s+-e)/u);
  });
});

describe("nested .github directory policy", () => {
  it("ignores the root .github and dependency or generated subtrees", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync("frontend/node_modules/dependency/.github", {
        recursive: true,
      });
      mkdirSync("frontend/dist/.github", { recursive: true });
      mkdirSync("frontend/testdata/.github", { recursive: true });
      return inspectNestedGithubDirectories(rootDirectory);
    });

    expect(findings).toEqual([]);
  });

  it("reports nested .github directories below subdirectories", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync("frontend/.github/agents", { recursive: true });
      mkdirSync("frontend/packages/example/.github", { recursive: true });
      mkdirSync("frontend/src/.github", { recursive: true });
      return inspectNestedGithubDirectories(rootDirectory);
    });

    expect(findings.map((finding) => finding.fileName)).toEqual([
      "frontend/.github/",
      "frontend/packages/example/.github/",
      "frontend/src/.github/",
    ]);
    for (const finding of findings) {
      expect(finding.message).toContain(
        "Nested .github directories are not allowed outside the repository root",
      );
    }
  });
});

describe("repository configuration ownership", () => {
  it("accepts root repository configuration and frontend tool configuration", () => {
    const shimContent = new Map([
      [frontendCommitlintConfigPath, commitlintReexportContent],
    ]);
    const findings = inspectRepositoryConfigurationOwnership(
      [
        commitlintConfigPath,
        agentsConfigPath,
        ".agents/AGENTS.md",
        ".agents/skills/frontend-architecture/SKILL.md",
        preCommitHookPath,
        ".serena/project.yml",
        rootManifestPath,
        frontendNpmrcPath,
        "frontend/.stylelintrc.json",
        "frontend/.prettierignore",
        "frontend/.jscpd.json",
        "frontend/.dependency-cruiser.mjs",
        frontendEslintConfigPath,
        "frontend/vite.config.ts",
        "frontend/vitest.config.ts",
        frontendCommitlintConfigPath,
      ],
      shimContent,
    );

    expect(findings).toEqual([]);
  });

  it("reports missing root configuration and misplaced frontend configuration", () => {
    const findings = inspectRepositoryConfigurationOwnership([
      "frontend/.github/AGENTS.md",
      "frontend/.github/README.md",
      "frontend/.agents/AGENTS.md",
      "frontend/.husky/pre-commit",
      "frontend/.vscode/settings.json",
      "frontend/.serena/project.yml",
      "frontend/skills/frontend-architecture/SKILL.md",
      frontendCommitlintConfigPath,
      "frontend/agents.config.json",
    ]);
    const messages = findings.map((finding) => finding.message);

    expect(findings.map((finding) => finding.fileName)).toContain(
      commitlintConfigPath,
    );
    expect(findings.map((finding) => finding.fileName)).toContain(
      agentsConfigPath,
    );
    expect(messages).toContain(
      "Repository-wide GitHub configuration belongs in the repository-root .github/ directory.",
    );
    expect(messages).toContain(
      "Repository-wide Git hooks belong in the repository-root .husky/ directory.",
    );
    expect(messages).toContain(
      "Repository-owned AI skills belong in .agents/skills, not frontend/skills.",
    );
    expect(messages).toContain(
      "Repository-wide AI configuration belongs in the repository-root .agents/ directory.",
    );
    expect(messages).toContain(
      "Repository-wide Commitlint configuration belongs at the repository root: commitlint.config.mjs.",
    );
    expect(messages).toContain(
      "Repository-wide AI instruction registry belongs at the repository root: agents.config.json.",
    );
  });

  it("rejects a frontend Commitlint configuration that does not re-export the root config", () => {
    const findings = inspectRepositoryConfigurationOwnership(
      [commitlintConfigPath, agentsConfigPath, frontendCommitlintConfigPath],
      new Map([[frontendCommitlintConfigPath, invalidCommitlintShimContent]]),
    );
    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: frontendCommitlintConfigPath,
        message: expect.stringContaining(
          "Repository-wide Commitlint configuration belongs at the repository root",
        ),
      }),
    );
  });

  it("allows the root commitlint configuration entry", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      writeFileSync(commitlintConfigPath, invalidCommitlintShimContent);
      return inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      );
    });

    expect(findings).toEqual([]);
  });

  it("reports duplicate AI skills under frontend", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      mkdirSync(frontendSkillsPath);
      return inspectWorkspaceBoundary(
        frontendWorkspaceFiles,
        listRootDirectoryEntries(rootDirectory),
        rootDirectory,
      );
    });

    expect(findings).toContainEqual(
      expect.objectContaining({
        fileName: frontendSkillsPath,
        message: expect.stringContaining(".agents/skills"),
      }),
    );
  });
});

describe("monorepo ownership boundaries", () => {
  const canonicalContracts = [
    canonicalOpenApiContractPath,
    canonicalErrorCodesPath,
  ];
  const generatedContracts = [
    generatedContractsPath,
    "frontend/packages/contracts/src/generated/error-codes.generated.ts",
  ];
  const validOwnershipPaths = [
    ...canonicalContracts,
    ...generatedContracts,
    "contracts/AGENTS.md",
    contractsPackageManifestPath,
    frontendMainSourcePath,
    "frontend/docs/engineering/quality-gates.md",
    "frontend/CHANGELOG.md",
    "frontend/docs/implementation-plan/0106-repository-configuration-ownership.md",
    "AGENTS.md",
    "README.md",
    contributingPath,
    securityPath,
  ];

  it("accepts canonical contract sources, generated artifacts, and frontend ownership", () => {
    expect(inspectMonorepoOwnership(validOwnershipPaths)).toEqual([]);
  });

  it("reports missing canonical contract sources and generated artifacts", () => {
    const findings = inspectMonorepoOwnership([
      ...generatedContracts,
      rootManifestPath,
    ]);
    const messages = findings.map((finding) => finding.message);

    expect(messages).toContain(
      "Canonical API contract source is missing at the repository root: contracts/openapi/envelopes.yaml.",
    );
    expect(messages).toContain(
      "Canonical API contract source is missing at the repository root: contracts/errors/error-codes.json.",
    );

    const missingGenerated = inspectMonorepoOwnership([
      ...canonicalContracts,
      rootManifestPath,
    ]).map((finding) => finding.message);
    expect(missingGenerated).toContain(
      "Generated TypeScript contract artifact is missing from the frontend contracts package: frontend/packages/contracts/src/generated/envelopes.generated.ts.",
    );
  });

  it("rejects contract tooling, duplicated frontend contracts, and misplaced frontend docs", () => {
    const findings = inspectMonorepoOwnership([
      ...canonicalContracts,
      ...generatedContracts,
      rootContractsManifestPath,
      "contracts/scripts/build.mjs",
      "contracts/tsconfig.json",
      "frontend/openapi.yaml",
      "frontend/docs/api/openapi.json",
      "frontend/packages/example/v1.openapi.yaml",
      "frontend/error-codes.json",
      "CHANGELOG.md",
      "docs/engineering.md",
      "implementation-plan/0001-plan.md",
    ]);
    const messages = findings.map((finding) => finding.message);

    expect(
      findings.some(
        (finding) => finding.fileName === rootContractsManifestPath,
      ),
    ).toBe(true);
    expect(messages).toContain(
      "Root contracts/ owns only language-independent API sources; tooling and generated code belong under frontend/.",
    );
    expect(messages).toContain(
      "Canonical API contracts belong to repository-root contracts/; do not duplicate manually maintained OpenAPI or error-code sources under frontend/.",
    );
    expect(messages).toContain(
      "The frontend CHANGELOG belongs under frontend/.",
    );
    expect(messages).toContain(
      "Frontend documentation belongs under frontend/docs, not the repository root.",
    );
    expect(messages).toContain(
      "Frontend implementation plans belong under frontend/docs/implementation-plan, not the repository root.",
    );
  });

  it("rejects frontend pnpm tooling inside the future backend while allowing backend sources", () => {
    const findings = inspectMonorepoOwnership([
      ...canonicalContracts,
      ...generatedContracts,
      "backend/package.json",
      "backend/pnpm-lock.yaml",
      "backend/node_modules/pkg/index.js",
      backendGoModPath,
      backendMainPath,
    ]);
    const messages = findings.map((finding) => finding.message);

    expect(messages).toContain(
      "The future backend owns backend-specific configuration and must not duplicate frontend pnpm workspace files or dependencies.",
    );
    expect(
      findings.every(
        (finding) =>
          finding.fileName.startsWith("backend/p") ||
          finding.fileName.startsWith("backend/node_modules"),
      ),
    ).toBe(true);
  });
});

/**
 * Writes minimal files satisfying deterministic delivery-standard markers.
 *
 * @remarks
 * Used only by positive and negative delivery-standard tests.
 *
 * @returns Nothing; writes fixture files into the current fixture root.
 *
 */
function writeDeliveryStandardFixture() {
  mkdirSync("frontend/docs/engineering", { recursive: true });
  mkdirSync("frontend/docs/implementation-plan", { recursive: true });
  mkdirSync(".github", { recursive: true });
  writeFileSync(
    deliveryWorkflowPath,
    [
      "## Permanent tool-independent delivery standard",
      "Create a dedicated branch; never implement directly on `main`.",
      "Run applicable planning skills and independently review the implementation plan.",
      "Execute real Husky hooks; never use `--no-verify`, lint suppressions or validation bypasses.",
      "Leave the PR open and ready for manual owner merge; never automatically merge or enable auto-merge.",
      "After the owner merges, verify actual `main` CI, synchronize safely and finalize implementation delivery evidence.",
    ].join("\n"),
  );
  writeFileSync(
    deliveryTemplatePath,
    [
      implementationWorkflowHeading,
      "5. Obtain independent plan review before implementation.",
      "13. Execute real Husky hooks; never use --no-verify or validation bypasses.",
      "17. Leave the pull request open for manual owner merge; never automatically merge.",
      "18. After owner merge, verify actual main CI, synchronize safely and finalize delivery evidence.",
    ].join("\n"),
  );
  writeFileSync(
    deliveryPullRequestPath,
    [
      "## Validation evidence",
      "## Independent review and merge ownership",
      "reviewed HEAD/base and required CI checks",
      "Never automatically merge",
      "Implementation: IMP-###",
    ].join("\n"),
  );
}

describe("permanent delivery standard", () => {
  it("accepts the required workflow, implementation template and pull request markers", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      writeDeliveryStandardFixture(rootDirectory);
      return inspectDeliveryStandard(rootDirectory);
    });
    expect(findings).toEqual([]);
  });

  it("rejects missing template, PR template and manual-merge markers", () => {
    const findings = withRepositoryRoot((rootDirectory) => {
      writeDeliveryStandardFixture(rootDirectory);
      writeFileSync(deliveryTemplatePath, `${implementationWorkflowHeading}\n`);
      writeFileSync(
        deliveryPullRequestPath,
        "## Validation evidence\nImplementation: IMP-###\n",
      );
      rmSync(deliveryWorkflowPath);
      return inspectDeliveryStandard(rootDirectory);
    });
    const messages = findings.map((finding) => finding.message);
    expect(messages).toContain(
      "Missing required implementation template marker: 17. Leave the pull request open for manual owner merge; never automatically merge.",
    );
    expect(messages).toContain(
      "Missing required pull request template marker: Never automatically merge",
    );
    expect(messages).toContain(
      `Missing required delivery governance file: ${deliveryWorkflowPath}.`,
    );
  });
});
