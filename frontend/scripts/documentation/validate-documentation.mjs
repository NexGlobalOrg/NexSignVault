import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";

/**
 * Absolute repository root resolved from the frontend script location.
 *
 * @remarks
 * Scripts resolve repository documents from this stable root regardless of the caller directory.
 *
 */
const defaultRootDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
/**
 * Directory names excluded from repository Markdown traversal.
 *
 * @remarks
 * Traversal skips these generated, vendored, and dependency directories so only authored Markdown is validated.
 *
 */
const excludedMarkdownDirectories = new Set([
  ".git",
  ".playwright-mcp",
  "coverage",
  "dist",
  "graphify-out",
  "node_modules",
  "storybook-static",
  "vendor",
]);
/**
 * GitHub-supported HTML tags allowed in the root README.
 *
 * @remarks
 * The README identity block may only use these GitHub-supported HTML elements.
 *
 */
const allowedReadmeTags = new Set([
  "a",
  "br",
  "details",
  "div",
  "em",
  "img",
  "p",
  "picture",
  "source",
  "strong",
  "sub",
  "summary",
  "sup",
]);
/**
 * Standard screenshot filename pattern.
 *
 * @remarks
 * Screenshot filenames encode the surface, theme, and viewport so pairing and dimensions can be verified.
 *
 */
const screenshotFilePattern =
  /^([a-z0-9][a-z0-9-]*)-(light|dark)-(desktop|mobile)\.webp$/u;
/**
 * Parses a screenshot filename into its canonical surface name and metadata.
 *
 * @remarks
 * Surface segments must be lowercase alphanumeric words separated by single
 * hyphens, preserving the original naming contract without a nested regex.
 *
 * @param fileName - Screenshot filename without directory prefix.
 *
 * @returns Parsed surface, theme, and viewport, or null when invalid.
 *
 */
function parseScreenshotFileName(fileName) {
  const match = fileName.match(screenshotFilePattern);
  if (match === null) return null;
  const surface = match[1] ?? "";
  const isCanonicalSurface = surface
    .split("-")
    .every((part) => /^[a-z0-9]+$/u.test(part));
  if (!isCanonicalSurface) return null;
  return { surface, theme: match[2] ?? "", viewport: match[3] ?? "" };
}
/**
 * README screenshot target prefix.
 *
 * @remarks
 * README screenshot references must point at the canonical screenshot folder using this prefix.
 *
 */
const screenshotTargetPrefix = "./frontend/docs/screenshots/readme/";
/**
 * Screenshot directory relative to the repository root.
 *
 * @remarks
 * Screenshot inventory checks read this folder relative to the repository root.
 *
 */
const screenshotDirectory = "frontend/docs/screenshots/readme";
/**
 * Screenshot guide path relative to the repository root.
 *
 * @remarks
 * The screenshot guide must list every referenced screenshot filename.
 *
 */
const screenshotGuidePath =
  "frontend/docs/engineering/screenshot-generation.md";
/**
 * Documentation standard path relative to the repository root.
 *
 * @remarks
 * The documentation standard must declare every required maintained section.
 *
 */
const documentationStandardPath =
  "frontend/docs/engineering/documentation-standards.md";
/**
 * Standard screenshot dimensions in CSS pixels.
 *
 * @remarks
 * Screenshot dimensions are validated against the approved desktop and mobile viewport sizes.
 *
 */
const standardViewports = {
  desktop: { width: 1440, height: 1000 },
  mobile: { width: 390, height: 844 },
};
/**
 * Required README heading anchors in canonical navigation order.
 *
 * @remarks
 * Every listed anchor must exist as a heading slug in the root README.
 *
 */
const requiredReadmeHeadingAnchors = [
  "product-overview",
  "screenshots",
  "capabilities",
  "document-and-envelope-management",
  "signing-workflows",
  "templates-and-contacts",
  "document-integrity-and-auditability",
  "frontend-experience",
  "light-and-dark-themes",
  "desktop-and-mobile-responsiveness",
  "architecture",
  "technology-stack",
  "nex-ui-integration",
  "local-development",
  "configuration",
  "mock-backend-architecture",
  "self-hosting",
  "testing-and-quality-standards",
  "documentation",
  "contributing",
  "license",
];
/**
 * Required root README navigation anchors in heading order.
 *
 * @remarks
 * The README navigation row must expose these canonical section anchors in order.
 *
 */
const expectedNavAnchors = [
  requiredReadmeHeadingAnchors[1],
  requiredReadmeHeadingAnchors[2],
  requiredReadmeHeadingAnchors[13],
  requiredReadmeHeadingAnchors[18],
  requiredReadmeHeadingAnchors[19],
];
/**
 * Allowed external badge image prefixes.
 *
 * @remarks
 * Badge images must come from the approved workflow and shields.io sources.
 *
 */
const allowedBadgePrefixes = [
  "https://github.com/NexGlobalOrg/NexSignVault/actions/workflows/",
  "https://img.shields.io/badge/",
];
/**
 * Required headings in the canonical documentation standard.
 *
 * @remarks
 * The documentation standard must preserve every required section heading.
 *
 */
const requiredStandardHeadings = [
  "## Scope and authority",
  "## README identity block",
  "## Badges and navigation",
  "## README content and writing",
  "## Screenshots and visual assets",
  "## Documentation maintenance",
  "## Automated validation",
  "## Manual review",
];
/**
 * Required README local documentation markers.
 *
 * @remarks
 * The README must keep these canonical project markers and policy references.
 *
 */
const requiredReadmeContent = [
  "NexSignVault",
  "./frontend/README.md",
  "./frontend/docs/engineering/documentation-standards.md",
  "./frontend/docs/engineering/screenshot-generation.md",
  "./frontend/docs/engineering/quality-gates.md",
  "./CONTRIBUTING.md",
  "./SECURITY.md",
  "Implemented in the current prototype",
  "Planned and not implemented",
  "No license is granted.",
];
/**
 * Repository-relative path of the implementation record template.
 *
 * @remarks
 * It is required documentation and contains mandatory workflow markers.
 *
 */
const implementationTemplatePath =
  "frontend/docs/implementation-plan/TEMPLATE.md";
/**
 * Required maintained documentation files.
 *
 * @remarks
 * These maintained documentation files must exist at the repository boundary.
 *
 */
const requiredDocumentationFiles = [
  "README.md",
  "frontend/README.md",
  documentationStandardPath,
  screenshotGuidePath,
  "frontend/docs/engineering/quality-gates.md",
  "frontend/docs/engineering/implementation-workflow.md",
  implementationTemplatePath,
  "CONTRIBUTING.md",
  "SECURITY.md",
];
/**
 * Markers that keep the implementation template aligned with the mandatory workflow.
 *
 * @remarks
 * The markers enforce the ordered checklist and Validation Plan structure for
 * every newly created frontend implementation record.
 *
 */
const requiredWorkflowTemplateMarkers = [
  "## 39. Validation Plan",
  "## 40. Mandatory Implementation Workflow",
  "1. Read applicable AGENTS.md files and skills.",
  "5. Obtain independent plan review before implementation.",
  "9. Run full canonical lint, formatting, typecheck, tests, coverage, architecture, security checks, builds and quality gates.",
  "13. Execute real Husky hooks; never use --no-verify or validation bypasses.",
  "17. Leave the pull request open for manual owner merge; never automatically merge.",
  "18. After owner merge, verify actual main CI, synchronize safely and finalize delivery evidence.",
];
/**
 * Built-in pnpm commands accepted in README examples.
 *
 * @remarks
 * README command examples may call built-in pnpm commands or declared package scripts.
 *
 */
const pnpmBuiltInCommands = new Set([
  "add",
  "install",
  "audit",
  "exec",
  "dlx",
  "run",
]);

/**
 * Reads UTF-8 text content through TypeScript's file system host.
 *
 * @remarks
 * Host file reads keep repository tooling away from dynamic node:fs paths
 * while preserving missing-file failures.
 *
 * @param filePath - Absolute path of the UTF-8 text file.
 *
 * @returns Complete decoded file contents.
 *
 * @throws {Error} When the file cannot be read.
 *
 */
function readTextFile(filePath) {
  const content = ts.sys.readFile(filePath);
  if (content === undefined) {
    throw new Error(`Unable to read UTF-8 file: ${filePath}`);
  }
  return content;
}

