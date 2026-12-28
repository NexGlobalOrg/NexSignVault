import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";

/**
 * Absolute path to the repository root, independent of the caller's directory.
 *
 * @remarks
 * Design governance documents live inside the frontend workspace while this
 * script runs from the repository root during hooks and quality commands.
 *
 */
const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

/**
 * Repository-relative paths of the canonical design governance documents.
 *
 * @remarks
 * The validator treats these documents as one authority hierarchy so a check
 * cannot silently pass after a requirement is deleted or renamed.
 *
 */
export const designGovernancePaths = {
  uxIndex: "frontend/docs/ux/README.md",
  guidelines: "frontend/docs/ux/GUIDELINES.md",
  archetypes: "frontend/docs/ux/PAGE_ARCHETYPES.md",
  antiPatterns: "frontend/docs/ux/ANTI_PATTERNS.md",
  visualQualitySkill: ".github/skills/frontend-accessibility/SKILL.md",
  frontendAgents: "frontend/AGENTS.md",
};

/**
 * Required phrase naming the settings page composition standard.
 *
 * @remarks
 * Shared between the UX guidelines and visual quality skill.
 *
 */
const settingsCompositionPhrase = "Settings page composition";

/**
 * Requirement headings that must remain in the canonical UX guidelines.
 *
 * @remarks
 * Each heading maps to one requested design quality requirement; stable
 * headings let the check report a missing or duplicated requirement precisely.
 *
 */
export const requiredDesignQualitySections = [
  "## Design quality requirements",
  "### Dense task-first SaaS composition",
  "### Information density",
  "### Visual hierarchy",
  "### Cards, tables, lists and containers",
  "### Spacing, alignment and typography",
  "### Measurable visual standards",
  "### AI-generated UI anti-patterns",
  "### Measurable acceptance criteria",
  "### Button variants and action hierarchy",
  "### Accent color restraint",
  "### Responsive composition",
  "### Skeleton-to-content structural parity",
  "### Component dimensions",
  "### Theme compatibility",
  "### Nex UI component reuse",
  `### ${settingsCompositionPhrase}`,
  "## Visual self-review",
];

/**
 * Headings that must remain in the concrete composition examples document.
 *
 * @remarks
 * The examples pair unacceptable and acceptable compositions so reviewers can
 * recognize the qualitative requirements in practice.
 *
 */
export const requiredExampleSections = [
  "## Concrete composition examples",
  "### Unacceptable composition",
  "### Acceptable composition",
];

/**
 * Canonical phrase that must remain visible in the design self-review guidance.
 *
 * @remarks
 * The phrase is shared across the index, skill, and agent references.
 *
 */
const visualSelfReviewPhrase = "visual self-review";
/**
 * Canonical UX index path referenced by the skill and frontend instructions.
 *
 * @remarks
 * It is reused across required reference phrase sets.
 *
 */
const uxReadmeReference = "docs/ux/README.md";
/**
 * Required phrase commanding before-and-after screenshot evidence.
 *
 * @remarks
 * Shared across the index, skill, and agent references.
 *
 */
const beforeAfterScreenshotsPhrase = "before-and-after screenshots";
/**
 * Required phrase commanding comparison against approved Storybook examples.
 *
 * @remarks
 * Shared across the index, skill, and agent references.
 *
 */
const storybookExamplesPhrase = "Storybook examples";
/**
 * Required phrase for honestly reporting uninspected visual states.
 *
 * @remarks
 * Shared across the index, skill, and agent references.
 *
 */
const visuallyUnverifiedPhrase = "visually unverified";
/**
 * Required phrase naming the measurable visual standards section.
 *
 * @remarks
 * Shared between the visual quality skill and frontend instructions.
 *
 */
const measurableVisualStandardsPhrase = "measurable visual standards";
/**
 * Required phrase naming the AI-generated UI anti-patterns section.
 *
 * @remarks
 * Shared between the visual quality skill and frontend instructions.
 *
 */
const aiGeneratedAntiPatternsPhrase = "AI-generated UI anti-patterns";
/**
 * Required phrase naming the mandatory visual quality gate.
 *
 * @remarks
 * Shared between the visual quality skill and frontend instructions.
 *
 */
