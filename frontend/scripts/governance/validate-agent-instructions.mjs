import { execFileSync } from "node:child_process";
import { basename, dirname, posix, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";
import { parse as parseYaml } from "yaml";

/**
 * Absolute path to the repository root, independent of the caller's directory.
 *
 * @remarks
 *
 * Governance configuration is stored at the repository boundary while the
 * checker runs from the frontend workspace.
 *
 */
const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
/**
 * Canonical instruction filename whose capitalization is enforced.
 *
 * @remarks
 *
 * Case-insensitive lookalikes are reported instead of being silently ignored.
 *
 */
const agentFileName = "AGENTS.md";
/**
 * Agent-file references to separately maintained skill workflows.
 *
 * @remarks
 *
 * Skill paths resolve from the repository root `.agents/skills/` boundary;
 * legacy `frontend/`-prefixed paths are still extracted and then reported as
 * missing so stale references cannot pass validation.
 *
 */
const skillReferencePattern =
  /(?:frontend\/)?(?:\.agents|\.github)\/skills\/[A-Za-z0-9._/-]*?SKILL\.md/g;
/**
 * Repository-relative directory containing Copilot custom-agent profiles.
 *
 * @remarks
 *
 * The trailing slash makes path discovery distinguish the directory from
 * similarly named sibling paths.
 *
 */
const customAgentDirectory = ".agents/agents/";
/**
 * Canonical path shape for discoverable Copilot custom-agent profiles.
 *
 * @remarks
 * Profiles live in the repository-root `.agents/agents/` directory and use
 * VS Code's `.agent.md` filename convention.
 *
 */
const customAgentPathPattern = /^\.agents\/agents\/([a-z0-9-]+)\.agent\.md$/;
/**
 * Allowed ownership prefixes for repository-owned custom-agent names.
 *
 * @remarks
 * Frontend capabilities use `frontend-`, cross-cutting repository capabilities
 * use `repository-`, and `backend-` is reserved for a future backend
 * application.
 *
 */
const customAgentNamePrefixes = new Set(["frontend", "repository", "backend"]);

/**
 * Reports whether a custom-agent name starts with an approved ownership prefix.
 *
 * @remarks
 * Kebab-case segments split on hyphens; the first segment must be an approved
 * ownership prefix and at least one descriptor segment must follow.
 *
 * @param name - Custom-agent identifier from the registry.
 *
 * @returns Whether the identifier carries an approved ownership prefix.
 *
 */
function hasCustomAgentOwnershipPrefix(name) {
  const [prefix, ...segments] = name.split("-");
  return customAgentNamePrefixes.has(prefix ?? "") && segments.length > 0;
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
 * Tool identifiers permitted for profiles that cannot modify repository state.
 *
 * @remarks
 *
 * Read-only roles may inspect evidence but cannot invoke implementation tools.
 *
 */
const readOnlyToolNames = ["read", "search"];

/**
 * Counts physical text lines without treating a final line terminator as an
 * additional blank line.
 *
 * @remarks
 *
 * CRLF, LF, and CR line endings are counted consistently.
 *
 * @param content - Complete text content of the instruction file.
 *
 * @returns Number of physical lines in the content.
 *
 */
export function countPhysicalLines(content) {
  if (content.length === 0) {
    return 0;
  }

  const lineBreaks = content.match(/\r\n|\r|\n/g)?.length ?? 0;
  const endsWithLineBreak = /(?:\r\n|\r|\n)$/.test(content);

  return endsWithLineBreak ? lineBreaks : lineBreaks + 1;
}

/**
 * Validates instruction boundaries, file placement, and local references.
 *
 * @remarks
 *
 * The repository command and focused tests both call this function. Package
 * roots are discovered from manifests; business modules require explicit
 * registration supported by structural domain or application-layer evidence.
 *
 * @param config - Machine-readable instruction-boundary configuration.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @param fileContents - Contents of candidate instruction files.
 *
 * @returns Actionable governance findings, or an empty array when valid.
 *
 */
export function validateGovernance(config, filePaths, fileContents) {
  const normalizedPaths = filePaths.map((filePath) =>
    posix.normalize(filePath),
  );
  const repositoryFiles = new Set(normalizedPaths);
  const findings = validateConfiguration(config);
  const discoveredAgents = discoverAgentFiles(normalizedPaths, config);
  const packageRoots = discoverPackageRoots(
    normalizedPaths,
    config.packageRoot,
  );
  const moduleCandidates = discoverBusinessModules(normalizedPaths);
  const boundaries = createBoundaries(config, packageRoots);
  const requiredAgentFiles = new Set(
    boundaries.map((boundary) => getAgentPath(boundary.path)),
  );

  findings.push(...discoveredAgents.findings);
  findings.push(
    ...validateCustomAgents(
      config,
      normalizedPaths,
      fileContents,
      repositoryFiles,
    ),
  );
  findings.push(...validateBusinessModuleRegistry(moduleCandidates, config));
  findings.push(
    ...validateBoundaryRequirements(
      boundaries,
      normalizedPaths,
      repositoryFiles,
    ),
  );
  findings.push(
    ...validateAgentFiles(
      discoveredAgents.agentFiles,
      requiredAgentFiles,
      config,
      fileContents,
      repositoryFiles,
    ),
  );

  return findings;
}

/**
 * Validates configuration limits, path uniqueness, and explicit justifications.
 *
 * @remarks
 *
 * Package roots are discovered structurally and therefore are not duplicated
 * in this explicit boundary registry.
 *
 * @param config - Machine-readable instruction-boundary configuration.
 *
 * @returns Findings for invalid, duplicate, or unjustified configuration.
 *
 */
function validateConfiguration(config) {
  const findings = validateLineLimit(config.maxLines);
  const explicitBoundaries = [
    ...config.mandatoryBoundaries,
    ...config.specializedBoundaries,
    ...config.businessModules,
  ];

  findings.push(...validateBoundaryEntries(explicitBoundaries));

  const hasPackageRoot =
    typeof config.packageRoot === "string" && config.packageRoot.length > 0;

  if (!hasPackageRoot) {
    findings.push("agents.config.json must define packageRoot.");
  }

  if (!Array.isArray(config.agentProfiles)) {
    findings.push("agents.config.json must define an agentProfiles array.");
  }
  if (
    !Array.isArray(config.agentRequiredSections) ||
    config.agentRequiredSections.length === 0
  ) {
    findings.push("agents.config.json must define agentRequiredSections.");
  }

  return findings;
}

/**
 * Validates registered Copilot agent profiles, their owners, and metadata.
 *
 * @remarks
 * Registry entries provide explicit capability ownership; discovered profile
 * files must match the registry so neither orphaned nor missing roles pass.
 *
 * @param config - Machine-readable instruction and agent registry.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @param fileContents - Contents of instruction and custom-agent files.
 *
 * @param repositoryFiles - Set used to resolve registered skills and profiles.
 *
 * @returns Findings for invalid, missing, duplicate, or unowned agent profiles.
 *
 */
function validateCustomAgents(
  config,
  filePaths,
  fileContents,
  repositoryFiles,
) {
  const profiles = Array.isArray(config.agentProfiles)
    ? config.agentProfiles
    : [];
  const findings =
    profiles.length === 0
      ? ["agents.config.json must register at least one custom agent."]
      : [];
  const registry = createCustomAgentRegistry(profiles, repositoryFiles);
  findings.push(...registry.findings);
  const discoveredPaths = filePaths.filter(
    (filePath) =>
      filePath.startsWith(customAgentDirectory) &&
      filePath.endsWith(".agent.md"),
  );

  for (const profilePath of registry.paths) {
    if (!repositoryFiles.has(profilePath)) {
      findings.push(`${profilePath} is registered but missing.`);
    }
  }

  for (const profilePath of discoveredPaths) {
    findings.push(
      ...inspectRegisteredCustomAgent(
        profilePath,
        registry.profilesByPath,
        fileContents,
        repositoryFiles,
        config.agentRequiredSections,
      ),
    );
  }

  return findings;
}

/**
 * Collects registered profiles and validates role ownership without reading files.
 *
 * @remarks
 * Duplicate names and paths are retained as findings while valid paths remain
 * available for discovery and orphan checks.
 *
 * @param profiles - Candidate agent profile records from the registry.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve owning skills.
 *
 * @returns Registry findings, registered paths, and profiles indexed by path.
 *
 */
function createCustomAgentRegistry(profiles, repositoryFiles) {
  const findings = [];
  const profilesByPath = new Map();
  const names = new Set();
  const paths = new Set();

  for (const profile of profiles) {
    findings.push(
      ...registerCustomAgentProfile(
        profile,
        { names, paths, profilesByPath },
        repositoryFiles,
      ),
    );
  }

  return { findings, profilesByPath, paths };
}

/**
 * Validates one registry entry and records its unique identity and canonical path.
 *
 * @remarks
 * Invalid entries remain visible as findings while valid paths are indexed for
 * the separate discovery and orphan checks.
 *
 * @param profile - Candidate name, path, mode, owner, and capabilities record.
 *
 * @param registry - Mutable profile names, paths, and path lookup used by the registry builder.
 *
 * @param repositoryFiles - Git-visible paths used to validate the owning skill.
 *
 * @returns Findings for malformed or unowned profile entries.
 *
 */
function registerCustomAgentProfile(profile, registry, repositoryFiles) {
  if (profile === null || typeof profile !== "object") {
    return ["Every agentProfiles entry must be an object."];
  }

  const { name, path, mode, ownerSkill, capabilities } = profile;
  const findings = validateCustomAgentName(
    name,
    registry.names,
    repositoryFiles,
  );
  findings.push(...validateCustomAgentPath(name, path, registry));
  findings.push(...validateCustomAgentMode(name, mode));
  findings.push(...validateCustomAgentOwner(name, ownerSkill, repositoryFiles));
  findings.push(...validateCustomAgentCapabilities(name, capabilities));

  if (typeof path === "string" && customAgentPathPattern.test(path)) {
    registry.profilesByPath.set(path, profile);
  }

  return findings;
}

/**
 * Validates the profile's operation mode.
 *
 * @remarks
 * The two supported modes distinguish implementation access from audit-only
 * evidence gathering.
 *
 * @param name - Registry name owning the profile.
 *
 * @param mode - Declared permission mode.
 *
 * @returns A finding when the mode is not recognized.
 *
 */
function validateCustomAgentMode(name, mode) {
  if (mode === "implementation" || mode === "read-only") {
    return [];
  }

  return [`${String(name)} must declare implementation or read-only mode.`];
}

/**
 * Confirms that the profile points to an existing canonical skill.
 *
 * @remarks
 * The canonical skill is the detailed procedure associated with this role.
 *
 * @param name - Registry name owning the profile.
 *
 * @param ownerSkill - Repository-relative path to the skill document.
 *
 * @param repositoryFiles - Git-visible file paths.
 *
 * @returns A finding when the owner skill is absent or outside the skill root.
 *
 */
function validateCustomAgentOwner(name, ownerSkill, repositoryFiles) {
  const isOwnedSkill =
    typeof ownerSkill === "string" &&
    /^\.agents\/skills\/[a-z0-9-]+\/SKILL\.md$/.test(ownerSkill) &&
    repositoryFiles.has(ownerSkill);

  return isOwnedSkill
    ? []
    : [`${String(name)} must reference an existing owning skill.`];
}

/**
 * Requires each profile to own at least one named capability.
 *
 * @remarks
 * Profiles must have a concrete responsibility rather than existing as
 * unassigned role shells.
 *
 * @param name - Registry name owning the profile.
 *
 * @param capabilities - Capability labels registered for the profile.
 *
 * @returns A finding when no non-empty capability is registered.
 *
 */
function validateCustomAgentCapabilities(name, capabilities) {
  const hasCapabilities =
    Array.isArray(capabilities) &&
    capabilities.length > 0 &&
    capabilities.every(
      (capability) =>
        typeof capability === "string" && capability.trim().length > 0,
    );

  return hasCapabilities
    ? []
    : [`${String(name)} must declare at least one capability.`];
}

/**
 * Resolves one discovered file to its registered role and inspects its content.
 *
 * @remarks
 * File lookup errors remain explicit rather than becoming successful empty
 * profile content.
 *
 * @param profilePath - Repository-relative custom-agent path.
 *
 * @param profilesByPath - Registered profiles keyed by canonical file path.
 *
 * @param fileContents - Contents read for instruction and agent files.
 *
 * @param repositoryFiles - Git-visible paths used to resolve profile links.
 *
 * @param requiredSections - Section headings required in every profile.
 *
 * @returns Findings for unregistered, unreadable, or invalid agent documents.
 *
 */
function inspectRegisteredCustomAgent(
  profilePath,
  profilesByPath,
  fileContents,
  repositoryFiles,
  requiredSections,
) {
  const profile = profilesByPath.get(profilePath);
  if (profile === undefined) {
    return [`${profilePath} is not registered in agents.config.json.`];
  }

  const content = fileContents[profilePath];
  if (content === undefined) {
    return [`${profilePath} could not be read.`];
  }

  return inspectCustomAgent(
    profilePath,
    profile,
    content,
    repositoryFiles,
    requiredSections,
  );
}

/**
 * Parses the YAML header while preserving useful diagnostics for invalid input.
 *
 * @remarks
 * YAML parser errors are returned as findings so malformed metadata cannot
 * pass as a valid profile.
 *
 * @param filePath - Repository-relative custom-agent path.
 *
 * @param content - Complete `.agent.md` document.
 *
 * @returns Parsed mapping or a specific finding for malformed frontmatter.
 *
 */
function inspectCustomAgentFrontmatter(filePath, content) {
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (frontmatter === null) {
    return {
      metadata: undefined,
      findings: [`${filePath} is missing YAML frontmatter.`],
    };
  }

  try {
    const metadata = parseYaml(frontmatter[1]);
    if (
      metadata === null ||
      typeof metadata !== "object" ||
      Array.isArray(metadata)
    ) {
      return {
        metadata: undefined,
        findings: [`${filePath} frontmatter must be a YAML mapping.`],
      };
    }

    return { metadata, findings: [] };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return {
      metadata: undefined,
      findings: [`${filePath} has invalid YAML frontmatter: ${detail}`],
    };
  }
}

/**
 * Combines frontmatter, local-reference, permission, and section validation.
 *
 * @remarks
 * Reference, ownership, permission, and section checks share the parsed
 * document but report each failure independently.
 *
 * @param filePath - Repository-relative custom-agent path.
 *
 * @param profile - Registered name and permission mode.
 *
 * @param content - Complete `.agent.md` document.
 *
 * @param repositoryFiles - Git-visible paths used to resolve profile links.
 *
 * @param requiredSections - Section headings required in every profile.
 *
 * @returns Actionable custom-agent document findings.
 *
 */
function inspectCustomAgent(
  filePath,
  profile,
  content,
  repositoryFiles,
  requiredSections,
) {
  const parsed = inspectCustomAgentFrontmatter(filePath, content);
  if (parsed.metadata === undefined) {
    return parsed.findings;
  }

  return [
    ...parsed.findings,
    ...validateMarkdownReferences(filePath, content, repositoryFiles),
    ...validateInlineDocumentationReferences(
      filePath,
      content,
      repositoryFiles,
    ),
    ...validateSkillReferences(filePath, content, repositoryFiles),
    ...validateCustomAgentMetadata(filePath, profile, parsed.metadata),
    ...validateCustomAgentSections(filePath, content, requiredSections),
  ];
}

/**
 * Validates profile identity, description, and read-only tool restrictions.
 *
 * @remarks
 * Descriptions identify the role to Copilot; read-only tool restrictions are
 * checked against the registry's declared permission mode.
 *
 * @param filePath - Repository-relative custom-agent path.
 *
 * @param profile - Registered role identity and permission mode.
 *
 * @param metadata - Parsed YAML frontmatter mapping.
 *
 * @returns Findings for mismatched identity or invalid role metadata.
 *
 */
function validateCustomAgentMetadata(filePath, profile, metadata) {
  const findings = [];
  if (metadata.name !== profile.name) {
    findings.push(`${filePath} frontmatter name must match ${profile.name}.`);
  }
  if (
    typeof metadata.description !== "string" ||
    metadata.description.trim().length === 0
  ) {
    findings.push(`${filePath} must declare a non-empty description.`);
  }
  if (profile.mode === "read-only" && !hasReadOnlyTools(metadata.tools)) {
    findings.push(
      `${filePath} is read-only and must allow only read and search tools.`,
    );
  }

  return findings;
}

/**
 * Checks whether a tool list grants exactly the read-only workspace capabilities.
 *
 * @remarks
 * Both allowed tools must be present, and no additional tool may grant write
 * or command execution access.
 *
 * @param tools - Tool names parsed from custom-agent frontmatter.
 *
 * @returns Whether only the required read and search tools are present.
 *
 */
function hasReadOnlyTools(tools) {
  return (
    Array.isArray(tools) &&
    tools.length === readOnlyToolNames.length &&
    readOnlyToolNames.every((tool) => tools.includes(tool))
  );
}

/**
 * Reports missing headings required for actionable agent profiles.
 *
 * @remarks
 * Section names are maintained centrally so every custom agent follows the
 * same operational outline.
 *
 * @param filePath - Repository-relative custom-agent path.
 *
 * @param content - Complete `.agent.md` document.
 *
 * @param requiredSections - Required section headings from the registry.
 *
 * @returns One finding for each missing section.
 *
 */
function validateCustomAgentSections(filePath, content, requiredSections) {
  const sections = Array.isArray(requiredSections) ? requiredSections : [];

  return sections
    .filter(
      (section) => typeof section === "string" && !content.includes(section),
    )
    .map((section) => `${filePath} is missing ${section}.`);
}

/**
 * Checks agent-name syntax and uniqueness.
 *
 * @remarks
 * Stable kebab-case names drive profile filenames and owner references.
 *
 * @param name - Registry name to validate.
 *
 * @param names - Previously registered names.
 *
 * @param repositoryFiles - Git-visible repository-relative file paths.
 *
 * @returns Findings for invalid or duplicate names.
 *
 */
function validateCustomAgentName(name, names, repositoryFiles) {
  if (typeof name !== "string" || !/^[a-z0-9-]+$/.test(name)) {
    return ["Every custom agent must have a kebab-case name."];
  }
  const findings = [];
  if (!hasCustomAgentOwnershipPrefix(name)) {
    findings.push(
      `Custom agent name "${name}" must use a frontend-, repository-, or backend- kebab-case prefix.`,
    );
  }
  if (
    name.startsWith("backend-") &&
    !repositoryFiles.has(backendApplicationMarker)
  ) {
    findings.push(
      `Custom agent name "${name}" uses the reserved backend- prefix before a backend application exists.`,
    );
  }
  if (names.has(name)) {
    findings.push(`Custom agent name "${name}" is registered more than once.`);
  }
  names.add(name);
  return findings;
}

/**
 * Checks that an agent file path is canonical, unique, and matches its role.
 *
 * @remarks
 * The canonical directory and filename extension make profiles discoverable
 * by the Copilot VS Code harness.
 *
 * @param name - Registry name owning the profile.
 *
 * @param path - Repository-relative custom-agent path.
 *
 * @param registry - Mutable path and profile lookup collections.
 *
 * @returns Findings for invalid or duplicate paths.
 *
 */
function validateCustomAgentPath(name, path, registry) {
  const pathMatch =
    typeof path === "string" && path.match(customAgentPathPattern);
  if (typeof path !== "string" || pathMatch === null) {
    return [`${String(name)} must use .agents/agents/<name>.agent.md.`];
  }

  const findings = [];
  if (pathMatch[1] !== name) {
    findings.push(`${path} filename must match its registered name.`);
  }
  if (registry.paths.has(path)) {
    findings.push(`${path} is registered more than once.`);
  }

  registry.paths.add(path);
  return findings;
}

/**
 * Enforces the retained 200-line maximum for AGENTS.md files.
 *
 * @remarks
 *
 * The registry may choose a stricter limit but cannot weaken the repository
 * maximum.
 *
 * @param maxLines - Configured maximum physical line count.
 *
 * @returns A finding when the limit is not a positive integer no greater than
 * 200.
 *
 */
function validateLineLimit(maxLines) {
  const isValidLineLimit =
    Number.isInteger(maxLines) && maxLines > 0 && maxLines <= 200;

  if (isValidLineLimit) {
    return [];
  }

  return [
    "agents.config.json must define a positive integer maxLines no greater than 200.",
  ];
}

/**
 * Checks required paths and justifications for explicit boundary entries.
 *
 * @remarks
 *
 * Duplicate registrations are reported once per repeated path.
 *
 * @param boundaries - Explicit mandatory, specialized, and module boundaries.
 *
 * @returns Findings for missing paths, duplicate paths, or weak justifications.
 *
 */
function validateBoundaryEntries(boundaries) {
  const findings = [];
  const seenPaths = new Set();

  for (const boundary of boundaries) {
    if (typeof boundary.path !== "string" || boundary.path.length === 0) {
      findings.push("Every configured boundary must define a path.");
      continue;
    }

    if (seenPaths.has(boundary.path)) {
      findings.push(
        `${boundary.path} is registered more than once in agents.config.json.`,
      );
    }

    seenPaths.add(boundary.path);

    const hasJustification =
      typeof boundary.reason === "string" &&
      boundary.reason.trim().length >= 20;

    if (!hasJustification) {
      findings.push(
        `${boundary.path} needs a meaningful justification in agents.config.json.`,
      );
    }
  }

  return findings;
}

/**
 * Discovers independently maintained package roots from direct-child manifests.
 *
 * @remarks
 *
 * Nested manifests do not create extra boundaries beneath an owning package.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @param packageRoot - Parent directory that owns independent packages.
 *
 * @returns Package-root paths with a package.json manifest.
 *
 */
function discoverPackageRoots(filePaths, packageRoot) {
  const packagePrefix = `${packageRoot}/`;
  const packageRoots = new Set();

  for (const filePath of filePaths) {
    if (!filePath.startsWith(packagePrefix)) {
      continue;
    }

    const packageRelativePath = filePath.slice(packagePrefix.length);
    const [packageName, manifestName, ...nestedParts] =
      packageRelativePath.split("/");
    const isDirectPackageManifest =
      packageName !== undefined &&
      manifestName === "package.json" &&
      nestedParts.length === 0;

    if (isDirectPackageManifest) {
      packageRoots.add(`${packageRoot}/${packageName}`);
    }
  }

  return packageRoots;
}

/**
 * Finds modules with a structural domain or application layer.
 *
 * @remarks
 *
 * Each candidate must be reviewed and registered with an evidence-based
 * justification before a module-level instruction file is accepted.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @returns Business-module candidate paths.
 *
 */
function discoverBusinessModules(filePaths) {
  const moduleCandidates = new Set();
  const moduleLayerPattern =
    /^frontend\/src\/modules\/([^/]+)\/(?:domain|application)\/.+/;

  for (const filePath of filePaths) {
    const moduleLayerMatch = moduleLayerPattern.exec(filePath);

    if (moduleLayerMatch !== null) {
      moduleCandidates.add(`frontend/src/modules/${moduleLayerMatch[1]}`);
    }
  }

  return moduleCandidates;
}

/**
 * Finds correctly and incorrectly capitalized instruction-file candidates.
 *
 * @remarks
 *
 * External dependency and vendor paths are excluded from project ownership.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @param config - Governance configuration containing external roots.
 *
 * @returns Exact agent paths and filename-capitalization findings.
 *
 */
function discoverAgentFiles(filePaths, config) {
  const candidates = filePaths.filter(
    (filePath) =>
      basename(filePath).toLowerCase() === agentFileName.toLowerCase() &&
      !isExternalPath(filePath, config),
  );
  const findings = candidates
    .filter((filePath) => basename(filePath) !== agentFileName)
    .map(
      (filePath) =>
        `${filePath} has incorrect filename capitalization; use ${agentFileName}.`,
    );
  const agentFiles = candidates.filter(
    (filePath) => basename(filePath) === agentFileName,
  );

  return { agentFiles, findings };
}

/**
 * Builds the complete required-boundary list from explicit and discovered roots.
 *
 * @remarks
 *
 * Package boundaries receive a standard justification derived from their
 * discovered manifest; other boundaries use the registry's reason.
 *
 * @param config - Machine-readable instruction-boundary configuration.
 *
 * @param packageRoots - Independently discovered package root paths.
 *
 * @returns All mandatory, specialized, package, and business-module boundaries.
 *
 */
function createBoundaries(config, packageRoots) {
  const discoveredPackageBoundaries = [...packageRoots].map((path) => ({
    path,
    reason: `Independent package discovered from ${path}/package.json.`,
  }));

  return [
    ...config.mandatoryBoundaries,
    ...config.specializedBoundaries,
    ...discoveredPackageBoundaries,
    ...config.businessModules,
  ];
}

/**
 * Validates registration and liveness of structurally discovered modules.
 *
 * @remarks
 *
 * Both unregistered candidates and registry entries without a matching source
 * layer are reported.
 *
 * @param moduleCandidates - Paths discovered from domain/application source.
 *
 * @param config - Machine-readable instruction-boundary configuration.
 *
 * @returns Business-module registry findings.
 *
 */
function validateBusinessModuleRegistry(moduleCandidates, config) {
  const registeredModules = new Set(
    config.businessModules.map((boundary) => boundary.path),
  );
  const unregisteredModules = [...moduleCandidates].filter(
    (modulePath) => !registeredModules.has(modulePath),
  );
  const staleModules = config.businessModules.filter(
    (boundary) => !moduleCandidates.has(boundary.path),
  );
  const unregisteredFindings = unregisteredModules.map(
    (modulePath) =>
      `${modulePath} has a domain or application layer but is not registered as a business-module boundary; add a justified registry entry and AGENTS.md.`,
  );
  const staleFindings = staleModules.map(
    (boundary) =>
      `${boundary.path} is a stale business-module boundary; remove it from agents.config.json or restore its domain layer.`,
  );

  return [...unregisteredFindings, ...staleFindings];
}

/**
 * Checks that registered directories exist, own content, and provide instructions.
 *
 * @remarks
 *
 * A boundary containing only its own AGENTS.md is stale and must be removed or
 * restored with owned content.
 *
 * @param boundaries - Complete required-boundary list.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @param repositoryFiles - Set used for exact instruction-file membership.
 *
 * @returns Missing or stale boundary findings.
 *
 */
function validateBoundaryRequirements(boundaries, filePaths, repositoryFiles) {
  const findings = [];
  const directories = collectDirectories(filePaths);

  for (const boundary of boundaries) {
    const agentPath = getAgentPath(boundary.path);

    if (!directories.has(boundary.path)) {
      findings.push(
        `${boundary.path} is a stale instruction boundary; its directory does not exist.`,
      );
      continue;
    }

    if (!hasOwnedFiles(boundary.path, filePaths)) {
      findings.push(
        `${boundary.path} is a stale instruction boundary; no owned files remain there.`,
      );
    }

    if (!repositoryFiles.has(agentPath)) {
      findings.push(
        `${agentPath} is required at the ${boundary.path} boundary because ${boundary.reason}`,
      );
    }
  }

  return findings;
}

/**
 * Checks allowed placement and document content for discovered agent files.
 *
 * @remarks
 *
 * Generated paths and unregistered files receive actionable diagnostics; only
 * registered, readable files proceed to document validation.
 *
 * @param agentFiles - Exact project-owned AGENTS.md paths.
 *
 * @param requiredAgentFiles - Set of allowed instruction-file paths.
 *
 * @param config - Governance configuration containing limits and exclusions.
 *
 * @param fileContents - Contents of candidate instruction files.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve references.
 *
 * @returns Placement and document findings.
 *
 */
function validateAgentFiles(
  agentFiles,
  requiredAgentFiles,
  config,
  fileContents,
  repositoryFiles,
) {
  const findings = [];

  for (const agentPath of agentFiles) {
    if (isGeneratedPath(agentPath, config)) {
      findings.push(
        `${agentPath} is inside a generated directory; place project instructions at the owning source boundary.`,
      );
      continue;
    }

    if (!requiredAgentFiles.has(agentPath)) {
      findings.push(
        `${agentPath} is not a registered instruction boundary. Expected resolution: merge unique guidance into its nearest registered ancestor or add a justified boundary to agents.config.json.`,
      );
      continue;
    }

    const content = fileContents[agentPath];

    if (content === undefined) {
      findings.push(`${agentPath} could not be read.`);
      continue;
    }

    findings.push(
      ...inspectAgentDocument(
        agentPath,
        content,
        config.maxLines,
        repositoryFiles,
      ),
    );
  }

  return findings;
}

/**
 * Inspects an instruction document for content, length, and broken local links.
 *
 * @remarks
 *
 * Empty documents return a direct finding; populated documents are checked for
 * line limits and valid references.
 *
 * @param filePath - Repository-relative instruction-file path.
 *
 * @param content - Complete instruction-file contents.
 *
 * @param maxLines - Maximum permitted physical line count.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve references.
 *
 * @returns Actionable document findings.
 *
 */
function inspectAgentDocument(filePath, content, maxLines, repositoryFiles) {
  if (content.trim().length === 0) {
    return [`${filePath} must not be empty.`];
  }

  const findings = [];

  if (countPhysicalLines(content) > maxLines) {
    findings.push(`${filePath} exceeds the ${maxLines}-line limit.`);
  }

  findings.push(
    ...validateMarkdownReferences(filePath, content, repositoryFiles),
  );
  findings.push(
    ...validateInlineDocumentationReferences(
      filePath,
      content,
      repositoryFiles,
    ),
  );
  findings.push(...validateSkillReferences(filePath, content, repositoryFiles));

  return findings;
}

/**
 * Validates local destinations from Markdown links in an instruction file.
 *
 * @remarks
 *
 * External URLs and same-page anchors are omitted by the link extractor.
 *
 * @param filePath - Repository-relative path to the referring instruction file.
 *
 * @param content - Markdown content to inspect.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve references.
 *
 * @returns Findings for missing local link targets.
 *
 */
function validateMarkdownReferences(filePath, content, repositoryFiles) {
  const findings = [];

  for (const target of getMarkdownLinkTargets(content)) {
    const resolvedReference = resolveMarkdownReference(filePath, target);
    const hasMissingTarget =
      resolvedReference !== undefined &&
      !pathExists(resolvedReference, repositoryFiles);

    if (hasMissingTarget) {
      findings.push(
        `${filePath} contains a broken local documentation reference: ${target}.`,
      );
    }
  }

  return findings;
}

/**
 * Validates inline-code references to frontend documentation files.
 *
 * @remarks
 *
 * Unprefixed `docs/` paths resolve from the frontend workspace, while
 * `frontend/docs/` paths resolve from the repository root.
 *
 * @param filePath - Repository-relative path to the referring instruction file.
 *
 * @param content - Instruction-file contents.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve references.
 *
 * @returns Findings for missing inline documentation paths.
 *
 */
function validateInlineDocumentationReferences(
  filePath,
  content,
  repositoryFiles,
) {
  const findings = [];

  for (const reference of getInlineDocumentationReferences(content)) {
    const repositoryReference =
      resolveWorkspaceDocumentationReference(reference);

    if (!pathExists(repositoryReference, repositoryFiles)) {
      findings.push(
        `${filePath} contains a broken local documentation reference: ${reference}.`,
      );
    }
  }

  return findings;
}

/**
 * Finds inline-code paths to Markdown documentation.
 *
 * @remarks
 *
 * Only `docs/` and `frontend/docs/` paths are extracted; skill paths are
 * validated separately.
 *
 * @param content - Instruction-file contents.
 *
 * @returns Inline documentation paths mentioned in the content.
 *
 */
function getInlineDocumentationReferences(content) {
  const documentationReferencePattern = /`((?:frontend\/)?docs\/[^`]+)`/g;

  return [...content.matchAll(documentationReferencePattern)]
    .map((match) => match[1].split("#", 1)[0])
    .filter((reference) => reference.endsWith(".md"));
}

/**
 * Resolves a documentation path relative to the frontend workspace.
 *
 * @remarks
 *
 * Repository-root references retain their prefix; workspace-relative paths are
 * prefixed with `frontend/`.
 *
 * @param reference - Inline-code documentation path.
 *
 * @returns Repository-relative documentation path.
 *
 */
function resolveWorkspaceDocumentationReference(reference) {
  return reference.startsWith("frontend/")
    ? reference
    : `frontend/${reference}`;
}

/**
 * Validates explicitly named skill instruction files.
 *
 * @remarks
 *
 * Skill paths resolve from the repository root `.agents/skills/` boundary.
 *
 * @param filePath - Repository-relative path to the referring instruction file.
 *
 * @param content - Instruction-file contents.
 *
 * @param repositoryFiles - Git-visible file paths used to resolve references.
 *
 * @returns Findings for missing skill paths.
 *
 */
function validateSkillReferences(filePath, content, repositoryFiles) {
  const findings = [];

  for (const reference of getSkillReferences(content)) {
    if (
      reference.startsWith(".github/skills/") ||
      reference.startsWith("frontend/.github/skills/")
    ) {
      findings.push(
        `${filePath} references legacy skill path: ${reference}; move it under .agents/skills/.`,
      );
      continue;
    }
    if (!pathExists(reference, repositoryFiles)) {
      findings.push(`${filePath} references a missing skill: ${reference}.`);
    }
  }

  return findings;
}

/**
 * Extracts local Markdown link destinations while ignoring external URLs.
 *
 * @remarks
 *
 * Angle-bracket destinations may include spaces; unbracketed titles are
 * excluded from the resolved path.
 *
 * @param content - Markdown content to inspect.
 *
 * @returns Local, non-anchor link targets.
 *
 */
function getMarkdownLinkTargets(content) {
  const targets = [];

  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const rawTarget = match[1]?.trim();

    if (rawTarget === undefined || rawTarget.length === 0) {
      continue;
    }

    const target =
      rawTarget.startsWith("<") && rawTarget.endsWith(">")
        ? rawTarget.slice(1, -1)
        : rawTarget.split(/\s/, 1)[0];
    const isExternal =
      target !== undefined &&
      (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target) || target.startsWith("#"));

    if (!isExternal && target !== undefined) {
      targets.push(target);
    }
  }

  return targets;
}

/**
 * Resolves a Markdown target relative to its instruction file.
 *
 * @remarks
 *
 * URL query strings and fragments do not participate in repository-path lookup.
 *
 * @param filePath - Repository-relative path to the referring instruction file.
 *
 * @param target - Markdown link destination.
 *
 * @returns Normalized repository-relative path, or undefined for a root URL.
 *
 */
function resolveMarkdownReference(filePath, target) {
  const localTarget = target.split(/[?#]/, 1)[0];

  if (localTarget.length === 0) {
    return undefined;
  }

  const repositoryTarget = localTarget.startsWith("/")
    ? localTarget.slice(1)
    : posix.join(dirname(filePath), localTarget);

  return posix.normalize(repositoryTarget);
}

/**
 * Finds explicit references to skill instruction files.
 *
 * @remarks
 *
 * The matcher accepts both frontend-workspace-relative and repository-relative
 * skill paths.
 *
 * @param content - Instruction-file contents.
 *
 * @returns Skill paths mentioned in the content.
 *
 */
function getSkillReferences(content) {
  return [...content.matchAll(skillReferencePattern)].map((match) => match[0]);
}

/**
 * Determines whether a repository path exists as a file or directory.
 *
 * @remarks
 *
 * Directories are inferred from their Git-visible child files.
 *
 * @param repositoryPath - Normalized repository-relative file or directory path.
 *
 * @param repositoryFiles - Git-visible repository file paths.
 *
 * @returns Whether the target exists in the repository file listing.
 *
 */
function pathExists(repositoryPath, repositoryFiles) {
  if (repositoryFiles.has(repositoryPath)) {
    return true;
  }

  const directoryPrefix =
    repositoryPath === "." ? "" : `${repositoryPath.replace(/\/$/, "")}/`;

  return [...repositoryFiles].some((filePath) =>
    filePath.startsWith(directoryPrefix),
  );
}

/**
 * Collects directories implied by the repository file listing.
 *
 * @remarks
 *
 * The repository root is always included.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @returns Repository-relative directory paths, including the root.
 *
 */
function collectDirectories(filePaths) {
  const directories = new Set(["."]);

  for (const filePath of filePaths) {
    const segments = filePath.split("/");

    for (let index = 1; index < segments.length; index += 1) {
      directories.add(segments.slice(0, index).join("/"));
    }
  }

  return directories;
}

/**
 * Checks whether a boundary contains any owned file other than its AGENTS.md.
 *
 * @remarks
 *
 * Empty structural directories are absent from Git's file listing and cannot
 * justify an instruction boundary.
 *
 * @param boundaryPath - Repository-relative boundary directory.
 *
 * @param filePaths - Git-visible repository-relative file paths.
 *
 * @returns Whether at least one non-instruction file remains in the boundary.
 *
 */
function hasOwnedFiles(boundaryPath, filePaths) {
  if (boundaryPath === ".") {
    return filePaths.some((filePath) => filePath !== agentFileName);
  }

  const boundaryPrefix = `${boundaryPath}/`;

  return filePaths.some(
    (filePath) =>
      filePath.startsWith(boundaryPrefix) &&
      filePath !== `${boundaryPath}/${agentFileName}`,
  );
}

/**
 * Builds the required instruction-file path for a registered boundary.
 *
 * @remarks
 *
 * The repository root uses the bare canonical filename.
 *
 * @param boundaryPath - Repository-relative boundary directory.
 *
 * @returns The boundary's canonical AGENTS.md path.
 *
 */
function getAgentPath(boundaryPath) {
  return boundaryPath === "."
    ? agentFileName
    : `${boundaryPath}/${agentFileName}`;
}

/**
 * Determines whether a path is external vendor content excluded from ownership.
 *
 * @remarks
 *
 * All `node_modules` descendants and explicitly configured vendor roots are
 * ignored without traversing their instruction files.
 *
 * @param filePath - Repository-relative path to inspect.
 *
 * @param config - Governance configuration containing external roots.
 *
 * @returns Whether the path is below a registered external root or node_modules.
 *
 */
function isExternalPath(filePath, config) {
  const hasExternalSegment = filePath.split("/").includes("node_modules");
  const hasExternalRoot = config.externalRoots.some(
    (externalRoot) =>
      filePath === externalRoot || filePath.startsWith(`${externalRoot}/`),
  );

  return hasExternalSegment || hasExternalRoot;
}

/**
 * Determines whether an instruction file is placed in generated output.
 *
 * @remarks
 *
 * Classification is based on any configured path segment, independent of
 * nesting depth.
 *
 * @param filePath - Repository-relative instruction-file path.
 *
 * @param config - Governance configuration containing generated directory names.
 *
 * @returns Whether any path segment is classified as generated.
 *
 */
function isGeneratedPath(filePath, config) {
  return filePath
    .split("/")
    .some((segment) => config.generatedDirectoryNames.includes(segment));
}

/**
 * Lists Git-visible repository files required by the governance checker.
 *
 * @remarks
 *
 * Both cached and unignored untracked files are included.
 *
 * @returns Repository-relative paths to tracked and unignored untracked files.
 *
 * @throws {Error} - When Git cannot enumerate repository files.
 *
 */
function listRepositoryFiles() {
  return execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: repositoryRoot, encoding: "utf8" },
  )
    .split("\0")
    .filter(
      (filePath) =>
        filePath.length > 0 &&
        ts.sys.fileExists(resolve(repositoryRoot, filePath)),
    );
}

/**
 * Reads the governance config, repository paths, and content needed for checks.
 *
 * @remarks
 *
 * Only candidate instruction files are read; generated and external directories
 * are not recursively traversed.
 *
 * @returns Governance inputs for {@link validateGovernance}.
 *
 * @throws {Error} - When required repository files cannot be read.
 *
 */
function readGovernanceInputs() {
  const configPath = resolve(repositoryRoot, "agents.config.json");
  const configContent = ts.sys.readFile(configPath);

  if (configContent === undefined) {
    throw new Error("Could not read repository file: agents.config.json");
  }

  const config = JSON.parse(configContent);
  const filePaths = listRepositoryFiles();
  const referencedInputs = filePaths.filter(
    (filePath) =>
      (basename(filePath).toLowerCase() === agentFileName.toLowerCase() &&
        !isExternalPath(filePath, config)) ||
      (filePath.startsWith(customAgentDirectory) &&
        filePath.endsWith(".agent.md")),
  );
  const fileContents = {};

  for (const filePath of referencedInputs) {
    const content = ts.sys.readFile(resolve(repositoryRoot, filePath));

    if (content === undefined) {
      throw new Error(`Could not read repository file: ${filePath}`);
    }

    fileContents[filePath] = content;
  }

  return { config, filePaths, fileContents };
}

/**
 * Runs the repository AGENTS policy check and prints its result.
 *
 * @remarks
 *
 * A nonzero return value indicates policy findings; the direct-invocation
 * block assigns it to the process exit code.
 *
 * @returns Zero when all required files pass, or one when findings exist.
 *
 * @throws {Error} - When Git or a required repository file cannot be read.
 *
 * @sideEffects Writes findings or a success summary to the console.
 *
 */
function runCheck() {
  const { config, filePaths, fileContents } = readGovernanceInputs();
  const findings = validateGovernance(config, filePaths, fileContents);

  if (findings.length > 0) {
    console.error("AGENTS.md governance violations were found:");

    for (const finding of findings) {
      console.error(finding);
    }

    return 1;
  }

  const instructionCount = filePaths.filter(
    (filePath) =>
      basename(filePath) === agentFileName && !isExternalPath(filePath, config),
  ).length;
  const customAgentCount = Array.isArray(config.agentProfiles)
    ? config.agentProfiles.length
    : 0;

  console.log(
    `Validated ${instructionCount} project-owned AGENTS.md files, ${customAgentCount} custom agent profiles, and registered boundaries.`,
  );
  return 0;
}

/**
 * Entry-point argument supplied by Node when this module is executed.
 *
 * @remarks
 *
 * It may be absent when Node does not provide a script path.
 *
 */
const invokedFile = process.argv[1];
/**
 * Whether the current module is the script Node was asked to execute.
 *
 * @remarks
 *
 * Only direct invocation runs the repository check; imports expose validation
 * helpers without changing the process exit code.
 *
 */
const isInvokedDirectly =
  invokedFile !== undefined &&
  import.meta.url === pathToFileURL(resolve(invokedFile)).href;

if (isInvokedDirectly) {
  process.exitCode = runCheck();
}