/**
 * Reads raw bytes for image assets such as WebP screenshots.
 *
 * @remarks
 * The Node builtin module is resolved at call time so the binary reader stays
 * isolated behind one documented helper.
 *
 * @param filePath - Absolute path of the binary asset.
 *
 * @returns Raw file bytes.
 *
 */
function readBinaryFile(filePath) {
  const nodeFileSystem = process.getBuiltinModule("node:fs");
  return nodeFileSystem.readFileSync(filePath);
}

/**
 * Checks whether a path exists as a file or directory.
 *
 * @remarks
 * TypeScript host checks avoid direct node:fs existence calls.
 *
 * @param candidatePath - Absolute path to check.
 *
 * @returns Whether the path is an existing file or directory.
 *
 */
function pathExists(candidatePath) {
  return (
    ts.sys.fileExists(candidatePath) || ts.sys.directoryExists(candidatePath)
  );
}

/**
 * Lists directory entries with their directory classification.
 *
 * @remarks
 * The returned entries expose the small `name` and `isDirectory` surface the
 * documentation checks consume.
 *
 * @param directoryPath - Absolute directory to list.
 *
 * @returns Files followed by directories, each with an `isDirectory` predicate.
 *
 */
function readDirectoryEntries(directoryPath) {
  const { files, directories } =
    ts.sys.getAccessibleFileSystemEntries(directoryPath);
  return [
    ...files.map((name) => ({ name, isDirectory: () => false })),
    ...directories.map((name) => ({ name, isDirectory: () => true })),
  ];
}

/**
 * Reads WebP dimensions from RIFF chunk headers without dependencies.
 *
 * @param buffer - Complete WebP file contents.
 *
 * @returns Image dimensions, or null for unsupported or malformed input.
 *
 * @remarks
 * Screenshot dimensions are verified directly from WebP header bytes without external image dependencies.
 *
 */
