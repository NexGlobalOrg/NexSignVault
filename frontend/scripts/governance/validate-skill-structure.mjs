import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";
import { parse as parseYaml } from "yaml";

/**
 * Absolute path to the repository root, independent of the caller's directory.
 *
 * @remarks
 * Skill indexes remain inside the frontend workspace while validation runs
 * from the repository root.
 *
 */
const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
/**
 * Maximum permitted physical line count for a skill instruction file.
 *
 * @remarks
 * The limit keeps activation guidance concise and delegated detail linkable.
 *
 */
const maximumSkillLines = 200;
/**
 * Sections required in every skill workflow.
 *
 * @remarks
 * These headings make activation, implementation, validation, and ownership
 * guidance discoverable and consistent.
 *
 */
const requiredSkillSections = [
  "## When to activate",
  "## Prerequisites",
  "## Implementation workflow",
  "## Prohibited patterns",
  "## Related skills",
  "## Validation and remediation",
  "## Boundaries",
  "## Definition of done",
  "## Evidence",
];
/**
 * Lifecycle phases that must appear in the activation matrix.
 *
 * @remarks
 * The matrix selects directly relevant skills for each phase rather than
 * requiring every skill for every task.
 *
 */
const lifecycleActivationPhases = [
  "Initial analysis",
  "Architecture discovery",
  "Implementation planning",
  "Independent plan review",
  "Branch preparation",
  "Implementation",
  "Unit testing",
  "Independent implementation review",
  "Documentation",
  "Security review",
  "Canonical quality validation",
  "Commit preparation",
  "Pull request creation",
  "Independent PR review",
  "CI validation",
  "Post-merge verification",
];
/**
 * Repository-relative path to the validation traceability matrix.
 *
 * @remarks
 * The matrix connects requirements to skills, documentation, enforcement,
 * commands, tests, and semantic-review limits.
 *
 */
const traceabilityDocumentPath =
  "frontend/docs/engineering/SKILL_VALIDATION_TRACEABILITY.md";
/**
 * Pattern detecting obsolete skill roots inside skill documents.
 *
 * @remarks
 * Only `.agents/skills` is canonical; legacy paths are rejected.
 *
 */
const obsoleteSkillReferencePattern =
  /\.github\/(?:skills|agents)|\.opencode\/skills/i;
/**
 * Built-in pnpm commands excluded from package-script validation.
 *
 * @remarks
 * Tokens such as `pnpm exec` and `pnpm install` are not package scripts.
 *
 */
const pnpmBuiltinCommands = new Set([
  "add",
  "dlx",
  "exec",
  "install",
  "run",
  "update",
  "why",
]);
/**
 * Reference labels every repository skill must declare.
 *
 * @remarks
 * Each declaration must reference at least one existing repository-relative
 * validation script, configuration file, or regression test.
 *
 */
const requiredSkillReferenceLabels = [
  "Validation scripts",
  "Configuration files",
  "Regression tests",
];
/**
 * Allowed ownership prefixes for repository-owned skill names.
 *
 * @remarks
 * Frontend capabilities use `frontend-`, cross-cutting repository capabilities
 * use `repository-`, and `backend-` is reserved for a future backend
 * application.
 *
 */
const skillNamePrefixes = new Set(["frontend", "repository", "backend"]);

/**
 * Reports whether a skill name uses an approved ownership prefix.
 *
 * @remarks
 * The whole identifier must be kebab-case and its first segment must be an
 * approved ownership prefix with at least one descriptor segment.
 *
 * @param name - Skill metadata identifier.
 *
 * @returns Whether the identifier carries an approved ownership prefix.
 *
 */
function hasSkillOwnershipPrefix(name) {
  const [prefix, ...segments] = name.split("-");
  return skillNamePrefixes.has(prefix) && segments.length > 0;
}
/**
 * Marker file that proves a backend application exists.
 *
 * @remarks
 * The reserved `backend-` prefix is rejected while this marker is absent.
 *
 */
const backendApplicationMarker = "backend/go.mod";
/**
 * Root OpenCode discovery configuration filename.
 *
 * @remarks
 * Its `skills` array must point at the canonical `.agents/skills` tree.
 *
 */
const discoveryConfigFileName = "opencode.jsonc";
/**
 * Top-level keys allowed in repository-specific OpenCode configuration.
 *
 * @remarks
 * Shared orchestration belongs in global or workspace configuration files.
 *
 */