const visualQualityGatePhrase = "visual quality gate";
/**
 * Required phrase naming browser inspection evidence.
 *
 * @remarks
 * Shared between the visual quality skill and frontend instructions.
 *
 */
const browserInspectionPhrase = "browser inspection";

/**
 * Required references linking each design authority to the canonical source.
 *
 * @remarks
 * Phrases are matched against the document content so discoverability and the
 * self-review boundary cannot disappear without an actionable failure.
 *
 */
const requiredReferencePhrases = [
  {
    path: designGovernancePaths.uxIndex,
    phrases: [
      "GUIDELINES.md",
      "PAGE_ARCHETYPES.md",
      "ANTI_PATTERNS.md",
      visualSelfReviewPhrase,
      beforeAfterScreenshotsPhrase,
      storybookExamplesPhrase,
      visuallyUnverifiedPhrase,
    ],
  },
  {
    path: designGovernancePaths.guidelines,
    phrases: [
      "Resend",
      "AI-generated",
      "Measurable acceptance criteria",
      settingsCompositionPhrase,
      beforeAfterScreenshotsPhrase,
      storybookExamplesPhrase,
      visuallyUnverifiedPhrase,
    ],
  },
  {
    path: designGovernancePaths.visualQualitySkill,
    phrases: [
      uxReadmeReference,
      "docs/ux/GUIDELINES.md",
      "docs/ux/PAGE_ARCHETYPES.md",
      "docs/ux/ANTI_PATTERNS.md",
      "existing design patterns",
      settingsCompositionPhrase,
      visualSelfReviewPhrase,
      measurableVisualStandardsPhrase,
      aiGeneratedAntiPatternsPhrase,
      visualQualityGatePhrase,
      browserInspectionPhrase,
      beforeAfterScreenshotsPhrase,
      storybookExamplesPhrase,
      visuallyUnverifiedPhrase,
    ],
  },
  {
    path: designGovernancePaths.frontendAgents,
    phrases: [
      uxReadmeReference,
      "frontend-accessibility/SKILL.md",
      visualSelfReviewPhrase,
      measurableVisualStandardsPhrase,
      aiGeneratedAntiPatternsPhrase,
      visualQualityGatePhrase,
      browserInspectionPhrase,
      beforeAfterScreenshotsPhrase,
      storybookExamplesPhrase,
      visuallyUnverifiedPhrase,
    ],
  },
];

/**
 * Normalizes supplied document contents into a path map.
 *
 * @remarks
 * Tests pass a plain object or a Map; both shapes describe one snapshot.
 *
 * @param inputFiles - Repository-relative paths mapped to document contents.
 *
 * @returns A Map with the same repository-relative keys and contents.
 *
 */
function toFileMap(inputFiles) {
  return inputFiles instanceof Map
    ? inputFiles
    : new Map(Object.entries(inputFiles));
}

/**
 * Counts exact heading lines in a Markdown document.
 *
 * @remarks
 * Leading and trailing whitespace is ignored so indented headings still count,
 * while partial text matches do not.
 *
 * @param content - Complete Markdown document.
 *
 * @param heading - Exact heading line to count.
 *
 * @returns Number of lines equal to the heading after trimming.
 *
 */
function countHeading(content, heading) {
  return content.split(/\r?\n/).filter((line) => line.trim() === heading)
    .length;
}

/**
 * Reports missing or duplicated required headings in one document.
 *
 * @remarks
 * Missing documents are reported separately; an absent content string skips
 * heading checks to avoid duplicate findings for the same root cause.
 *
 * @param files - Document contents keyed by repository-relative path.
 *
 * @param filePath - Document whose required headings are validated.
 *
 * @param requiredSections - Exact headings that must appear once.
 *
 * @returns Actionable findings for missing or duplicated headings.
 *
 */
function inspectRequiredSections(files, filePath, requiredSections) {
  const content = files.get(filePath);

  if (typeof content !== "string") {
    return [];
  }

  const findings = [];

  for (const heading of requiredSections) {
    const occurrences = countHeading(content, heading);

    if (occurrences === 0) {
      findings.push(
        `${filePath} is missing the required design governance section "${heading}".`,
      );
    } else if (occurrences > 1) {
      findings.push(
        `${filePath} duplicates the design governance section "${heading}".`,
      );
    }
  }

  return findings;
}