export function readWebpDimensions(buffer) {
  if (
    buffer.length < 30 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return {
      width:
        1 +
        (buffer[24] ?? 0) +
        ((buffer[25] ?? 0) << 8) +
        ((buffer[26] ?? 0) << 16),
      height:
        1 +
        (buffer[27] ?? 0) +
        ((buffer[28] ?? 0) << 8) +
        ((buffer[29] ?? 0) << 16),
    };
  }
  if (chunk === "VP8 ") {
    if (buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) {
      return null;
    }
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === "VP8L") {
    if (buffer[20] !== 0x2f) return null;
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  return null;
}

/**
 * Removes fenced and inline code from Markdown source.
 *
 * @param content - Markdown document.
 *
 * @returns Document content without code examples.
 *
 * @remarks
 * Link and HTML validation ignores fenced and inline code examples.
 *
 */
function stripCode(content) {
  return content
    .replaceAll(/```[\s\S]*?```/gu, "")
    .replaceAll(/`[^`\n]*`/gu, "");
}

/**
 * Converts heading text into a GitHub-style anchor slug.
 *
 * @param heading - Heading text without leading hash markers.
 *
 * @returns Lowercase anchor slug.
 *
 * @remarks
 * GitHub-style anchors are computed with the same lowercasing and punctuation rules as rendered Markdown.
 *
 */
function headingSlug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s-]/gu, "")
    .replaceAll(/\s+/gu, "-");
}

/**
 * Extracts heading metadata from Markdown content.
 *
 * @param content - Markdown document.
 *
 * @returns Heading levels, text, and slugs in document order.
 *
 * @remarks
 * Heading metadata drives anchor validation and ordering checks across the README and linked documents.
 *
 */
function extractHeadings(content) {
  return [...content.matchAll(/^(#{1,6})\s+(.+)$/gmu)].map((match) => ({
    level: (match[1] ?? "").length,
    text: (match[2] ?? "").trim(),
    slug: headingSlug(match[2] ?? ""),
  }));
}

/**
 * Literal attribute patterns for the HTML attributes read by the README checks.
 *
 * @remarks
 * The attribute name allowlist avoids building regular expressions from input.
 *
 */
const attributeValuePatterns = {
  src: /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
  alt: /(?:^|\s)alt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
  media: /(?:^|\s)media\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
  srcset: /(?:^|\s)srcset\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
  width: /(?:^|\s)width\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
  height: /(?:^|\s)height\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu,
};

/**
 * Reads one HTML attribute from a raw tag attribute string.
 *
 * @param attributes - Raw attribute text inside an HTML tag.
 *
 * @param name - Attribute name to read.
 *
 * @returns Attribute value, or null when absent.
 *
 * @remarks
 * HTML attribute values are read from the allowlisted attribute names used by the README identity block.
 *
 */
function readAttribute(attributes, name) {
  const pattern = attributeValuePatterns[name];
  if (pattern === undefined) return null;
  const match = pattern.exec(attributes);
  if (match === null) return null;
  return match[1] ?? match[2] ?? match[3] ?? null;
}

/**
 * Checks whether a resolved path remains inside a directory.
 *
 * @param rootDirectory - Absolute root directory.
 *
 * @param candidate - Absolute candidate path.
 *
 * @returns Whether the candidate is inside the root.
 *
 * @remarks
 * Local reference checks ignore targets that escape the repository root.
 *
 */
function isWithinDirectory(rootDirectory, candidate) {
  const relation = relative(rootDirectory, candidate);
  return (
    relation === "" || (!relation.startsWith("..") && !relation.startsWith("/"))
  );
}

/**
 * Extracts Markdown and HTML link/asset references from content.
 *
 * @param content - Markdown content with code removed.
 *
 * @returns Local and external targets in document order.
 *
 * @remarks
 * Markdown images, links, and HTML targets are collected so local asset and anchor validation can inspect them.
 *
 */
function extractReferences(content) {
  const references = [];
  for (const match of content.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/gu)) {
    references.push({ target: match[2] ?? "", isAsset: true });
  }
  for (const match of content.matchAll(
    /(?<!!)\[([^\]]*)\]\(([^)\s]+)[^)]*\)/gu,
  )) {
    references.push({ target: match[2] ?? "", isAsset: false });
  }
  for (const match of content.matchAll(/(?:src|srcset|href)="([^"]+)"/gu)) {
    const target = (match[1] ?? "").split(/\s+/u)[0] ?? "";
    if (target.length > 0) {
      references.push({ target, isAsset: /^src/u.test(match[0]) });
    }
  }
  return references;
}

/**
 * Reports a missing heading anchor when the decoded fragment is absent.
 *
 * @remarks
 * Both self references and linked Markdown fragments share this diagnostic.
 *
 * @param findings - Finding list receiving the missing-anchor message.
 *
 * @param filePath - Repository-relative file containing the reference.
 *
 * @param target - Original Markdown target text.
 *
 * @param headings - Slugs present in the target document.
 *
 * @param fragment - Encoded fragment to look up.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function reportMissingAnchor(findings, filePath, target, headings, fragment) {
  if (!headings.has(decodeURIComponent(fragment))) {
    findings.push(
      `${filePath}: local anchor does not match a heading slug: ${target}.`,
    );
  }
}

/**
 * Builds the set of heading slugs declared by Markdown content.
 *
 * @remarks
 * Anchor validation compares decoded fragments against these slugs.
 *
 * @param content - Markdown document source.
 *
 * @returns Set of heading anchor slugs.
 *
 */
function collectHeadingSlugs(content) {
  return new Set(extractHeadings(content).map((heading) => heading.slug));
}

/**
 * Checks whether a reference points outside the repository.
 *
 * @remarks
 * External protocols and inline data URLs are ignored by local checks.
 *
 * @param target - Markdown reference target.
 *
 * @returns Whether the target uses an external or inline scheme.
 *
 */
function isExternalReference(target) {
  const externalPrefixes = ["http://", "https://", "mailto:", "tel:", "data:"];
  return externalPrefixes.some((prefix) => target.startsWith(prefix));
}

/**
 * Validates one Markdown reference against the repository inventory.
 *
 * @remarks
 * Local anchors, missing targets, and linked-document fragments each produce
 * actionable findings without stopping the remaining reference checks.
 *
 * @param state - Shared validation state for entries and resolvers.
 *
 * @param state.rootDirectory - Absolute repository root.
 *
 * @param state.fileExists - File existence checker.
 *
 * @param state.readText - File content reader.
 *
 * @param state.normalizedEntries - Normalized Markdown contents by path.
 *
 * @param filePath - Repository-relative source file path.
 *
 * @param sourcePath - Absolute source file path.
 *
 * @param sourceHeadings - Heading slugs in the source document.
 *
 * @param target - Reference target text.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function validateReference(
  state,
  filePath,
  sourcePath,
  sourceHeadings,
  target,
  findings,
) {
  if (isExternalReference(target)) return;
  if (target.startsWith("#")) {
    reportMissingAnchor(
      findings,
      filePath,
      target,
      sourceHeadings,
      target.slice(1),
    );
    return;
  }
  const [pathPart = "", fragment] = target.split("#");
  const decodedPath = decodeURIComponent(pathPart.split("?")[0] ?? "");
  if (decodedPath.length === 0) return;
  const resolvedPath = resolve(dirname(sourcePath), decodedPath);
  if (!isWithinDirectory(state.rootDirectory, resolvedPath)) return;
  if (!state.fileExists(resolvedPath)) {
    findings.push(`${filePath}: local target does not exist: ${target}.`);
    return;
  }
  if (fragment === undefined || !resolvedPath.endsWith(".md")) return;
  const targetRelative = relative(state.rootDirectory, resolvedPath).replaceAll(
    "\\",
    "/",
  );
  const targetContent =
    state.normalizedEntries.get(targetRelative) ?? state.readText(resolvedPath);
  reportMissingAnchor(
    findings,
    filePath,
    target,
    collectHeadingSlugs(targetContent),
    fragment,
  );
}

/**
 * Validates local links, assets, and heading anchors across Markdown files.
 *
 * @remarks
 * Repository documentation links, assets, and anchors are validated against
 * the Markdown inventory.
 *
 * @param entries - Repository-relative Markdown paths mapped to contents.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @param options - Optional resolver overrides for fixture tests.
 *
 * @param options.fileExists - File existence checker.
 *
 * @param options.readText - File content reader.
 *
 * @returns Actionable local reference findings.
 *
 */
export function validateMarkdownReferences(
  entries,
  rootDirectory,
  options = {},
) {
  const state = {
    rootDirectory,
    fileExists: options.fileExists ?? pathExists,
    readText: options.readText ?? readTextFile,
    normalizedEntries: new Map(
      [...entries].map(([filePath, content]) => [
        filePath.replaceAll("\\", "/"),
        content,
      ]),
    ),
  };
  const findings = [];
  for (const [filePath, content] of state.normalizedEntries) {
    const sourcePath = join(rootDirectory, filePath);
    const sourceHeadings = collectHeadingSlugs(content);
    for (const { target } of extractReferences(stripCode(content))) {
      validateReference(
        state,
        filePath,
        sourcePath,
        sourceHeadings,
        target,
        findings,
      );
    }
  }
  return findings;
}

/**
 * Computes a repository-relative Markdown path with forward slashes.
 *
 * @remarks
 * Shared by recursive traversal and entry collection.
 *
 * @param directory - Repository-relative directory prefix.
 *
 * @param name - Entry name within the directory.
 *
 * @returns Normalized repository-relative path.
 *
 */
function joinRelativePath(directory, name) {
  return (directory.length > 0 ? join(directory, name) : name).replaceAll(
    "\\",
    "/",
  );
}

/**
 * Recursively collects Markdown files from one directory.
 *
 * @remarks
 * Excluded directories are skipped and Markdown contents are stored by
 * repository-relative path.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @param directory - Repository-relative directory to traverse.
 *
 * @param files - Map receiving relative paths and contents.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function collectDirectoryMarkdown(rootDirectory, directory, files) {
  const absoluteDirectory = join(rootDirectory, directory);
  if (!pathExists(absoluteDirectory)) return;
  for (const entry of readDirectoryEntries(absoluteDirectory)) {
    collectMarkdownEntry(rootDirectory, directory, entry, files);
  }
}

/**
 * Records one traversed Markdown file or recurses into a subdirectory.
 *
 * @remarks
 * Excluded directories are skipped and only `.md` files are stored.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @param directory - Repository-relative directory containing the entry.
 *
 * @param entry - Directory entry with its name and directory predicate.
 *
 * @param files - Map receiving relative paths and contents.
 *
 * @returns No return value; discovered Markdown contents are added to the map.
 *
 */
function collectMarkdownEntry(rootDirectory, directory, entry, files) {
  if (!entry.isDirectory()) {
    if (!entry.name.endsWith(".md")) return;
    const relativePath = joinRelativePath(directory, entry.name);
    files.set(relativePath, readTextFile(join(rootDirectory, relativePath)));
    return;
  }
  if (excludedMarkdownDirectories.has(entry.name)) return;
  const nestedDirectory =
    directory.length > 0 ? join(directory, entry.name) : entry.name;
  collectDirectoryMarkdown(rootDirectory, nestedDirectory, files);
}

/**
 * Collects repository Markdown files for reference validation.
 *
 * @remarks
 * Reference validation traverses authored Markdown while skipping excluded
 * directories.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @param directory - Repository-relative directory to traverse.
 *
 * @returns Map of relative paths to Markdown contents.
 *
 */
function collectMarkdownFiles(rootDirectory, directory = "") {
  const files = new Map();
  collectDirectoryMarkdown(rootDirectory, directory, files);
  return files;
}

/**
 * Extracts the screenshot filename from a README-relative target.
 *
 * @remarks
 * Targets outside the canonical screenshot prefix yield an empty filename.
 *
 * @param target - Screenshot target from a README reference.
 *
 * @returns Screenshot filename, or an empty string when the prefix differs.
 *
 */
function screenshotFileName(target) {
  return target.startsWith(screenshotTargetPrefix)
    ? target.slice(screenshotTargetPrefix.length)
    : "";
}

/**
 * Validates screenshot alt text length and theme description.
 *
 * @remarks
 * Alt text must describe the view and mention the filename theme.
 *
 * @param alt - Alt text supplied by the reference.
 *
 * @param theme - Light or dark theme encoded in the filename.
 *
 * @param target - Original screenshot target text.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotAlt(alt, theme, target, findings) {
  const missingTheme = !alt.toLowerCase().includes(theme);
  if (alt.trim().length < 20 || missingTheme) {
    findings.push(
      `README screenshot alt text must describe the view and ${theme} theme: ${target}.`,
    );
  }
}

/**
 * Validates screenshot dimensions against the approved viewport sizes.
 *
 * @remarks
 * Invalid images and viewport mismatches are reported separately.
 *
 * @param input - Screenshot validation input with a dimension reader.
 *
 * @param viewport - Desktop or mobile viewport encoded in the filename.
 *
 * @param target - Original screenshot target text.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotDimensions(input, viewport, target, findings) {
  const dimensions = input.readDimensions(target);
  const expected = standardViewports[viewport];
  if (dimensions === null) {
    findings.push(`README screenshot is not a valid WebP image: ${target}.`);
    return;
  }
  if (expected === undefined) return;
  const hasExpectedSize =
    dimensions.width === expected.width &&
    dimensions.height === expected.height;
  if (!hasExpectedSize) {
    findings.push(
      `README screenshot must be ${expected.width}x${expected.height} for ${viewport}: ${target} is ${dimensions.width}x${dimensions.height}.`,
    );
  }
}

/**
 * Validates one screenshot reference and records its filename as seen.
 *
 * @remarks
 * Naming, duplicate, alt text, dimensions, and guide-listing checks run in a
 * fixed order matching the original validator.
 *
 * @param input - Screenshot validation input.
 *
 * @param reference - Reference with alt text and target.
 *
 * @param seenTargets - Set of already validated screenshot filenames.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotReference(input, reference, seenTargets, findings) {
  const { alt, target } = reference;
  const fileName = screenshotFileName(target);
  const parsed = fileName.length > 0 ? parseScreenshotFileName(fileName) : null;
  if (parsed === null) {
    findings.push(
      `README screenshot must use frontend/docs/screenshots/readme/surface-theme-viewport.webp naming: ${target}.`,
    );
    return;
  }
  if (seenTargets.has(fileName)) {
    findings.push(`README screenshot is referenced more than once: ${target}.`);
    return;
  }
  seenTargets.add(fileName);
  inspectScreenshotAlt(alt, parsed.theme, target, findings);
  inspectScreenshotDimensions(input, parsed.viewport, target, findings);
  if (!input.guideContent.includes(fileName)) {
    findings.push(
      `README screenshot is not listed in frontend/docs/engineering/screenshot-generation.md: ${fileName}.`,
    );
  }
}

/**
 * Groups screenshot references into light/dark pairs by surface and viewport.
 *
 * @remarks
 * Invalid filenames are skipped because naming diagnostics are reported
 * elsewhere.
 *
 * @param references - Screenshot references with alt text and target.
 *
 * @returns Map of pair keys to light and dark alt text entries.
 *
 */
function groupScreenshotPairs(references) {
  const grouped = new Map();
  for (const { alt, target } of references) {
    const fileName = screenshotFileName(target);
    const parsed =
      fileName.length > 0 ? parseScreenshotFileName(fileName) : null;
    if (parsed === null) continue;
    const key = `${parsed.surface}-${parsed.viewport}`;
    const entry = grouped.get(key) ?? {};
    if (parsed.theme === "light") entry.light = alt;
    if (parsed.theme === "dark") entry.dark = alt;
    grouped.set(key, entry);
  }
  return grouped;
}

/**
 * Validates that every screenshot pair has distinct light and dark alt text.
 *
 * @remarks
 * Missing or duplicate alt text pairs are reported with the pair key.
 *
 * @param grouped - Screenshot pairs grouped by surface and viewport.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotPairs(grouped, findings) {
  for (const [key, entry] of grouped) {
    const hasBothThemes = entry.light !== undefined && entry.dark !== undefined;
    if (!hasBothThemes) {
      findings.push(`README screenshot ${key} is missing its light/dark pair.`);
    } else if (entry.light === entry.dark) {
      findings.push(
        `README light/dark screenshot pair ${key} must have distinct alt text.`,
      );
    }
  }
}

/**
 * Validates the screenshot directory inventory for WebP files and orphans.
 *
 * @remarks
 * Directories must contain only WebP screenshots and every file must be
 * referenced by the README.
 *
 * @param directoryFiles - Filenames present in the screenshot directory.
 *
 * @param seenTargets - Filenames referenced by the README.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotDirectory(directoryFiles, seenTargets, findings) {
  for (const fileName of directoryFiles) {
    if (!fileName.endsWith(".webp")) {
      findings.push(
        `frontend/docs/screenshots/readme must contain only WebP screenshots: ${fileName}.`,
      );
      continue;
    }
    if (!seenTargets.has(fileName)) {
      findings.push(
        `frontend/docs/screenshots/readme contains an unreferenced screenshot: ${fileName}.`,
      );
    }
  }
}

/**
 * Validates screenshot naming, dimensions, pairing, alt text, guide inventory,
 * and orphaned files.
 *
 * @remarks
 * Screenshot references are checked for naming, uniqueness, dimensions,
 * pairing, guide inventory, and orphans.
 *
 * @param input - Parsed screenshot references and directory metadata.
 *
 * @param input.references - README screenshot references with alt text.
 *
 * @param input.directoryFiles - Files present in the screenshot directory.
 *
 * @param input.guideContent - Screenshot guide source.
 *
 * @param input.readDimensions - Dimension reader returning null for invalid images.
 *
 * @returns Actionable screenshot findings.
 *
 */
export function validateScreenshotManifest(input) {
  const findings = [];
  const seenTargets = new Set();
  for (const reference of input.references) {
    inspectScreenshotReference(input, reference, seenTargets, findings);
  }
  inspectScreenshotPairs(groupScreenshotPairs(input.references), findings);
  inspectScreenshotDirectory(input.directoryFiles, seenTargets, findings);
  return findings;
}

/**
 * Reads the Makefile target names for README command validation.
 *
 * @param makefile - Root Makefile contents.
 *
 * @returns Set of declared target names.
 *
 * @remarks
 * README Make command examples are validated against declared root Makefile targets.
 *
 */
function readMakeTargets(makefile) {
  return new Set(
    [...makefile.matchAll(/^([a-zA-Z0-9_-]+):/gmu)].map(
      (match) => match[1] ?? "",
    ),
  );
}

/**
 * Builds filesystem-backed README validation context.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @returns Validation context for README checks.
 *
 * @remarks
 * README validation needs filesystem-backed package, environment, guide, and screenshot context.
 *
 */
export function createReadmeContext(rootDirectory) {
  const frontendRoot = join(rootDirectory, "frontend");
  const screenshotDirectoryPath = join(rootDirectory, screenshotDirectory);
  const screenshotRootPath = join(rootDirectory, "frontend/docs/screenshots");
  const screenshotDirectoryEntries = pathExists(screenshotDirectoryPath)
    ? readDirectoryEntries(screenshotDirectoryPath)
    : [];
  const screenshotRootEntries = pathExists(screenshotRootPath)
    ? readDirectoryEntries(screenshotRootPath)
    : [];
  return {
    rootDirectory,
    packageJson: JSON.parse(readTextFile(join(frontendRoot, "package.json"))),
    makefile: readTextFile(join(rootDirectory, "Makefile")),
    envExample: readTextFile(join(frontendRoot, ".env.example")),
    frontendReadme: readTextFile(join(frontendRoot, "README.md")),
    guideContent: pathExists(join(rootDirectory, screenshotGuidePath))
      ? readTextFile(join(rootDirectory, screenshotGuidePath))
      : "",
    screenshotDirectoryFiles: screenshotDirectoryEntries
      .filter((entry) => !entry.isDirectory())
      .map((entry) => entry.name)
      .sort(),
    screenshotRootFiles: screenshotRootEntries
      .filter((entry) => !entry.isDirectory())
      .map((entry) => entry.name)
      .sort(),
    fileExists: (path) => pathExists(path),
    readText: (path) => readTextFile(path),
  };
}

/**
 * Validates README heading structure, duplicates, and required anchors.
 *
 * @remarks
 * Returns the heading slug order so hero navigation can verify ordering
 * against the document headings.
 *
 * @param headings - Extracted README headings in document order.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 * @returns Heading slugs in document order.
 *
 */
function inspectReadmeHeadings(headings, findings) {
  const hasLevelOne = headings.some((heading) => heading.level === 1);
  if (hasLevelOne) {
    findings.push(
      "README must not include a redundant level-one project title.",
    );
  }
  const headingSlugOrder = headings.map((heading) => heading.slug);
  const headingSlugs = new Set(headingSlugOrder);
  for (const heading of headingSlugs) {
    const isDuplicate =
      headingSlugOrder.indexOf(heading) !==
      headingSlugOrder.lastIndexOf(heading);
    if (isDuplicate) {
      findings.push(`README contains duplicate heading anchor: ${heading}.`);
    }
  }
  for (const heading of requiredReadmeHeadingAnchors) {
    if (!headingSlugs.has(heading)) {
      findings.push(
        `README is missing the required "${heading}" heading anchor.`,
      );
    }
  }
  return headingSlugOrder;
}

/**
 * Finds the paragraph index used as the hero description.
 *
 * @remarks
 * The description is the first paragraph without an image or local nav link.
 *
 * @param heroParagraphs - Paragraph matches from the hero identity block.
 *
 * @returns Description paragraph index, or -1 when absent.
 *
 */
function findDescriptionIndex(heroParagraphs) {
  return heroParagraphs.findIndex(
    (match) =>
      !(match[0] ?? "").includes("<img") &&
      !/^\s*<a\s+href="#/u.test(match[1] ?? ""),
  );
}

/**
 * Validates the hero description paragraph text length.
 *
 * @remarks
 * The description must be a concise sentence of at least thirty characters.
 *
 * @param heroParagraphs - Paragraph matches from the hero identity block.
 *
 * @param descriptionIndex - Index of the description paragraph.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectHeroDescription(heroParagraphs, descriptionIndex, findings) {
  const descriptionText = (
    descriptionIndex >= 0 ? (heroParagraphs[descriptionIndex]?.[1] ?? "") : ""
  )
    .replaceAll(/<[^>]*>/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();
  if (descriptionText.length < 30) {
    findings.push(
      "README hero block must contain a concise description paragraph.",
    );
  }
}

/**
 * Finds the paragraph index containing hero badge images.
 *
 * @remarks
 * Badges are remote HTTPS images inside a hero paragraph.
 *
 * @param heroParagraphs - Paragraph matches from the hero identity block.
 *
 * @returns Badge paragraph index, or -1 when absent.
 *
 */
function findBadgeParagraphIndex(heroParagraphs) {
  return heroParagraphs.findIndex((match) =>
    /<img\s+[^>]*src="https:\/\//u.test(match[0] ?? ""),
  );
}

/**
 * Finds the paragraph index containing the local navigation row.
 *
 * @remarks
 * The navigation row contains at least two local section anchor links.
 *
 * @param heroParagraphs - Paragraph matches from the hero identity block.
 *
 * @returns Navigation paragraph index, or -1 when absent.
 *
 */
function findNavParagraphIndex(heroParagraphs) {
  return heroParagraphs.findIndex(
    (match) => ((match[0] ?? "").match(/<a\b[^>]*href="#/gu) ?? []).length >= 2,
  );
}

/**
 * Checks hero description, badge, and navigation paragraph ordering.
 *
 * @remarks
 * The hero must order description, badges, then navigation.
 *
 * @param descriptionIndex - Description paragraph index.
 *
 * @param badgeParagraphIndex - Zero-based position of the badge paragraph within the hero paragraphs.
 *
 * @param navParagraphIndex - Zero-based position of the navigation paragraph within the hero paragraphs.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectHeroOrdering(
  descriptionIndex,
  badgeParagraphIndex,
  navParagraphIndex,
  findings,
) {
  const hasRequiredParagraphs =
    descriptionIndex >= 0 && badgeParagraphIndex >= 0;
  if (!hasRequiredParagraphs) return;
  const isOutOfOrder =
    badgeParagraphIndex < descriptionIndex ||
    navParagraphIndex < badgeParagraphIndex;
  if (isOutOfOrder) {
    findings.push(
      "README hero block must order description, badges, then navigation.",
    );
  }
}

/**
 * Validates hero navigation anchors for uniqueness, slugs, and order.
 *
 * @remarks
 * Navigation links must match heading slugs in document order and include
 * every expected anchor.
 *
 * @param navAnchors - Anchor identifiers from the navigation row.
 *
 * @param headingSlugOrder - Heading slugs in README document order.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectNavAnchors(navAnchors, headingSlugOrder, findings) {
  const seenNavAnchors = new Set();
  let lastHeadingIndex = -1;
  for (const anchor of navAnchors) {
    if (seenNavAnchors.has(anchor)) {
      findings.push(`README navigation contains duplicate anchor #${anchor}.`);
      continue;
    }
    seenNavAnchors.add(anchor);
    const headingIndex = headingSlugOrder.indexOf(anchor);
    if (headingIndex < 0) {
      findings.push(
        `README navigation anchor #${anchor} does not match a heading slug.`,
      );
    } else if (headingIndex < lastHeadingIndex) {
      findings.push(
        `README navigation links must follow README heading order: #${anchor}.`,
      );
    } else {
      lastHeadingIndex = headingIndex;
    }
  }
  for (const anchor of expectedNavAnchors) {
    if (!seenNavAnchors.has(anchor)) {
      findings.push(
        `README navigation is missing the required #${anchor} link.`,
      );
    }
  }
}