const allowedProjectOpenCodeKeys = new Set(["$schema", "skills", "mcp"]);
/**
 * Shared global MCP server names rejected from repository configuration.
 *
 * @remarks
 * These servers are owned by the user-global OpenCode configuration.
 *
 */
const sharedGlobalMcpServerNames = new Set([
  "web-search",
  "playwright",
  "ms365",
]);
/**
 * Repository-relative path to the canonical skill activation matrix.
 *
 * @remarks
 * The matrix must list every skill and every lifecycle phase.
 *
 */
const activationMatrixPath = ".agents/skills/SKILL_ACTIVATION.md";
/**
 * Repository paths for the canonical skill catalog and activation matrix.
 *
 * @remarks
 * Both indexes must list exactly the skills discovered in the repository.
 *
 */
const skillIndexes = [".agents/skills/README.md", activationMatrixPath];
/**
 * Markers required in the skill validation traceability matrix.
 *
 * @remarks
 * These markers ensure the matrix documents ownership, enforcement, tests,
 * and the automated-versus-semantic boundary.
 *
 */
const traceabilityMarkers = [
  "Owning skill",
  "Enforcement",
  "Positive and negative tests",
  "Automated vs semantic validation",
];

/**
 * Parses YAML frontmatter from one skill document.
 *
 * @remarks
 * Parsing failures are returned as findings instead of being treated as
 * missing metadata or successful validation.
 *
 * @param fileName - Repository-relative skill path for the diagnostic.
 *
 * @param content - Complete skill document.
 *
 * @returns Parsed metadata and findings for missing or invalid frontmatter.
 *
 */
function parseSkillMetadata(fileName, content) {
  const frontmatterMatch = content.match(
    /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/,
  );

  if (frontmatterMatch === null) {
    return {
      metadata: undefined,
      findings: [`${fileName} is missing YAML frontmatter.`],
    };
  }

  try {
    const metadata = parseYaml(frontmatterMatch[1]);
    const hasMetadataObject =
      metadata !== null &&
      typeof metadata === "object" &&
      !Array.isArray(metadata);

    if (!hasMetadataObject) {
      return {
        metadata: undefined,
        findings: [`${fileName} frontmatter must be a YAML mapping.`],
      };
    }

    return { metadata, findings: [] };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);

    return {
      metadata: undefined,
      findings: [`${fileName} has invalid YAML frontmatter: ${detail}`],
    };
  }
}

/**
 * Validates one skill's metadata, structure, and physical line count.
 *
 * @remarks
 * The skill name must match its containing directory so indexes can use stable
 * identifiers.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns Parsed metadata, when valid, and all skill-specific findings.
 *
 */
export function inspectSkillDocument(fileName, content) {
  const pathMatch = fileName.match(
    /^\.agents\/skills\/([a-z0-9-]+)\/SKILL\.md$/,
  );
  const { metadata, findings: metadataFindings } = parseSkillMetadata(
    fileName,
    content,
  );
  const expectedName = pathMatch?.[1];
  const pathFindings =
    pathMatch === null
      ? [`${fileName} must be stored at .agents/skills/<name>/SKILL.md.`]
      : [];
  const findings = [
    ...inspectSkillLineLimit(fileName, content),
    ...pathFindings,
    ...metadataFindings,
    ...inspectSkillMetadata(fileName, expectedName, metadata),
    ...inspectSkillSections(fileName, content),
    ...inspectSkillReferenceDeclarations(fileName, content),
    ...inspectSkillReferencePolicy(fileName, content),
  ];

  return { metadata, findings };
}

/**
 * Rejects obsolete skill paths and retired workflow guidance in a skill.
 *
 * @remarks
 * Repository-owned skills use only `.agents/skills` and must not carry stale
 * references that bypass the canonical layout or introduce removed tooling.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns Findings for obsolete paths or retired guidance.
 *
 */
function inspectSkillReferencePolicy(fileName, content) {
  const findings = [];
  if (obsoleteSkillReferencePattern.test(content)) {
    findings.push(
      `${fileName} references an obsolete skill path outside .agents/skills.`,
    );
  }
  if (/flowgraph/i.test(content)) {
    findings.push(
      `${fileName} must not reference obsolete FlowGraph guidance.`,
    );
  }
  return findings;
}