/**
 * Reports required reference phrases absent from one document.
 *
 * @remarks
 * Matching is case-sensitive so canonical file names and the self-review
 * contract remain exact rather than loosely approximated.
 *
 * @param files - Document contents keyed by repository-relative path.
 *
 * @param referenceRequirement - Path and phrases that must appear in it.
 *
 * @returns Actionable findings for each missing phrase.
 *
 */
function inspectReferencePhrases(files, referenceRequirement) {
  const { path: filePath, phrases } = referenceRequirement;
  const content = files.get(filePath);

  if (typeof content !== "string") {
    return [];
  }

  const normalizedContent = content.replaceAll(/\s+/g, " ");

  return phrases
    .filter((phrase) => !normalizedContent.includes(phrase))
    .map(
      (phrase) =>
        `${filePath} is missing the required design governance reference "${phrase}".`,
    );
}

/**
 * Validates the canonical design governance documents and their requirements.
 *
 * @remarks
 * The check protects explicit, objective structure only. It cannot evaluate
 * whether a rendered screen is visually successful; that boundary remains the
 * recorded visual self-review.
 *
 * @param inputFiles - Repository-relative paths mapped to document contents.
 *
 * @returns Actionable findings; an empty array means the design governance is
 * complete.
 *
 */
export function inspectDesignGovernance(inputFiles) {
  const files = toFileMap(inputFiles);
  const findings = [];

  for (const filePath of Object.values(designGovernancePaths)) {
    const content = files.get(filePath);
    const hasContent = typeof content === "string" && content.trim().length > 0;

    if (!hasContent) {
      findings.push(
        `${filePath} is missing or empty; preserve the canonical design governance documents.`,
      );
    }
  }

  findings.push(
    ...inspectRequiredSections(
      files,
      designGovernancePaths.guidelines,
      requiredDesignQualitySections,
    ),
  );
  findings.push(
    ...inspectRequiredSections(
      files,
      designGovernancePaths.antiPatterns,
      requiredExampleSections,
    ),
  );

  for (const referenceRequirement of requiredReferencePhrases) {
    findings.push(...inspectReferencePhrases(files, referenceRequirement));
  }

  return findings;
}

/**
 * Reads the canonical design governance documents from the repository.
 *
 * @remarks
 * Unreadable paths are left out of the map so the inspector reports them as
 * missing rather than silently succeeding.
 *
 * @returns Repository-relative document contents that could be read.
 *
 */
function readDesignGovernanceFiles() {
  const files = new Map();

  for (const filePath of Object.values(designGovernancePaths)) {
    const content = ts.sys.readFile(resolve(repositoryRoot, filePath));

    if (content !== undefined) {
      files.set(filePath, content);
    }
  }

  return files;
}

/**
 * Runs design governance validation and prints its findings.
 *
 * @remarks
 * Missing documents, requirement sections, examples, and references return a
 * nonzero result to the calling quality pipeline.
 *
 * @param inputFiles - Optional repository-relative document snapshot; defaults
 * to the current repository documents.
 *
 * @returns Zero when the governance is complete, otherwise one.
 *
 * @sideEffects Writes the validation result to the console.
 *
 */
export function runCheck(inputFiles) {
  const files = inputFiles ?? readDesignGovernanceFiles();
  const findings = inspectDesignGovernance(files);

  if (findings.length > 0) {
    console.error("Design governance violations were found:");

    for (const finding of findings) {
      console.error(finding);
    }

    return 1;
  }

  console.log(
    `Validated ${Object.keys(designGovernancePaths).length} design governance documents and ${requiredDesignQualitySections.length} design quality requirements.`,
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
 * Imports expose inspection helpers without starting repository validation.
 *
 */
const isInvokedDirectly =
  invokedFile !== undefined &&
  import.meta.url === pathToFileURL(resolve(invokedFile)).href;

if (isInvokedDirectly) {
  process.exitCode = runCheck();
}