/**
 * Validates the hero navigation row and its ordering relative to the hero.
 *
 * @remarks
 * Missing navigation rows are reported before anchor validation.
 *
 * @param heroParagraphs - Paragraph matches from the hero identity block.
 *
 * @param navParagraphIndex - Zero-based position of the navigation paragraph within the hero paragraphs.
 *
 * @param descriptionIndex - Description paragraph index.
 *
 * @param badgeParagraphIndex - Zero-based position of the badge paragraph within the hero paragraphs.
 *
 * @param headingSlugOrder - Heading slugs in README document order.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectHeroNavigation(
  heroParagraphs,
  navParagraphIndex,
  descriptionIndex,
  badgeParagraphIndex,
  headingSlugOrder,
  findings,
) {
  if (navParagraphIndex < 0) {
    findings.push(
      "README hero block must contain a navigation row of local section links.",
    );
    return;
  }
  inspectHeroOrdering(
    descriptionIndex,
    badgeParagraphIndex,
    navParagraphIndex,
    findings,
  );
  const navAnchors = [
    ...(heroParagraphs[navParagraphIndex]?.[0] ?? "").matchAll(
      /<a\b[^>]*href="#([^"]+)"/gu,
    ),
  ].map((match) => match[1] ?? "");
  inspectNavAnchors(navAnchors, headingSlugOrder, findings);
}

/**
 * Validates one hero badge image source and alt text.
 *
 * @remarks
 * Badge sources must use an allowed prefix and provide non-empty alt text.
 *
 * @param attributes - Raw attribute text for the badge image.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectHeroBadge(attributes, findings) {
  const src = readAttribute(attributes, "src") ?? "";
  const alt = readAttribute(attributes, "alt") ?? "";
  if (!allowedBadgePrefixes.some((prefix) => src.startsWith(prefix))) {
    findings.push(`README badge uses an unsupported source: ${src}.`);
  }
  if (alt.trim().length === 0) {
    findings.push(`README badge is missing alt text: ${src}.`);
  }
}

/**
 * Validates hero badge count, allowed sources, and alt text.
 *
 * @remarks
 * The hero supports at most four badges from approved sources.
 *
 * @param hero - Raw hero identity block content.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectHeroBadges(hero, findings) {
  const heroBadgeImages = [...hero.matchAll(/<img\s+([^>]*)>/gu)]
    .map((match) => match[1] ?? "")
    .filter((attributes) =>
      (readAttribute(attributes, "src") ?? "").startsWith("https://"),
    );
  if (heroBadgeImages.length > 4) {
    findings.push("README must not use more than four badges.");
  }
  for (const attributes of heroBadgeImages) {
    inspectHeroBadge(attributes, findings);
  }
}

/**
 * Validates the README hero identity block and its inner paragraphs.
 *
 * @remarks
 * The hero must exist once at the document start and contain the logo
 * picture, description, badges, and navigation row.
 *
 * @param content - Root README Markdown source.
 *
 * @param headingSlugOrder - Heading slugs in README document order.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeHero(content, headingSlugOrder, findings) {
  const heroMatch = content.match(
    /^<div align="center">\n([\s\S]*?)\n<\/div>\n/u,
  );
  const hero = heroMatch?.[1] ?? "";
  if (heroMatch === null) {
    findings.push(
      "README must open with one centered div hero identity block.",
    );
  }
  if ((content.match(/<div align="center">/gu) ?? []).length !== 1) {
    findings.push(
      "README must contain exactly one centered div hero identity block.",
    );
  }
  if (hero.length === 0) return;
  if (!hero.includes("<picture>")) {
    findings.push(
      "README hero block must contain the light/dark logo picture.",
    );
  }
  const heroParagraphs = [...hero.matchAll(/<p>([\s\S]*?)<\/p>/gu)];
  const descriptionIndex = findDescriptionIndex(heroParagraphs);
  inspectHeroDescription(heroParagraphs, descriptionIndex, findings);
  const badgeParagraphIndex = findBadgeParagraphIndex(heroParagraphs);
  const navParagraphIndex = findNavParagraphIndex(heroParagraphs);
  inspectHeroNavigation(
    heroParagraphs,
    navParagraphIndex,
    descriptionIndex,
    badgeParagraphIndex,
    headingSlugOrder,
    findings,
  );
  inspectHeroBadges(hero, findings);
}

/**
 * Parses a viewBox decimal coordinate string.
 *
 * @remarks
 * Only unsigned integers and simple decimal values are accepted.
 *
 * @param value - Raw coordinate text from the SVG viewBox.
 *
 * @returns Numeric coordinate, or null when the text is not a valid decimal.
 *
 */