/**
 * Finds one non-empty skill reference declaration by label.
 *
 * @remarks
 * Declaration lines use the exact prefix `<label>:` and contain backticked
 * repository-relative paths.
 *
 * @param content - Complete skill document.
 *
 * @param label - Required declaration label.
 *
 * @returns Trimmed declaration text, or undefined when absent or empty.
 *
 */
function findSkillReferenceDeclaration(content, label) {
  const prefix = `${label}:`;
  const line = content
    .split(/\r?\n/)
    .find((candidate) => candidate.startsWith(prefix));
  const value = line?.slice(prefix.length).trim();
  return value === "" ? undefined : value;
}

/**
 * Validates that a skill declares validation, configuration and test references.
 *
 * @remarks
 * Declaration presence and backticked token requirements are checked here;
 * repository path existence is checked against the real repository in
 * `runCheck`.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns Findings for missing or empty reference declarations.
 *
 */
function inspectSkillReferenceDeclarations(fileName, content) {
  const findings = [];
  for (const label of requiredSkillReferenceLabels) {
    const declaration = findSkillReferenceDeclaration(content, label);
    if (declaration === undefined) {
      findings.push(`${fileName} is missing ${label} declarations.`);
      continue;
    }
    const referencedPaths = [...declaration.matchAll(/`([^`]+)`/g)];
    if (referencedPaths.length === 0) {
      findings.push(
        `${fileName} ${label} must reference at least one repository path.`,
      );
    }
  }
  return findings;
}

/**
 * Checks the physical line count of a skill document.
 *
 * @remarks
 * A final newline terminates the last physical line and is not an extra line.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns A finding when the document exceeds the configured maximum.
 *
 */
function inspectSkillLineLimit(fileName, content) {
  const physicalLines = content.split(/\r?\n/);

  if (physicalLines.at(-1) === "") {
    physicalLines.pop();
  }

  const isWithinLineLimit = physicalLines.length <= maximumSkillLines;

  return isWithinLineLimit
    ? []
    : [`${fileName} exceeds the ${maximumSkillLines}-physical-line limit.`];
}

/**
 * Validates the skill name and description in parsed frontmatter.
 *
 * @remarks
 * The metadata name must be kebab-case and equal the containing directory.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param expectedName - Name derived from the skill directory.
 *
 * @param metadata - Parsed YAML mapping, when available.
 *
 * @returns Findings for invalid, mismatched, or missing metadata values.
 *
 */
function inspectSkillMetadata(fileName, expectedName, metadata) {
  if (metadata === undefined) {
    return [];
  }

  const findings = [];
  const isNameString = typeof metadata.name === "string";
  const isNameValid = isNameString && isKebabCaseName(metadata.name);
  const isDescriptionValid =
    typeof metadata.description === "string" &&
    metadata.description.trim().length > 0;

  if (!isNameValid) {
    findings.push(`${fileName} must declare a kebab-case name.`);
  } else if (!hasSkillOwnershipPrefix(metadata.name)) {
    findings.push(
      `${fileName} metadata name must use a frontend-, repository-, or backend- kebab-case prefix.`,
    );
  } else if (expectedName !== undefined && metadata.name !== expectedName) {
    findings.push(
      `${fileName} metadata name must match its directory (${expectedName}).`,
    );
  }

  if (!isDescriptionValid) {
    findings.push(`${fileName} must declare a non-empty description.`);
  }

  return findings;
}

/**
 * Determines whether a skill identifier follows kebab-case naming.
 *
 * @remarks
 * Names use lowercase alphanumeric segments separated by single hyphens.
 *
 * @param name - Parsed skill identifier.
 *
 * @returns Whether every segment is valid and non-empty.
 *
 */
function isKebabCaseName(name) {
  const hasInvalidHyphen =
    name.startsWith("-") || name.endsWith("-") || name.includes("--");

  if (hasInvalidHyphen) {
    return false;
  }

  return name.split("-").every((segment) => /^[a-z0-9]+$/.test(segment));
}

/**
 * Checks that a skill contains each required workflow heading.
 *
 * @remarks
 * The headings expose activation, implementation, validation, and boundaries.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns One finding for each missing required heading.
 *
 */
function inspectSkillSections(fileName, content) {
  const missingSections = requiredSkillSections.filter(
    (section) => !content.includes(section),
  );

  return missingSections.map(
    (section) => `${fileName} is missing the required section "${section}".`,
  );
}

/**
 * Validates a catalog or activation matrix against discovered skill names.
 *
 * @remarks
 * Index links use paths relative to their containing file and must list each
 * skill exactly once.
 *
 * @param fileName - Repository-relative catalog or matrix path.
 *
 * @param content - Complete Markdown index.
 *
 * @param expectedSkillNames - Sorted names discovered from skill metadata.
 *
 * @returns Missing, duplicate, or stale skill-link findings.
 *
 */
export function inspectSkillIndex(fileName, content, expectedSkillNames) {
  const linkedSkillNames = [
    ...content.matchAll(/\]\(\.\/([a-z0-9-]+)\/SKILL\.md\)/g),
  ].map((match) => match[1]);
  const uniqueLinkedNames = new Set(linkedSkillNames);
  const expectedNames = new Set(expectedSkillNames);
  const findings = [];
  const hasDuplicateLinks = uniqueLinkedNames.size !== linkedSkillNames.length;

  if (hasDuplicateLinks) {
    findings.push(`${fileName} contains duplicate skill links.`);
  }

  for (const linkedName of uniqueLinkedNames) {
    if (!expectedNames.has(linkedName)) {
      findings.push(`${fileName} links to unknown skill "${linkedName}".`);
    }
  }

  for (const expectedName of expectedNames) {
    if (!uniqueLinkedNames.has(expectedName)) {
      findings.push(`${fileName} is missing skill "${expectedName}".`);
    }
  }

  return findings;
}

/**
 * Lists every repository skill document, including untracked new skills.
 *
 * @remarks
 * Git enumeration applies the repository's standard ignored-file behavior.
 *
 * @returns Sorted repository-relative SKILL.md paths.
 *
 * @throws {Error} When Git cannot enumerate workspace files.
 *
 */
function listSkillFiles() {
  return execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: repositoryRoot, encoding: "utf8" },
  )
    .split("\0")
    .filter(
      (fileName) =>
        (fileName === "SKILL.md" || fileName.endsWith("/SKILL.md")) &&
        ts.sys.fileExists(resolve(repositoryRoot, fileName)),
    )
    .sort();
}
/**
 * Reports skill definitions stored outside the canonical repository tree.
 *
 * @remarks
 * Duplicate definitions in legacy, `.opencode`, or frontend directories
 * conflict with `.agents/skills/<name>/SKILL.md`.
 *
 * @param skillFiles - Repository-relative SKILL.md paths.
 *
 * @returns Findings for non-canonical skill definitions.
 *
 */
export function inspectSkillLocations(skillFiles) {
  return skillFiles
    .filter(
      (fileName) =>
        !/^\.agents\/skills\/[a-z0-9-]+\/SKILL\.md$/u.test(fileName),
    )
    .map(
      (fileName) =>
        `Skill definition must be stored at .agents/skills/<name>/SKILL.md: ${fileName}`,
    );
}
/**
 * Validates one configured OpenCode skill source entry.
 *
 * @remarks
 * Remote catalog URLs are allowed, while local sources must be the canonical
 * tree or are reported as conflicts.
 *
 * @param source - Configured skill source entry.
 *
 * @param seen - Previously observed sources for duplicate detection.
 *
 * @returns Findings and whether this entry is the canonical local source.
 *
 */
function inspectSkillSourceEntry(source, seen) {
  if (typeof source !== "string") {
    return {
      findings: ["Root opencode.jsonc skills entries must be strings."],
      hasCanonical: false,
    };
  }
  const findings = [];
  if (seen.has(source)) {
    findings.push(`Root opencode.jsonc has duplicate skill source: ${source}`);
  }
  seen.add(source);
  if (source === "./.agents/skills") {
    return { findings, hasCanonical: true };
  }
  const isRemote =
    source.startsWith("http://") || source.startsWith("https://");
  if (!isRemote) {
    findings.push(
      `Root opencode.jsonc has conflicting local skill source: ${source}`,
    );
  }
  return { findings, hasCanonical: false };
}
/**
 * Validates product-local OpenCode configuration ownership.
 *
 * @remarks
 * Shared orchestration and global MCP server definitions belong in global or
 * workspace configuration; repository files retain only repository-specific
 * skills and project-local MCP integrations.
 *
 * @param parsed - Parsed root OpenCode configuration object.
 *
 * @returns Findings for shared settings misplaced in the repository.
 *
 */
function inspectOpenCodeOwnership(parsed) {
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return ["Root opencode.jsonc must be a JSON object."];
  }
  const findings = Object.keys(parsed)
    .filter((key) => !allowedProjectOpenCodeKeys.has(key))
    .map(
      (key) =>
        `Root opencode.jsonc may only contain repository-specific settings; shared orchestration key belongs at global or workspace level: ${key}.`,
    );
  return [...findings, ...inspectSharedMcpOwnership(parsed.mcp)];
}

/**
 * Rejects product configuration that duplicates user-global MCP servers.
 *
 * @remarks
 * Only MCP server names in the shared global set are rejected; other servers
 * remain eligible as legitimate project-specific integrations.
 *
 * @param mcp - Parsed MCP configuration value.
 *
 * @returns Findings for duplicated shared MCP server names.
 *
 */
function inspectSharedMcpOwnership(mcp) {
  const servers = mcp?.servers;
  if (
    servers === null ||
    typeof servers !== "object" ||
    Array.isArray(servers)
  ) {
    return [];
  }
  return Object.keys(servers)
    .filter((name) => sharedGlobalMcpServerNames.has(name))
    .map(
      (name) =>
        `Root opencode.jsonc must not duplicate shared global MCP server: ${name}.`,
    );
}

/**
 * Validates root OpenCode discovery configuration content.
 *
 * @remarks
 * The only local source must be `./.agents/skills`; duplicate or conflicting
 * local skill roots are rejected, while remote catalog URLs are allowed.
 *
 * @param content - Root OpenCode discovery configuration content.
 *
 * @returns Findings for invalid or conflicting discovery configuration.
 *
 */
export function inspectDiscoveryConfiguration(content) {
  let parsed;
  try {
    parsed = JSON.parse(
      content
        .replaceAll(/^\s*\/\/.*$/gmu, "")
        .replaceAll(/\/\*[\s\S]*?\*\//gu, "")
        .replaceAll(/,\s*([}\]])/gu, "$1"),
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return [`Root opencode.jsonc has invalid JSON: ${detail}`];
  }
  const findings = inspectOpenCodeOwnership(parsed);
  const skills = parsed?.skills;
  if (!Array.isArray(skills)) {
    return [...findings, "Root opencode.jsonc must declare a skills array."];
  }
  const seen = new Set();
  let hasCanonical = false;
  for (const source of skills) {
    const result = inspectSkillSourceEntry(source, seen);
    findings.push(...result.findings);
    hasCanonical = hasCanonical || result.hasCanonical;
  }
  if (!hasCanonical) {
    findings.push("Root opencode.jsonc must include ./.agents/skills.");
  }
  return findings;
}

/**
 * Reads a required repository file and fails explicitly when it is unavailable.
 *
 * @remarks
 * Missing indexes must not produce a success-shaped empty result.
 *
 * @param fileName - Repository-relative path to read.
 *
 * @returns Complete file contents.
 *
 * @throws {Error} When the path cannot be read.
 *
 */
function readRequiredFile(fileName) {
  const content = ts.sys.readFile(resolve(repositoryRoot, fileName));

  if (content === undefined) {
    throw new Error(`Could not read required repository file: ${fileName}`);
  }

  return content;
}

/**
 * Reads and validates every discovered skill document.
 *
 * @remarks
 * Returns the accumulated findings and the metadata names used for duplicate
 * and index checks.
 *
 * @param skillFiles - Repository-relative skill document paths.
 *
 * @returns Findings and discovered skill metadata names.
 *
 */
function inspectSkillFiles(skillFiles) {
  const findings = [];
  const skillNames = [];

  if (skillFiles.length === 0) {
    findings.push("No skills were discovered under .agents/skills/.");
  }

  for (const fileName of skillFiles) {
    const inspection = inspectSkillDocument(
      fileName,
      readRequiredFile(fileName),
    );
    findings.push(...inspection.findings);

    if (typeof inspection.metadata?.name === "string") {
      skillNames.push(inspection.metadata.name);
    }
  }

  return { findings, skillNames };
}

/**
 * Rejects reserved `backend-` skill names before a backend application exists.
 *
 * @remarks
 * Backend-specific names stay reserved until `backend/go.mod` proves the
 * backend application exists.
 *
 * @param skillNames - Metadata names discovered from skill documents.
 *
 * @param backendApplicationExists - Whether `backend/go.mod` is present.
 *
 * @returns Findings for names that use the reserved prefix prematurely.
 *
 */
function inspectReservedBackendSkillNames(
  skillNames,
  backendApplicationExists,
) {
  if (backendApplicationExists) return [];
  return skillNames
    .filter((skillName) => skillName.startsWith("backend-"))
    .map(
      (skillName) =>
        `Skill name "${skillName}" uses the reserved backend- prefix before a backend application exists.`,
    );
}

/**
 * Reads frontend package scripts for validation command checks.
 *
 * @remarks
 * Missing or malformed manifests are reported as actionable findings.
 *
 * @param findings - Accumulated findings receiving manifest errors.
 *
 * @returns Declared package scripts, or an empty object when unavailable.
 *
 */
function readPackageScripts(findings) {
  const packageManifestPath = resolve(repositoryRoot, "frontend/package.json");
  const packageManifestSource = ts.sys.readFile(packageManifestPath);
  if (packageManifestSource === undefined) {
    findings.push(
      "frontend/package.json is required for skill command validation.",
    );
    return {};
  }
  try {
    return JSON.parse(packageManifestSource).scripts ?? {};
  } catch {
    findings.push(
      "frontend/package.json has invalid JSON for skill command validation.",
    );
    return {};
  }
}

/**
 * Validates `pnpm` commands referenced by one skill document.
 *
 * @remarks
 * Only validation-section script references are checked; built-in pnpm
 * commands are ignored.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param packageScripts - Declared frontend package scripts.
 *
 * @returns Findings for unknown package scripts.
 *
 */
function inspectSkillValidationCommands(fileName, packageScripts) {
  const content = readRequiredFile(fileName);
  const validationSection =
    content.match(
      /^## Validation and remediation\s*\n([\s\S]*?)(?=^## |$)/m,
    )?.[1] ?? "";
  const findings = [];
  for (const match of validationSection.matchAll(
    /`pnpm\s+([a-z][a-z0-9:_-]*)/g,
  )) {
    const scriptName = match[1];
    if (
      !pnpmBuiltinCommands.has(scriptName) &&
      !Object.hasOwn(packageScripts, scriptName)
    ) {
      findings.push(
        `${fileName} references unknown validation command "pnpm ${scriptName}".`,
      );
    }
  }
  return findings;
}

