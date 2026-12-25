/**
 * Common placeholder summaries that do not explain declaration behavior.
 *
 * @remarks
 * Exact phrases are rejected without relying on arbitrary length thresholds.
 *
 */
const placeholderDescriptions = new Set([
  "constructor",
  "description pending",
  "get the value",
  "gets the value",
  "handle error",
  "handle the error",
  "initialize the variables",
  "initialize variables",
  "placeholder",
  "returns result",
  "returns the result",
  "the result",
  "tbd",
  "validate input",
  "validate the input",
]);

/**
 * Removes the decorative asterisks from one JSDoc content line.
 *
 * @remarks
 * Normalization occurs after ESLint has associated a JSDoc comment with its
 * declaration, so the resulting text can be checked consistently.
 *
 * @param line - Raw content line returned from the ESLint comment token.
 *
 * @returns The trimmed line without its JSDoc prefix.
 *
 */
function normalizeCommentLine(line: string): string {
  return line.replace(/^\s*\*?\s*/, "").trim();
}

/**
 * Determines whether a JSDoc comment contains a required block tag.
 *
 * @remarks
 * Block tags are recognized only at the beginning of a normalized comment
 * line, so prose mentioning a tag does not satisfy the requirement.
 *
 * @param commentText - Text content of a JSDoc comment.
 *
 * @param tagName - Tag name without the leading at sign.
 *
 * @returns Whether the comment declares the requested block tag.
 *
 */
export function hasBlockTag(commentText: string, tagName: string): boolean {
  const expectedTag = `@${tagName}`;
  const lines = commentText.split(/\r?\n/).map(normalizeCommentLine);

  return lines.some(
    (line) => line === expectedTag || line.startsWith(`${expectedTag} `),
  );
}

/**
 * Collects the prose that appears before the first JSDoc tag.
 *
 * @remarks
 * A tag-only block does not describe the declaration, even when its tags are
 * syntactically valid.
 *
 * @param commentText - Text content of a JSDoc comment.
 *
 * @returns Summary lines written before the first block tag.
 *
 */
function getSummaryLines(commentText: string): string[] {
  const summaryLines: string[] = [];

  for (const rawLine of commentText.split(/\r?\n/)) {
    const line = normalizeCommentLine(rawLine);
    const isEmptyLine = line === "";

    if (isEmptyLine) {
      continue;
    }

    const isTagLine = line.startsWith("@");

    if (isTagLine) {
      break;
    }

    summaryLines.push(line);
  }

  return summaryLines;
}

/**
 * Detects a documentation line that is still marked as unfinished.
 *
 * @remarks
 * A finite phrase list catches common placeholders without relying on comment
 * length or broad matches that could reject useful prose.
 *
 * @param line - Normalized documentation line to inspect.
 *
 * @returns Whether the line exactly matches a prohibited placeholder phrase.
 *
 */
function isPlaceholderDescription(line: string): boolean {
  const normalizedLine = line
    .trim()
    .toLocaleLowerCase()
    .replace(/[.!?]+$/u, "")
    .trimEnd();
  const hasWorkMarker =
    normalizedLine === "todo" ||
    normalizedLine.startsWith("todo:") ||
    normalizedLine === "fixme" ||
    normalizedLine.startsWith("fixme:");

  return hasWorkMarker || placeholderDescriptions.has(normalizedLine);
}

/**
 * Determines whether one JSDoc block has a useful declaration summary.
 *
 * @remarks
 * Metadata-only labels are excluded; the summary must explain behavior or
 * meaning in prose rather than repeat a format or tag name.
 *
 * @param commentText - Text content of a JSDoc comment.
 *
 * @returns Whether at least one summary line conveys descriptive information.
 *
 */
export function hasMeaningfulSummary(commentText: string): boolean {
  const summaryLines = getSummaryLines(commentText);

  return summaryLines.some((line) => {
    const isFormatMetadata = line.startsWith("Format: ");
    const isPlaceholder = isPlaceholderDescription(line);

    return !isFormatMetadata && !isPlaceholder;
  });
}

/**
 * Detects whether a documentation block contains only generator metadata.
 *
 * @remarks
 * OpenAPI formats and tags describe schema constraints but do not explain the
 * business meaning of a declaration.
 *
 * @param commentText - Text content of a JSDoc comment.
 *
 * @returns Whether the block has metadata but no meaningful summary.
 *
 */
export function isMetadataOnlyDocumentation(commentText: string): boolean {
  const lines = commentText.split(/\r?\n/).map(normalizeCommentLine);
  const hasMetadataLabel = lines.some((line) => {
    const isFormatMetadata = line.startsWith("Format: ");
    const isEnumMetadata = line.startsWith("@enum");
    const isConstantMetadata = line.startsWith("@constant");
    const isDescriptionMetadata = line.startsWith("@description ");

    return (
      isFormatMetadata ||
      isEnumMetadata ||
      isConstantMetadata ||
      isDescriptionMetadata
    );
  });
  const hasNoMeaningfulSummary = !hasMeaningfulSummary(commentText);
  const isMetadataOnly = hasMetadataLabel && hasNoMeaningfulSummary;

  return isMetadataOnly;
}

/**
 * Checks that a required block tag has explanatory content.
 *
 * @remarks
 * Text on the tag line and subsequent lines count until the next block tag.
 *
 * @param commentText - Text content of a JSDoc comment.
 *
 * @param tagName - Tag name without the leading at sign.
 *
 * @returns Whether the tag contains at least one non-empty description line.
 *
 */
export function hasTagDescription(
  commentText: string,
  tagName: string,
): boolean {
  const expectedTag = `@${tagName}`;
  const commentLines = commentText.split(/\r?\n/).map(normalizeCommentLine);
  const tagLine = commentLines.find(
    (line) => line === expectedTag || line.startsWith(`${expectedTag} `),
  );
  const hasTagLine = tagLine !== undefined;

  if (!hasTagLine) {
    return false;
  }

  const tagIndex = commentLines.indexOf(tagLine);
  const followingLines = commentLines.slice(tagIndex + 1);
  const nextTagIndex = followingLines.findIndex((line) => line.startsWith("@"));
  const hasFollowingTag = nextTagIndex !== -1;
  const descriptionLines = hasFollowingTag
    ? followingLines.slice(0, nextTagIndex)
    : followingLines;
  const hasInlineDescription = tagLine.slice(expectedTag.length).trim() !== "";
  const hasContinuationDescription = descriptionLines.some(
    (line) => line !== "",
  );

  return hasInlineDescription || hasContinuationDescription;
}

/**
 * Checks whether any documentation line contains placeholder wording.
 *
 * @remarks
 * Each line is normalized before checking the finite placeholder vocabulary.
 *
 * @param commentText - Documentation comment text to inspect.
 *
 * @returns Whether the comment contains an unfinished description marker.
 *
 */
export function hasPlaceholderDocumentation(commentText: string): boolean {
  const commentLines = commentText.split(/\r?\n/).map(normalizeCommentLine);

  return commentLines.some(isPlaceholderDescription);
}