function parseDecimalCoordinate(value) {
  if (value.length === 0) return null;
  if (!/^[0-9.]+$/u.test(value)) return null;
  const parts = value.split(".");
  if (parts.length > 2) return null;
  const isDigitsOnly = parts.every((part) => /^[0-9]+$/u.test(part));
  return isDigitsOnly ? Number(value) : null;
}

/**
 * Checks the README logo display ratio against the SVG viewBox ratio.
 *
 * @remarks
 * The comparison tolerates a small rounding difference of 0.01.
 *
 * @param svgSource - Light logo SVG source.
 *
 * @param width - Displayed logo width.
 *
 * @param height - Displayed logo height.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectLogoAspectRatio(svgSource, width, height, findings) {
  const viewBox = svgSource.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/u);
  if (viewBox === null) return;
  const viewBoxWidth = parseDecimalCoordinate(viewBox[1] ?? "");
  const viewBoxHeight = parseDecimalCoordinate(viewBox[2] ?? "");
  if (viewBoxWidth === null || viewBoxHeight === null) return;
  const expectedRatio = viewBoxWidth / viewBoxHeight;
  if (Math.abs(width / height - expectedRatio) > 0.01) {
    findings.push(
      "README logo width/height must preserve the SVG aspect ratio.",
    );
  }
}

/**
 * Validates logo source attributes, dimensions, and SVG aspect ratio.
 *
 * @remarks
 * Source attributes must select the dark and light SVGs with the approved
 * display size and alt text.
 *
 * @param sourceAttributes - Raw attributes of the picture source element.
 *
 * @param imageAttributes - Raw attributes of the fallback image element.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectLogoAttributes(
  sourceAttributes,
  imageAttributes,
  context,
  findings,
) {
  const media = readAttribute(sourceAttributes, "media") ?? "";
  const darkSrcset = readAttribute(sourceAttributes, "srcset") ?? "";
  const lightSrc = readAttribute(imageAttributes, "src") ?? "";
  const alt = readAttribute(imageAttributes, "alt") ?? "";
  const width = Number(readAttribute(imageAttributes, "width"));
  const height = Number(readAttribute(imageAttributes, "height"));
  if (!media.includes("prefers-color-scheme: dark")) {
    findings.push(
      "README logo source must switch on prefers-color-scheme: dark.",
    );
  }
  if (!darkSrcset.includes("nexsignvault-logo-dark.svg")) {
    findings.push("README logo must use the dark SVG.");
  }
  if (!lightSrc.includes("nexsignvault-logo-light.svg")) {
    findings.push("README logo must use the light SVG.");
  }
  if (alt !== "NexSignVault") {
    findings.push("README logo alt text must be exactly NexSignVault.");
  }
  if (width !== 200 || height !== 50) {
    findings.push(
      "README logo dimensions must match the approved 200x50 display size.",
    );
  }
  const svgPath = join(
    context.rootDirectory,
    "frontend/public/branding/nexsignvault-logo-light.svg",
  );
  if (context.fileExists(svgPath)) {
    inspectLogoAspectRatio(context.readText(svgPath), width, height, findings);
  }
}

/**
 * Validates the README logo picture block and its source attributes.
 *
 * @remarks
 * Exactly one picture block must contain one source and one fallback image.
 *
 * @param withoutCode - README content with code examples removed.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmePicture(withoutCode, context, findings) {
  const pictureBlocks = [
    ...withoutCode.matchAll(/<picture>([\s\S]*?)<\/picture>/gu),
  ];
  if (pictureBlocks.length !== 1) {
    findings.push(
      `README must contain exactly one centered logo picture block, found ${pictureBlocks.length}.`,
    );
    return;
  }
  const picture = pictureBlocks[0]?.[1] ?? "";
  const sources = [...picture.matchAll(/<source\s+([^>]*)>/gu)];
  const images = [...picture.matchAll(/<img\s+([^>]*)>/gu)];
  if (sources.length !== 1 || images.length !== 1) {
    findings.push(
      "README logo picture must contain one light/dark source and one fallback image.",
    );
    return;
  }
  inspectLogoAttributes(
    sources[0]?.[1] ?? "",
    images[0]?.[1] ?? "",
    context,
    findings,
  );
}

/**
 * Validates that the README declares the logo alt text exactly once.
 *
 * @remarks
 * Duplicate or missing logo alt attributes are reported with the count.
 *
 * @param content - Root README Markdown source.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectLogoAltCount(content, findings) {
  const logoAltCount = (content.match(/alt="NexSignVault"/gu) ?? []).length;
  if (logoAltCount !== 1) {
    findings.push(
      `README must contain exactly one NexSignVault logo alt attribute, found ${logoAltCount}.`,
    );
  }
}

/**
 * Validates allowed HTML tags and prohibited attributes in the README.
 *
 * @remarks
 * Code examples are excluded and only allowlisted GitHub HTML tags pass.
 *
 * @param withoutCode - README content with code examples removed.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeHtml(withoutCode, findings) {
  for (const match of withoutCode.matchAll(
    /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/gu,
  )) {
    const tagName = (match[2] ?? "").toLowerCase();
    if (!allowedReadmeTags.has(tagName)) {
      findings.push(`README uses unsupported HTML tag <${tagName}>.`);
      continue;
    }
    const attributes = match[3] ?? "";
    if (/(?:^|\s)(?:on\w+|style)\s*=/iu.test(attributes)) {
      findings.push(
        `README HTML tag <${tagName}> uses a prohibited attribute.`,
      );
    }
  }
}

/**
 * Validates alt text and link text in Markdown images and links.
 *
 * @remarks
 * Missing link or image descriptions are reported with the target.
 *
 * @param content - Root README Markdown source.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeMarkdownMedia(content, findings) {
  for (const match of content.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/gu)) {
    if ((match[1] ?? "").trim().length === 0) {
      findings.push(`README image is missing alt text: ${match[2] ?? ""}.`);
    }
  }
  for (const match of content.matchAll(/(?<!!)\[([^\]]*)\]\(([^)]+)\)/gu)) {
    if ((match[1] ?? "").trim().length === 0) {
      findings.push(`README link is missing link text: ${match[2] ?? ""}.`);
    }
  }
}

/**
 * Collects README screenshot references with their alt text.
 *
 * @remarks
 * Only references under the canonical screenshot readme folder are returned.
 *
 * @param content - Root README Markdown source.
 *
 * @returns Screenshot references with alt text and target.
 *
 */