/**
 * Reads and validates package scripts referenced by skill validation commands.
 *
 * @remarks
 * Missing or malformed manifests and unknown scripts produce findings.
 *
 * @param skillFiles - Repository-relative skill document paths.
 *
 * @returns Findings for missing manifests or unknown package scripts.
 *
 */
function inspectSkillCommands(skillFiles) {
  const findings = [];
  const packageScripts = readPackageScripts(findings);
  for (const fileName of skillFiles) {
    findings.push(...inspectSkillValidationCommands(fileName, packageScripts));
  }
  return findings;
}

/**
 * Verifies declared skill reference paths for one skill document.
 *
 * @remarks
 * Paths are interpreted relative to the repository root.
 *
 * @param fileName - Repository-relative skill document path.
 *
 * @param content - Complete skill document.
 *
 * @returns Findings for missing referenced paths.
 *
 */
function inspectSkillReferencePathsForFile(fileName, content) {
  const findings = [];
  for (const label of requiredSkillReferenceLabels) {
    const declaration = findSkillReferenceDeclaration(content, label);
    if (declaration === undefined) continue;
    for (const match of declaration.matchAll(/`([^`]+)`/g)) {
      const referencedPath = match[1];
      if (!ts.sys.fileExists(resolve(repositoryRoot, referencedPath))) {
        findings.push(
          `${fileName} references missing ${label.toLowerCase()} path ${referencedPath}.`,
        );
      }
    }
  }
  return findings;
}

/**
 * Verifies that skill reference declarations point at existing repository paths.
 *
 * @remarks
 * Paths are interpreted relative to the repository root, independent of the
 * frontend workspace where the command may run.
 *
 * @param skillFiles - Repository-relative skill document paths.
 *
 * @returns Findings for missing referenced validation, configuration or test paths.
 *
 */
function inspectSkillReferencePaths(skillFiles) {
  return skillFiles.flatMap((fileName) =>
    inspectSkillReferencePathsForFile(fileName, readRequiredFile(fileName)),
  );
}

/**
 * Validates lifecycle activation coverage in the activation matrix.
 *
 * @remarks
 * Every lifecycle phase must be present and the matrix must declare its
 * lifecycle section.
 *
 * @returns Findings for missing activation lifecycle data.
 *
 */
function inspectLifecycleActivation() {
  const findings = [];
  const activationMatrix = ts.sys.readFile(
    resolve(repositoryRoot, activationMatrixPath),
  );
  if (activationMatrix === undefined) {
    return [`Could not read required repository file: ${activationMatrixPath}`];
  }
  if (!activationMatrix.includes("## Lifecycle activation")) {
    findings.push(`${activationMatrixPath} must define lifecycle activation.`);
  }
  for (const phase of lifecycleActivationPhases) {
    if (!activationMatrix.toLowerCase().includes(phase.toLowerCase())) {
      findings.push(
        `${activationMatrixPath} is missing lifecycle phase "${phase}".`,
      );
    }
  }
  return findings;
}

/**
 * Validates the required skill validation traceability markers.
 *
 * @remarks
 * The traceability document is required and must identify ownership,
 * enforcement, tests, and semantic-review boundaries.
 *
 * @returns Findings for missing traceability document content.
 *
 */
function inspectSkillTraceability() {
  const traceabilityDocument = ts.sys.readFile(
    resolve(repositoryRoot, traceabilityDocumentPath),
  );
  if (traceabilityDocument === undefined) {
    return [
      `Could not read required repository file: ${traceabilityDocumentPath}`,
    ];
  }
  return traceabilityMarkers
    .filter((marker) => !traceabilityDocument.includes(marker))
    .map((marker) => `${traceabilityDocumentPath} is missing "${marker}".`);
}

/**
 * Runs skill document and index validation and prints its findings.
 *
 * @remarks
 * Invalid metadata, missing files, duplicate names, or index drift return
 * failure to the calling quality pipeline.
 *
 * @returns Zero when all skills and indexes pass, otherwise one.
 *
 * @throws {Error} When Git or a required repository file cannot be read.
 *
 * @sideEffects Writes the validation result to the console.
 *
 */
export function runCheck() {
  const allSkillFiles = listSkillFiles();
  const findings = [...inspectSkillLocations(allSkillFiles)];
  const skillFiles = allSkillFiles.filter(
    (fileName) =>
      !findings.some((finding) => finding.endsWith(`: ${fileName}`)),
  );
  const inspection = inspectSkillFiles(skillFiles);
  findings.push(...inspection.findings);
  const { skillNames } = inspection;

  findings.push(...inspectSkillCommands(skillFiles));
  findings.push(...inspectSkillReferencePaths(skillFiles));
  findings.push(...inspectLifecycleActivation());
  findings.push(...inspectSkillTraceability());

  if (ts.sys.fileExists(resolve(repositoryRoot, discoveryConfigFileName))) {
    findings.push(
      ...inspectDiscoveryConfiguration(
        readRequiredFile(discoveryConfigFileName),
      ),
    );
  } else {
    findings.push(
      `Root ${discoveryConfigFileName} is required for repository skill discovery.`,
    );
  }

  findings.push(
    ...inspectReservedBackendSkillNames(
      skillNames,
      ts.sys.fileExists(resolve(repositoryRoot, backendApplicationMarker)),
    ),
  );

  const hasDuplicateNames = new Set(skillNames).size !== skillNames.length;

  if (hasDuplicateNames) {
    findings.push("Skill metadata names must be unique.");
  }

  const expectedSkillNames = [...new Set(skillNames)].sort();

  for (const fileName of skillIndexes) {
    findings.push(
      ...inspectSkillIndex(
        fileName,
        readRequiredFile(fileName),
        expectedSkillNames,
      ),
    );
  }

  if (findings.length > 0) {
    console.error("Skill system violations were found:");

    for (const finding of findings) {
      console.error(finding);
    }

    return 1;
  }

  console.log(
    `Validated ${skillFiles.length} skills, catalog, activation matrix, and the ${maximumSkillLines}-line limit.`,
  );
  return 0;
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
const isInvokedDirectly =
  invokedFile !== undefined &&
  import.meta.url === pathToFileURL(resolve(invokedFile)).href;

if (isInvokedDirectly) {
  process.exitCode = runCheck();
}
