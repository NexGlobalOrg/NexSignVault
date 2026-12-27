import { globSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import ts from "typescript";

/**
 * Approved responsibility directories directly under `scripts/`.
 *
 * @remarks
 * Adding a category is an explicit structural decision recorded in an
 * implementation record and in `scripts/AGENTS.md`.
 *
 */
export const allowedScriptDirectories = new Set([
  "build",
  "design",
  "documentation",
  "governance",
  "shared",
]);

/**
 * Layout of the frontend workspace relative to its repository root.
 *
 * @remarks
 * Configuration files live in the frontend workspace while the Git hooks and
 * workflows live at the repository root.
 *
 */
const configurationPatterns = [
  "frontend/package.json",
  "frontend/vitest.config.ts",
  "frontend/vitest.base.config.ts",
  "frontend/tsconfig.json",
  "frontend/tsconfig.app.json",
  "frontend/tsconfig.node.json",
  "frontend/vite.config.ts",
  "frontend/.dependency-cruiser.mjs",
  "frontend/scripts/**/*.mjs",
  "frontend/scripts/**/*.ts",
  ".husky/*",
  ".github/workflows/*.yml",
];

/**
 * Allowed characters of a kebab-case segment without nested quantifiers.
 *
 * @remarks
 * Separator placement is validated separately by `isKebabCase`.
 *
 */
const kebabCaseCharacterPattern = /^[a-z0-9-]+$/u;
/**
 * Prefixes that signal an unnamed responsibility instead of an action.
 *
 * @remarks
 * Generic names hide ownership, so the validator rejects them outright.
 *
 */
const forbiddenNamePattern =
  /^(?:check|utils?|helpers?|common|main)(?:-|\.|$)/u;
/**
 * Extensions accepted for executable repository scripts.
 *
 * @remarks
 * JavaScript modules and TypeScript sources are the only supported scripts;
 * declarations use the sibling `d.mts` suffix.
 *
 */
const scriptFilePattern = /\.(?:mjs|ts)$/u;
/**
 * Suffix identifying colocated unit tests exempt from reference checks.
 *
 * @remarks
 * Tests import their implementation, so they never name their own file.
 *
 */
const testFilePattern = /\.test\.(?:mjs|ts)$/u;
/**
 * Matches script paths mentioned in configuration, hooks, and workflows.
 *
 * @remarks
 * A negated character class avoids ambiguous backtracking on long paths.
 *
 */
const configurationReferencePattern = /scripts\/[^\s"'`)]*/gu;

/**
 * Reports whether a value is a lowercase kebab-case segment.
 *
 * @remarks
 * Verification rejects empty, repeated, leading, and trailing separators.
 *
 * @param value - Candidate directory or file-name segment.
 *
 * @returns Whether the value is a valid kebab-case segment.
 *
 */
function isKebabCase(value) {
  return (
    typeof value === "string" &&
    kebabCaseCharacterPattern.test(value) &&
    !value.startsWith("-") &&
    !value.endsWith("-") &&
    !value.includes("--")
  );
}

/**
 * Validates one script path against the organization and naming standard.
 *
 * @remarks
 * Only `AGENTS.md` may live directly under `scripts/`; every other file must
 * sit in an approved kebab-case category with a descriptive name.
 *
 * @param path - Script path relative to the `scripts` directory.
 *
 * @returns Findings for the supplied path.
 *
 */
export function validateScriptPath(path) {
  const findings = [];
  const segments = path.split("/");
  const fileName = segments.at(-1);
  if (segments.length === 1) {
    if (fileName !== "AGENTS.md") {
      findings.push(
        `Executable script must not live in the scripts root: scripts/${fileName}.`,
      );
    }
    return findings;
  }
  const directory = segments[0];
  if (!allowedScriptDirectories.has(directory)) {
    findings.push(
      `Script directory is not an approved category: scripts/${directory}.`,
    );
  }
  if (!isKebabCase(directory)) {
    findings.push(
      `Script directory must use kebab-case: scripts/${directory}.`,
    );
  }
  if (segments.length > 2) {
    findings.push(`Keep script nesting shallow: scripts/${path}.`);
  }
  if (fileName === "AGENTS.md") return findings;
  if (!scriptFilePattern.test(fileName)) {
    findings.push(`Script files must end in .mjs or .ts: scripts/${path}.`);
    return findings;
  }
  const stem = fileName.replace(/\.(?:mjs|ts)$/u, "").replace(/\.test$/u, "");
  if (!isKebabCase(stem)) {
    findings.push(`Script file name must use kebab-case: scripts/${path}.`);
  }
  if (forbiddenNamePattern.test(stem)) {
    findings.push(
      `Script name must state its action instead of a generic name: scripts/${path}.`,
    );
  }
  return findings;
}

/**
 * Validates the script inventory, references, and orphaned tooling.
 *
 * @remarks
 * Tests are exempt from the reference requirement; every other script must be
 * named by configuration or imported by another script.
 *
 * @param options - Inventory and text sources for validation.
 *
 * @param options.paths - Script paths relative to the `scripts` directory.
 *
 * @param options.configurationText - Concatenated configuration and hook text.
 *
 * @param options.scriptTexts - Script path to source text map.
 *
 * @returns Actionable findings; an empty array means the standard is met.
 *
 */
export function validateScriptOrganization({
  paths,
  configurationText,
  scriptTexts,
}) {
  const known = new Set([...paths, "AGENTS.md"]);
  return [
    ...paths.flatMap((path) => validateScriptPath(path)),
    ...collectMissingScriptFindings(configurationText, known),
    ...collectOrphanedScriptFindings(paths, configurationText, scriptTexts),
  ];
}

/**
 * Finds script paths mentioned by configuration that do not exist.
 *
 * @remarks
 * Glob patterns are skipped because they describe file sets, not references.
 *
 * @param configurationText - Concatenated configuration and hook text.
 *
 * @param known - Script paths relative to the `scripts` directory.
 *
 * @returns Findings for unresolved script references.
 *
 */
function collectMissingScriptFindings(configurationText, known) {
  const findings = [];
  for (const match of configurationText.matchAll(
    configurationReferencePattern,
  )) {
    const candidate = match[0].replace(/[.)]+$/u, "");
    if (candidate.includes("*")) continue;
    if (!known.has(candidate.slice("scripts/".length))) {
      findings.push(`Configuration references a missing script: ${candidate}.`);
    }
  }
  return findings;
}

/**
 * Finds scripts that no configuration or other script refers to.
 *
 * @remarks
 * Tests and instruction files are skipped because they never name themselves.
 *
 * @param paths - Script paths relative to the `scripts` directory.
 *
 * @param configurationText - Concatenated configuration and hook text.
 *
 * @param scriptTexts - Script path to source text map.
 *
 * @returns Findings for orphaned scripts.
 *
 */
function collectOrphanedScriptFindings(paths, configurationText, scriptTexts) {
  const findings = [];
  for (const path of paths) {
    const fileName = path.split("/").at(-1);
    if (fileName === "AGENTS.md" || testFilePattern.test(fileName)) continue;
    const otherTexts = [...scriptTexts.entries()]
      .filter(([other]) => other !== path)
      .map(([, text]) => text)
      .join("\n");
    if (!`${configurationText}\n${otherTexts}`.includes(fileName)) {
      findings.push(
        `Script is not referenced by configuration or code: scripts/${path}.`,
      );
    }
  }
  return findings;
}

/**
 * Reads the repository scripts and configuration for validation.
 *
 * @remarks
 * Repository-relative glob patterns keep file discovery independent of the
 * current workspace directory.
 *
 * @returns Findings for the repository scripts directory.
 *
 */
export function inspectScriptOrganization() {
  const filePaths = configurationPatterns
    .flatMap((pattern) => globSync(pattern, { cwd: ".." }))
    .sort();
  const paths = [];
  const scriptTexts = new Map();
  let configurationText = "";
  for (const filePath of filePaths) {
    const content = ts.sys.readFile(resolve("..", filePath)) ?? "";
    if (filePath.startsWith("frontend/scripts/")) {
      const scriptPath = filePath.slice("frontend/scripts/".length);
      paths.push(scriptPath);
      scriptTexts.set(scriptPath, content);
      continue;
    }
    configurationText += `\n${content}`;
  }
  return validateScriptOrganization({
    configurationText,
    paths: paths.sort(),
    scriptTexts,
  });
}

/**
 * Reports findings and sets the process exit status when validation fails.
 *
 * @remarks
 * Findings name the offending path so the correction is actionable.
 *
 * @returns No value; writes the result to standard output or error.
 *
 */
function main() {
  const findings = inspectScriptOrganization();
  if (findings.length > 0) {
    for (const finding of findings) process.stderr.write(`- ${finding}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    "Scripts follow the repository organization standard.\n",
  );
}

/**
 * Script path supplied by Node for determining direct execution.
 *
 * @remarks
 * It is absent when the module is imported by tests.
 *
 */
const invokedFile = process.argv[1];
/**
 * Whether this module is the script Node was asked to execute.
 *
 * @remarks
 * Imports expose pure inspection helpers without starting the repository
 * validation process.
 *
 */
const isDirectExecution =
  invokedFile !== undefined &&
  import.meta.url === pathToFileURL(resolve(invokedFile)).href;

if (isDirectExecution) {
  main();
}