function collectScreenshotReferences(content) {
  return [
    ...content.matchAll(
      /!\[([^\]]*)\]\((\.\/frontend\/docs\/screenshots\/readme\/[^)]+)\)/gu,
    ),
  ].map((match) => ({ alt: match[1] ?? "", target: match[2] ?? "" }));
}

/**
 * Reports README screenshot references outside the canonical readme folder.
 *
 * @remarks
 * Screenshots under the screenshots root must live in the readme subfolder.
 *
 * @param content - Root README Markdown source.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectScreenshotLocations(content, findings) {
  for (const match of content.matchAll(/!\[[^\]]*\]\(([^)]+)\)/gu)) {
    const target = match[1] ?? "";
    const isInScreenshots = target.startsWith("./frontend/docs/screenshots/");
    const isInReadmeFolder = target.startsWith(screenshotTargetPrefix);
    if (isInScreenshots && !isInReadmeFolder) {
      findings.push(
        `README screenshots must live under frontend/docs/screenshots/readme/: ${target}.`,
      );
    }
  }
}

/**
 * Builds a dimension reader for README screenshot targets.
 *
 * @remarks
 * Missing paths and directories yield null so manifest validation reports an
 * invalid image instead of failing.
 *
 * @param context - Repository validation context.
 *
 * @returns Dimension reader for one screenshot target.
 *
 */
