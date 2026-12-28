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
  "## Implementation workflow",
  "## Validation and remediation",
  "## Boundaries",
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
  if (!isKebabCaseName(name)) return false;
  const [prefix, ...segments] = name.split("-");
  return skillNamePrefixes.has(prefix ?? "") && segments.length > 0;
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
 * Repository paths for the canonical skill catalog and activation matrix.
 *
 * @remarks
 * Both indexes must list exactly the skills discovered in the repository.
 *
 */
const skillIndexes = [
  ".github/skills/README.md",
  ".github/skills/SKILL_ACTIVATION.md",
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
    /^\.github\/skills\/([a-z0-9-]+)\/SKILL\.md$/,
  );
  const { metadata, findings: metadataFindings } = parseSkillMetadata(
    fileName,
    content,
  );
  const expectedName = pathMatch?.[1];
  const pathFindings =
    pathMatch === null
      ? [`${fileName} must be stored at .github/skills/<name>/SKILL.md.`]
      : [];
  const findings = [
    ...inspectSkillLineLimit(fileName, content),
    ...pathFindings,
    ...metadataFindings,
    ...inspectSkillMetadata(fileName, expectedName, metadata),
    ...inspectSkillSections(fileName, content),
  ];

  return { metadata, findings };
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
        fileName.startsWith(".github/skills/") &&
        fileName.endsWith("/SKILL.md") &&
        ts.sys.fileExists(resolve(repositoryRoot, fileName)),
    )
    .sort();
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
    findings.push("No skills were discovered under .github/skills/.");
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
  const skillFiles = listSkillFiles();
  const { findings, skillNames } = inspectSkillFiles(skillFiles);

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