function createScreenshotDimensionReader(context) {
  return (target) => {
    const targetRelative = target.replace(/^\.\//u, "");
    const filePath = join(context.rootDirectory, targetRelative);
    if (!context.fileExists(filePath) || ts.sys.directoryExists(filePath)) {
      return null;
    }
    return readWebpDimensions(readBinaryFile(filePath));
  };
}

/**
 * Validates README screenshot references and screenshot directory inventory.
 *
 * @remarks
 * Location diagnostics, guide presence, loose files, and manifest validation
 * run in the same order as the original README validator.
 *
 * @param content - Root README Markdown source.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeScreenshots(content, context, findings) {
  const screenshotReferences = collectScreenshotReferences(content);
  inspectScreenshotLocations(content, findings);
  if (!context.fileExists(join(context.rootDirectory, screenshotGuidePath))) {
    findings.push(`README screenshot guide ${screenshotGuidePath} is missing.`);
  }
  if (context.screenshotRootFiles.length > 0) {
    findings.push(
      `frontend/docs/screenshots must not contain loose screenshot files: ${context.screenshotRootFiles.join(", ")}.`,
    );
  }
  findings.push(
    ...validateScreenshotManifest({
      references: screenshotReferences,
      directoryFiles: context.screenshotDirectoryFiles,
      guideContent: context.guideContent,
      readDimensions: createScreenshotDimensionReader(context),
    }),
  );
}

/**
 * Validates that the README keeps every required content marker.
 *
 * @remarks
 * Missing markers are reported verbatim for actionable remediation.
 *
 * @param content - Root README Markdown source.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeRequiredContent(content, findings) {
  for (const marker of requiredReadmeContent) {
    if (!content.includes(marker)) {
      findings.push(`README is missing required reference/content: ${marker}.`);
    }
  }
}

/**
 * Checks whether content contains decorative emoji code points.
 *
 * @remarks
 * Emoji ranges are checked by code point so no complex regex is required.
 *
 * @param content - Root README Markdown source.
 *
 * @returns Whether any decorative emoji code point is present.
 *
 */
function containsEmoji(content) {
  for (const character of content) {
    const codePoint = character.codePointAt(0) ?? 0;
    const isPictograph = codePoint >= 0x1f300 && codePoint <= 0x1faff;
    const isSymbol = codePoint >= 0x2600 && codePoint <= 0x27bf;
    if (isPictograph || isSymbol) return true;
  }
  return false;
}

/**
 * Validates README writing constraints for emoji and generic phrasing.
 *
 * @remarks
 * Decorative emoji, marketing language, and placeholders are rejected.
 *
 * @param content - Root README Markdown source.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeWriting(content, findings) {
  if (containsEmoji(content)) {
    findings.push("README must not contain decorative emoji.");
  }
  if (
    /\b(?:robust|seamless|cutting-edge|revolutionary|game-changing|powerful|world-class|best-in-class|state-of-the-art|unparalleled|transformative)\b/iu.test(
      content,
    )
  ) {
    findings.push("README contains generic marketing language.");
  }
  if (/\b(?:TODO|TBD)\b|lorem ipsum/iu.test(content)) {
    findings.push("README contains placeholder text.");
  }
}

/**
 * Validates README Make and pnpm command examples against repository scripts.
 *
 * @remarks
 * Make targets and package scripts referenced by the README must exist.
 *
 * @param content - Root README Markdown source.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeCommands(content, context, findings) {
  const makeTargets = readMakeTargets(context.makefile);
  for (const match of content.matchAll(/\bmake\s+([a-zA-Z][\w-]*)/gu)) {
    const target = match[1] ?? "";
    if (!makeTargets.has(target)) {
      findings.push(`README references unknown Make target: ${target}.`);
    }
  }
  for (const match of content.matchAll(/\bpnpm\s+([a-zA-Z][\w:.-]*)/gu)) {
    const command = match[1] ?? "";
    if (
      !pnpmBuiltInCommands.has(command) &&
      context.packageJson.scripts?.[command] === undefined
    ) {
      findings.push(`README references unknown pnpm script: ${command}.`);
    }
  }
}

/**
 * Validates VITE environment variables referenced by the README.
 *
 * @remarks
 * Each referenced variable must be declared in the frontend env example.
 *
 * @param content - Root README Markdown source.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeEnvironment(content, context, findings) {
  for (const match of content.matchAll(/\b(VITE_[A-Z0-9_]+)\b/gu)) {
    const variable = match[1] ?? "";
    if (!context.envExample.includes(`${variable}=`)) {
      findings.push(
        `README references VITE variable missing from frontend/.env.example: ${variable}.`,
      );
    }
  }
}

/**
 * Validates vendor tarball references in both README files.
 *
 * @remarks
 * Referenced vendored tarballs must exist at the expected repository path.
 *
 * @param content - Root README Markdown source.
 *
 * @param context - Repository validation context.
 *
 * @param findings - Finding list receiving diagnostics.
 *
 *
 *
 * @returns No return value; diagnostics are appended to the provided findings list.
 *
 */
function inspectReadmeVendors(content, context, findings) {
  for (const match of content.matchAll(
    /(?:frontend\/)?vendor\/[A-Za-z0-9._/-]+\.tgz/gu,
  )) {
    const target = match[0] ?? "";
    const filePath = target.startsWith("frontend/")
      ? join(context.rootDirectory, target)
      : join(context.rootDirectory, "frontend", target);
    if (!context.fileExists(filePath)) {
      findings.push(`README references missing vendor artifact: ${target}.`);
    }
  }
  for (const match of context.frontendReadme.matchAll(
    /vendor\/[A-Za-z0-9._/-]+\.tgz/gu,
  )) {
    const target = match[0] ?? "";
    const filePath = join(context.rootDirectory, "frontend", target);
    if (!context.fileExists(filePath)) {
      findings.push(
        `frontend/README.md references missing vendor artifact: ${target}.`,
      );
    }
  }
}

/**
 * Validates root README identity, navigation, badges, screenshots, writing,
 * commands, environment variables, and local assets.
 *
 * @remarks
 * README identity, navigation, badges, screenshots, writing, commands, and
 * local references are checked together.
 *
 * @param content - Root README Markdown source.
 *
 * @param context - Repository validation context.
 *
 * @returns Actionable README findings.
 *
 */
export function validateReadmeContent(content, context) {
  const findings = [];
  const withoutCode = stripCode(content);
  const headings = extractHeadings(content);
  const headingSlugOrder = inspectReadmeHeadings(headings, findings);
  inspectReadmeHero(content, headingSlugOrder, findings);
  inspectReadmePicture(withoutCode, context, findings);
  inspectLogoAltCount(content, findings);
  inspectReadmeHtml(withoutCode, findings);
  inspectReadmeMarkdownMedia(content, findings);
  inspectReadmeScreenshots(content, context, findings);
  inspectReadmeRequiredContent(content, findings);
  inspectReadmeWriting(content, findings);
  inspectReadmeCommands(content, context, findings);
  inspectReadmeEnvironment(content, context, findings);
  inspectReadmeVendors(content, context, findings);
  return findings;
}

/**
 * Validates the canonical documentation standard headings.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @param fileExists - File existence checker.
 *
 * @param readText - File content reader.
 *
 * @returns Actionable standard findings.
 *
 * @remarks
 * The canonical documentation standard must retain every required section heading.
 *
 */
function validateStandardDocument(rootDirectory, fileExists, readText) {
  const standardPath = join(rootDirectory, documentationStandardPath);
  if (!fileExists(standardPath)) {
    return [`Missing documentation standard: ${documentationStandardPath}.`];
  }
  const content = readText(standardPath);
  return requiredStandardHeadings
    .filter((heading) => !content.split(/\r?\n/u).includes(heading))
    .map(
      (heading) =>
        `${documentationStandardPath} is missing the required section "${heading}".`,
    );
}

/**
 * Category used by numbered implementation records.
 *
 * @remarks
 * Implementation records preserve evidence and remain located in this category.
 *
 */
const implementationPlanCategory = "implementation-plan";
/**
 * Allowed top-level documentation responsibility categories.
 *
 * @remarks
 * Frontend documentation is grouped by enduring subject rather than dated snapshots.
 *
 */
const allowedDocumentationCategories = new Set([
  "architecture",
  "branding",
  "engineering",
  implementationPlanCategory,
  "screenshots",
  "ux",
]);
/**
 * Conventional uppercase documentation filenames preserved by policy.
 *
 * @remarks
 * These files anchor repository navigation and workflow templates.
 *
 */
const conventionalDocumentationNames = new Set([
  "AGENTS.md",
  "README.md",
  "TEMPLATE.md",
]);
/**
 * Repository-relative documentation directory.
 *
 * @remarks
 * Findings and traversal use this directory as their documentation root.
 *
 */
const documentationDirectory = "frontend/docs";
/**
 * Prefix used in documentation structure findings.
 *
 * @remarks
 * Findings report repository-root relative paths.
 *
 */
const documentationRootPrefix = `${documentationDirectory}/`;
/**
 * Patterns that identify prohibited dated or temporary path names.
 *
 * @remarks
 * Audit findings belong in implementation records, CHANGELOG entries, and Git history.
 *
 */
const prohibitedDocumentationNamePatterns = [
  /^(?:19|20)\d{2}-\d{2}-\d{2}/u,
  /^\d{8}(?:[T_-]|$)/u,
  /^(?:audits?|snapshots?|temp|tmp|draft|wip|consolidation|readiness|milestone|phase-\d+)$/iu,
];
/**
 * Reports whether a path segment is a prohibited dated or temporary name.
 *
 * @remarks
 * Both directories and filename stems are checked against the same policy.
 *
 * @param name - Directory or file segment without an extension.
 *
 * @returns True when the segment matches a prohibited pattern.
 *
 */
function isProhibitedDocumentationName(name) {
  return prohibitedDocumentationNamePatterns.some((pattern) =>
    pattern.test(name),
  );
}
/**
 * Reports whether a documentation segment uses lowercase kebab-case.
 *
 * @remarks
 * Hyphen-separated lowercase alphanumeric words are accepted.
 *
 * @param name - Directory or file segment to check.
 *
 * @returns True when the segment contains only lowercase kebab-case words.
 *
 */
function isLowercaseKebabCase(name) {
  if (name.length === 0) return false;
  return name
    .split("-")
    .every((part) => part.length > 0 && /^[a-z0-9]+$/u.test(part));
}
/**
 * Reports whether a filename is a numbered implementation record.
 *
 * @remarks
 * Numbered records use a three-digit prefix and lowercase kebab-case title.
 *
 * @param category - Top-level documentation category.
 *
 * @param name - Documentation filename.
 *
 * @returns True when the filename matches the numbered plan format.
 *
 */
function isNumberedImplementationPlan(category, name) {
  return (
    category === implementationPlanCategory &&
    /^\d{3}-[a-z0-9-]+\.md$/u.test(name)
  );
}
/**
 * Validates one documentation file entry.
 *
 * @remarks
 * Filename validation covers naming conventions and implementation record headings.
 *
 * @param directoryPath - Absolute directory containing the file.
 *
 * @param entryName - File name to validate.
 *
 * @param relativePath - Path relative to `frontend/docs`.
 *
 * @param findings - Finding collection that receives violations.
 *
 * @returns Nothing.
 *
 */
function inspectDocumentationFile(
  directoryPath,
  entryName,
  relativePath,
  findings,
) {
  const baseName = entryName.replace(/\.[a-z0-9]+$/iu, "");
  if (isProhibitedDocumentationName(baseName)) {
    findings.push(
      `${documentationRootPrefix}${relativePath}: dated, temporary, audit-snapshot, or milestone documentation files are prohibited.`,
    );
  }
  const category = relativePath.split("/")[0] ?? "";
  const isImplementationPlan = isNumberedImplementationPlan(
    category,
    entryName,
  );
  const isPreserved = conventionalDocumentationNames.has(entryName);
  const extension = entryName.slice(baseName.length);
  const isKebab =
    (extension === ".md" || extension === ".webp") &&
    isLowercaseKebabCase(baseName);
  if (!isPreserved && !isImplementationPlan && !isKebab) {
    findings.push(
      `${documentationRootPrefix}${relativePath}: documentation filenames must use lowercase kebab-case (conventional names, numbered plans, and assets are preserved).`,
    );
  }
  if (isImplementationPlan) {
    const content = readTextFile(join(directoryPath, entryName));
    const prefix = entryName.slice(0, 3);
    const hasMatchingHeading = content
      .split(/\r?\n/u)
      .some((line) => line.startsWith(`# IMP-${prefix} — `));
    if (!hasMatchingHeading) {
      findings.push(
        `${documentationRootPrefix}${relativePath}: implementation record heading must match its numbered filename prefix.`,
      );
    }
  }
}
/**
 * Validates one documentation directory entry.
 *
 * @remarks
 * Validation covers prohibited names, top-level categories, and kebab-case naming.
 *
 * @param entryName - Directory name to validate.
 *
 * @param relativeDirectory - Parent path relative to `frontend/docs`.
 *
 * @param relativePath - Path relative to `frontend/docs`.
 *
 * @param findings - Finding collection that receives violations.
 *
 * @returns Nothing.
 *
 */
function inspectDocumentationDirectory(
  entryName,
  relativeDirectory,
  relativePath,
  findings,
) {
  if (isProhibitedDocumentationName(entryName)) {
    findings.push(
      `${documentationRootPrefix}${relativePath}: dated, temporary, audit-snapshot, or milestone documentation directories are prohibited.`,
    );
  }
  if (
    relativeDirectory === "" &&
    !allowedDocumentationCategories.has(entryName)
  ) {
    findings.push(
      `${documentationRootPrefix}${entryName}: documentation must use an enduring responsibility category.`,
    );
  }
  if (!isLowercaseKebabCase(entryName)) {
    findings.push(
      `${documentationRootPrefix}${relativePath}: documentation directories must use lowercase kebab-case names.`,
    );
  }
}
/**
 * Validates documentation directory ownership, naming, empty directories, and implementation record naming.
 *
 * @remarks
 * Enforces the enduring-subject documentation layout under `frontend/docs/`,
 * rejects dated/temporary snapshot paths, preserves conventional and numbered
 * record names, and keeps deterministic structural issues in the existing
 * documentation validator.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @returns Actionable documentation-structure findings.
 *
 */
export function validateDocumentationStructure(
  rootDirectory = defaultRootDirectory,
) {
  const findings = [];
  const docsRoot = join(rootDirectory, documentationDirectory);
  if (!pathExists(docsRoot)) return findings;
  /**
   * Walks one documentation directory recursively.
   *
   * @remarks
   * Each visited entry is validated before traversal continues.
   *
   * @param directoryPath - Absolute directory being inspected.
   *
   * @param relativeDirectory - Relative path from the documentation root.
   *
   * @returns Nothing.
   *
   */
  const walk = (directoryPath, relativeDirectory = "") => {
    const entries = readDirectoryEntries(directoryPath);
    if (entries.length === 0) {
      findings.push(
        `${relativeDirectory || documentationDirectory}: empty documentation directory is prohibited.`,
      );
    }
    for (const entry of entries) {
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${entry.name}`
        : entry.name;
      if (entry.isDirectory()) {
        inspectDocumentationDirectory(
          entry.name,
          relativeDirectory,
          relativePath,
          findings,
        );
        walk(join(directoryPath, entry.name), relativePath);
        continue;
      }
      if (!entry.name.endsWith(".md") && !entry.name.endsWith(".webp")) {
        continue;
      }
      inspectDocumentationFile(
        directoryPath,
        entry.name,
        relativePath,
        findings,
      );
    }
  };
  walk(docsRoot);
  return findings;
}

/**
 * Validates that the implementation template exposes every required workflow marker.
 *
 * @param implementationTemplate - Complete implementation template Markdown.
 *
 * @returns Actionable findings for every missing required marker.
 *
 * @remarks
 * Marker failures are deterministic so unit tests can exercise the contract
 * without touching the real repository template.
 *
 */
export function validateWorkflowTemplateMarkers(implementationTemplate) {
  const findings = [];
  for (const marker of requiredWorkflowTemplateMarkers) {
    if (!implementationTemplate.includes(marker)) {
      findings.push(
        `${implementationTemplatePath} is missing required workflow marker: ${marker}`,
      );
    }
  }
  return findings;
}

/**
 * Validates all repository documentation contracts.
 *
 * @param rootDirectory - Absolute repository root.
 *
 * @returns Actionable documentation findings.
 *
 * @remarks
 * The documentation validator combines required-file presence, README checks, standard checks, and Markdown reference checks.
 *
 */
export function validateDocumentation(rootDirectory = defaultRootDirectory) {
  const findings = [];
  for (const requiredFile of requiredDocumentationFiles) {
    if (!pathExists(join(rootDirectory, requiredFile))) {
      findings.push(`Missing required documentation file: ${requiredFile}.`);
    }
  }
  if (findings.length > 0) return findings;
  findings.push(...validateDocumentationStructure(rootDirectory));
  findings.push(
    ...validateStandardDocument(rootDirectory, pathExists, readTextFile),
  );
  const implementationTemplate = readTextFile(
    join(rootDirectory, implementationTemplatePath),
  );
  findings.push(...validateWorkflowTemplateMarkers(implementationTemplate));
  const context = createReadmeContext(rootDirectory);
  const readme = readTextFile(join(rootDirectory, "README.md"));
  findings.push(...validateReadmeContent(readme, context));
  const markdownFiles = collectMarkdownFiles(rootDirectory);
  findings.push(...validateMarkdownReferences(markdownFiles, rootDirectory));
  return findings;
}

/**
 * Runs the documentation validator CLI and reports actionable findings.
 *
 * @remarks
 * The CLI prints actionable findings and sets a failing exit code when
 * documentation contracts are violated.
 *
 * @returns Nothing; completion is communicated through the process exit code.
 *
 */
function runCli() {
  const findings = validateDocumentation(defaultRootDirectory);
  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(finding);
    }
    process.exitCode = 1;
    return;
  }
  console.log("Documentation validation passed.");
}

if (
  process.argv[1] !== undefined &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  runCli();
}
