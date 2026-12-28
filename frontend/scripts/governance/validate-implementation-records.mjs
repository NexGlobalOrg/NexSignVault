import { execFileSync, spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import ts from "typescript";
import { parse as parseYaml } from "yaml";

/**
 * Git command name used by merge-base resolution.
 *
 * @remarks
 * Shared with the resolution-source label so both stay synchronized.
 *
 */
const MERGE_BASE_COMMAND = "merge-base";

/**
 * Resolution-source labels shared by range helpers.
 *
 * @remarks
 * Keeping these values centralized prevents literal drift between resolution
 * branches and pull-request path collection.
 *
 */
const RESOLUTION_SOURCE = Object.freeze({
  fullHistory: "full-history",
  range: "range",
  mergeBase: MERGE_BASE_COMMAND,
  headCommit: "head-commit",
});

/**
 * Defines frontend ownership, record schema, lifecycle, and workspace paths.
 *
 * @remarks
 * Keeping repository-specific values together makes the validator's scope
 * explicit and prevents records from escaping the sole JavaScript workspace.
 *
 */
const policy = {
  workspaceRoot: process.cwd(),
  repositoryRoot: resolve(process.cwd(), ".."),
  workspacePrefix: "frontend/",
  recordDirectory: "docs/implementation-plan",
  repository: "nexsignvault/frontend",
  changelog: "CHANGELOG.md",
  statuses: new Set([
    "PLANNED",
    "IN_PROGRESS",
    "LOCALLY_VALIDATED",
    "AWAITING_DELIVERY",
    "BLOCKED",
    "COMPLETED",
    "CANCELLED",
    "SUPERSEDED",
  ]),
  templateFilename: "TEMPLATE.md",
  unreleasedHeading: "## [Unreleased]",
  changelogNameOnlyFlag: "--name-only",
  types: new Set([
    "feature",
    "fix",
    "refactor",
    "performance",
    "architecture",
    "dependency",
    "tooling",
    "documentation",
    "governance",
    "release",
  ]),
  categories: new Set([
    "Added",
    "Changed",
    "Deprecated",
    "Removed",
    "Fixed",
    "Security",
  ]),
  requiredSectionCount: 38,
  zeroSha: "0000000000000000000000000000000000000000",
  mergeBaseCommand: MERGE_BASE_COMMAND,
  generatedFooterToken: "Co-authored-by",
  markdownExtension: ".md",
};

/**
 * Validates records, metadata, lifecycle fields, and changelog links.
 *
 * @remarks
 * The supplied map is the complete snapshot under test. Staged hooks pass
 * index blobs rather than worktree files, so unstaged edits cannot satisfy
 * commit requirements.
 *
 * @param inputFiles - Frontend-relative paths mapped to exact file contents.
 *
 * @returns Actionable governance findings.
 *
 */
export function validateImplementationDocuments(inputFiles) {
  const files =
    inputFiles instanceof Map
      ? inputFiles
      : new Map(Object.entries(inputFiles));
  const findings = [];
  const records = readRecords(files, findings);
  validateRemediationMetadata(records, findings);
  validateActiveSequencing(records, findings);
  validateRelatedRecords(records, findings);
  const changelog = files.get(policy.changelog);
  if (typeof changelog !== "string") {
    findings.push(`${policy.changelog} is missing from the frontend snapshot.`);
    return findings;
  }
  validateChangelog(changelog, records, files, findings);
  return findings;
}

/**
 * Parses every record file and reports duplicate local identifiers.
 *
 * @remarks
 * README and template files are reference material, not implementation records.
 *
 * @param files - Selected documentation snapshot.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns Parsed records indexed by identifier.
 *
 */
function readRecords(files, findings) {
  const records = new Map();
  for (const [filePath, contents] of files) {
    if (!isImplementationRecordPath(filePath)) continue;
    const record = parseRecord(filePath, contents, findings);
    if (!record) continue;
    addRecord(records, record, filePath, findings);
  }
  return records;
}

/**
 * Determines whether a snapshot path is a numbered implementation record.
 *
 * @remarks
 * The index and template are guidance documents and are deliberately excluded.
 *
 * @param filePath - Frontend-relative path to inspect.
 *
 * @returns Whether the path should be parsed as a record.
 *
 */
function isImplementationRecordPath(filePath) {
  const filename = filePath.split("/").at(-1);
  return (
    filePath.startsWith(`${policy.recordDirectory}/`) &&
    filename !== "README.md" &&
    filename !== "AGENTS.md" &&
    filename !== policy.templateFilename &&
    filePath.endsWith(policy.markdownExtension)
  );
}

/**
 * Adds a parsed record unless its repository-local identifier is already used.
 *
 * @remarks
 * The first record remains the source used by later cross-document checks.
 *
 * @param records - Records indexed by identifier.
 *
 * @param record - Parsed record to include.
 *
 * @param filePath - Source path used in diagnostics.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends duplicate-identifier findings or records the entry.
 *
 */
function addRecord(records, record, filePath, findings) {
  if (records.has(record.metadata.id)) {
    findings.push(
      `${filePath}: duplicate implementation identifier ${record.metadata.id}.`,
    );
    return;
  }
  records.set(record.metadata.id, record);
}

/**
 * Parses frontmatter and delegates independent record checks.
 *
 * @remarks
 * YAML errors are returned as findings so the caller can report all other
 * files in the same validation run.
 *
 * @param filePath - Frontend-relative Markdown record path.
 *
 * @param contents - Complete record document.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns Parsed record or undefined when frontmatter is unusable.
 *
 */
function parseRecord(filePath, contents, findings) {
  const frontmatter = contents.match(
    /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
  );
  if (!frontmatter) {
    findings.push(`${filePath}: YAML frontmatter is required.`);
    return undefined;
  }
  let metadata;
  try {
    metadata = parseYaml(frontmatter[1]);
  } catch (error) {
    findings.push(`${filePath}: invalid YAML frontmatter: ${error.message}`);
    return undefined;
  }
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    findings.push(`${filePath}: frontmatter must be a mapping.`);
    return undefined;
  }
  validateRecordFilename(filePath, metadata, findings);
  validateRecordMetadata(filePath, metadata, findings);
  validateRecordSections(filePath, metadata, frontmatter[2], findings);
  validateLifecycleEvidence(filePath, metadata, frontmatter[2], findings);
  return { path: filePath, metadata, body: frontmatter[2] };
}

/**
 * Verifies the identifier prefix and descriptive kebab-case filename.
 *
 * @remarks
 * Identifier and filename checks are separate from title semantics; reviewers
 * ensure that the slug accurately describes the implementation.
 *
 * @param filePath - Path of the implementation record used when reporting naming diagnostics.
 *
 * @param metadata - Parsed YAML frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends naming violations.
 *
 */
function validateRecordFilename(filePath, metadata, findings) {
  const filename = filePath.split("/").at(-1) ?? "";
  const prefix = filename.slice(0, 3);
  const slug = filename.slice(4, -policy.markdownExtension.length);
  const identifier = typeof metadata.id === "string" ? metadata.id : "";
  const validIdentifier = /^IMP-\d{3}$/.test(identifier);
  if (!/^\d{3}-[a-z0-9-]+\.md$/.test(filename) || !isKebabSlug(slug)) {
    findings.push(
      `${filePath}: use the ###-descriptive-kebab-case-title.md filename form.`,
    );
  }
  if (!validIdentifier) {
    findings.push(`${filePath}: id must use the IMP-### format.`);
  } else if (prefix !== identifier.slice(4)) {
    findings.push(`${filePath}: filename prefix must match ${identifier}.`);
  }
}

/**
 * Validates required frontmatter values and lifecycle date invariants.
 *
 * @remarks
 * Completion dates are accepted only for completed records and must not
 * precede the record's creation date.
 *
 * @param filePath - Record file path used in diagnostics.
 *
 * @param metadata - Parsed YAML frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends invalid field findings.
 *
 */
function validateRecordMetadata(filePath, metadata, findings) {
  if (typeof metadata.title !== "string" || !metadata.title.trim()) {
    findings.push(`${filePath}: title must be a nonempty string.`);
  }
  if (metadata.repository !== policy.repository) {
    findings.push(`${filePath}: repository must be ${policy.repository}.`);
  }
  if (!isKebabSlug(metadata.area)) {
    findings.push(`${filePath}: area must be a lowercase architectural slug.`);
  }
  if (!policy.types.has(metadata.type))
    findings.push(`${filePath}: unsupported implementation type.`);
  if (!policy.statuses.has(metadata.status))
    findings.push(`${filePath}: unsupported lifecycle status.`);
  validateRecordDates(filePath, metadata, findings);
  validateRecordLists(filePath, metadata, findings);
  if (typeof metadata.breaking_change !== "boolean") {
    findings.push(`${filePath}: breaking_change must be boolean.`);
  }
}

/**
 * Checks creation, update, and completion dates as actual calendar dates.
 *
 * @remarks
 * A completed record must have a completion date; active records keep it null.
 *
 * @param filePath - Record file path used in diagnostics.
 *
 * @param metadata - Parsed YAML frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends date inconsistencies.
 *
 */
function validateRecordDates(filePath, metadata, findings) {
  const created = toCalendarDate(metadata.created);
  const updated = toCalendarDate(metadata.updated);
  const completed =
    metadata.completed === null ? null : toCalendarDate(metadata.completed);
  if (!created)
    findings.push(`${filePath}: created must be a real YYYY-MM-DD date.`);
  if (!updated)
    findings.push(`${filePath}: updated must be a real YYYY-MM-DD date.`);
  if (metadata.completed !== null && !completed) {
    findings.push(
      `${filePath}: completed must be null or a real YYYY-MM-DD date.`,
    );
  }
  validateDateOrdering(filePath, created, updated, completed, findings);
  validateCompletionStatus(filePath, metadata.status, completed, findings);
}

/**
 * Reports dates that contradict the record's chronological lifecycle.
 *
 * @remarks
 * Dates are compared only after calendar parsing has established their validity.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param created - Parsed creation date, if valid.
 *
 * @param updated - Parsed update date, if valid.
 *
 * @param completed - Parsed completion date, if valid.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends chronological inconsistencies.
 *
 */
function validateDateOrdering(filePath, created, updated, completed, findings) {
  if (created && updated && updated < created) {
    findings.push(`${filePath}: updated cannot precede created.`);
  }
  if (created && completed && completed < created) {
    findings.push(`${filePath}: completed cannot precede created.`);
  }
}

/**
 * Ensures completion dates agree with the record's lifecycle status.
 *
 * @remarks
 * Only COMPLETED records may carry a completion date.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param status - Parsed lifecycle status.
 *
 * @param completed - Parsed completion date, if valid.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends lifecycle inconsistencies.
 *
 */
function validateCompletionStatus(filePath, status, completed, findings) {
  if (status === "COMPLETED" && !completed) {
    findings.push(`${filePath}: completed records require a completion date.`);
  }
  if (status !== "COMPLETED" && completed) {
    findings.push(
      `${filePath}: completion date is only valid for COMPLETED records.`,
    );
  }
}

/**
 * Requires list-valued metadata fields with string entries.
 *
 * @remarks
 * Empty lists represent references or package versions that do not apply.
 *
 * @param filePath - Record file path used in diagnostics.
 *
 * @param metadata - Parsed YAML frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends invalid list findings.
 *
 */
function validateRecordLists(filePath, metadata, findings) {
  const fields = [
    "related_implementations",
    "related_issues",
    "related_pull_requests",
    "related_decisions",
    "affected_versions",
  ];
  for (const field of fields) {
    if (
      !Array.isArray(metadata[field]) ||
      metadata[field].some((item) => typeof item !== "string")
    ) {
      findings.push(`${filePath}: ${field} must be an array of strings.`);
    }
  }
}

/**
 * Checks the record heading, required numbered sections, and completed placeholders.
 *
 * @remarks
 * The template is excluded from record validation; completed historical records
 * cannot retain template markers.
 *
 * @param filePath - Record file path used in diagnostics.
 *
 * @param metadata - Parsed YAML frontmatter.
 *
 * @param body - Markdown content after frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends structural findings.
 *
 */
function validateRecordSections(filePath, metadata, body, findings) {
  const lines = body.split(/\r?\n/);
  if (!lines.includes(`# ${metadata.id} — ${metadata.title}`)) {
    findings.push(
      `${filePath}: first-level heading must match the identifier and title.`,
    );
  }
  for (let section = 1; section <= policy.requiredSectionCount; section += 1) {
    const prefix = `## ${section}. `;
    if (
      !lines.some(
        (line) => line.startsWith(prefix) && line.length > prefix.length,
      )
    ) {
      findings.push(
        `${filePath}: missing required section beginning "${prefix}".`,
      );
    }
  }
  if (metadata.status === "COMPLETED" && containsTemplateMarker(body)) {
    findings.push(
      `${filePath}: completed records cannot retain template placeholders.`,
    );
  }
}

/**
 * Extracts a numbered section body from an implementation record.
 *
 * @remarks
 * Matching line prefixes avoids constructing regular expressions from data.
 *
 * @param body - Markdown body after the frontmatter.
 *
 * @param number - Required numbered section prefix.
 *
 * @returns Trimmed section body, or an empty string when absent.
 *
 */
function numberedSection(body, number) {
  const lines = body.split(/\r?\n/u);
  const prefix = `## ${number}. `;
  const start = lines.findIndex((line) => line.startsWith(prefix));
  if (start < 0) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}

/**
 * Requires completed unit-test and quality evidence for local validation states.
 *
 * @remarks
 * Placeholder evidence cannot satisfy LOCALLY_VALIDATED or AWAITING_DELIVERY.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param status - Validated lifecycle status.
 *
 * @param body - Markdown body after the frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends local evidence findings.
 *
 */
function validateLocalEvidence(filePath, status, body, findings) {
  for (const [number, label] of [
    ["29", "Actual Unit Test Results"],
    ["30", "Quality Gate Results"],
  ]) {
    const section = numberedSection(body, number);
    if (isMissingEvidence(section)) {
      findings.push(
        `${filePath}: ${status} requires completed ${label} evidence in section ${number}.`,
      );
    }
  }
  if (status !== "AWAITING_DELIVERY") return;
  if (!hasDeliveryAction(body)) {
    findings.push(
      `${filePath}: AWAITING_DELIVERY must record the pending delivery action or blocker.`,
    );
  }
}

/**
 * Reports whether a section lacks usable observed evidence.
 *
 * @remarks
 * Pending, unexecuted and placeholder text is not validation evidence.
 *
 * @param section - Extracted section text.
 *
 * @returns Whether the section is missing or contains placeholder text.
 *
 */
function isMissingEvidence(section) {
  return (
    !section ||
    /\b(?:pending execution|pending final|not executed|not run|todo|tbd)\b/iu.test(
      section,
    )
  );
}

/**
 * Reports whether an awaiting-delivery record names a pending delivery action.
 *
 * @remarks
 * Local quality alone is not delivery evidence.
 *
 * @param body - Markdown body after the frontmatter.
 *
 * @returns Whether delivery or blocker text is present.
 *
 */
function hasDeliveryAction(body) {
  return /\b(?:await(?:ing)?\s+delivery|delivery|pull request|commit)\b/iu.test(
    body,
  );
}

/**
 * Requires a precise blocker and resolution action for blocked records.
 *
 * @remarks
 * Historical blocked records use English and Portuguese blocker wording.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param body - Markdown body after the frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends blocked evidence findings.
 *
 */
function validateBlockedEvidence(filePath, body, findings) {
  if (!/block|bloque/iu.test(body)) {
    findings.push(`${filePath}: BLOCKED records must state the blocker.`);
  }
  if (
    !/(?:action|resolve|requires|needs|pending|authorization|authorized|awaiting|until|available|external|manual|cannot|without|restore|approval)/iu.test(
      body,
    )
  ) {
    findings.push(
      `${filePath}: BLOCKED records must state the required resolution action or pending dependency.`,
    );
  }
}

/**
 * Enforces evidence and blocker requirements for lifecycle states.
 *
 * @remarks
 * Planned and in-progress records retain their existing validation contract.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param metadata - Parsed record metadata.
 *
 * @param body - Markdown body after the frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends lifecycle evidence findings.
 *
 */
function validateLifecycleEvidence(filePath, metadata, body, findings) {
  const { status } = metadata;
  if (
    status === "LOCALLY_VALIDATED" ||
    status === "AWAITING_DELIVERY" ||
    status === "COMPLETED"
  ) {
    validateLocalEvidence(filePath, status, body, findings);
  }
  if (status === "BLOCKED") {
    validateBlockedEvidence(filePath, body, findings);
  }
  if (status === "COMPLETED") {
    validateCompletionEvidence(filePath, metadata, body, findings);
  }
}

/**
 * Requires recorded review, merge and post-merge evidence before completion.
 *
 * @remarks
 * Completion evidence is read from the final outcome section.
 *
 * @param filePath - Record path used in diagnostics.
 *
 * @param metadata - Parsed record metadata.
 *
 * @param body - Markdown body after frontmatter.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends missing completion-evidence findings.
 *
 */
function validateCompletionEvidence(filePath, metadata, body, findings) {
  const pullRequests = Array.isArray(metadata.related_pull_requests)
    ? metadata.related_pull_requests
    : [];
  if (pullRequests.length === 0) {
    findings.push(
      `${filePath}: COMPLETED requires at least one related pull request.`,
    );
  }
  const outcome = numberedSection(body, 38);
  for (const [pattern, evidence] of [
    [/\breview(?:ed)?\b/iu, "independent review"],
    [/\bmerge(?:d)?\b/iu, "merge"],
    [/\bpost[- ]merge\b/iu, "post-merge validation"],
  ]) {
    if (!pattern.test(outcome)) {
      findings.push(
        `${filePath}: COMPLETED requires ${evidence} evidence in section 38.`,
      );
    }
  }
}
/**
 * Detects unresolved template tokens without imposing arbitrary text lengths.
 *
 * @remarks
 * Only explicit placeholder syntax is rejected; semantic completeness remains
 * a review responsibility.
 *
 * @param text - Markdown or metadata value to inspect.
 *
 * @returns Whether explicit template markers remain.
 *
 */
function containsTemplateMarker(text) {
  return /<[^>]+>|\b(?:TODO|TBD)\b/i.test(text);
}

/**
 * Reports whether a lifecycle status is an active implementation.
 *
 * @remarks
 * Locally validated, awaiting delivery and blocked records still block later
 * prospective work until explicitly remediated or delivered.
 *
 * @param status - Lifecycle status value.
 *
 * @returns Whether the status represents unfinished active work.
 *
 */
function isActiveStatus(status) {
  return new Set([
    "IN_PROGRESS",
    "LOCALLY_VALIDATED",
    "AWAITING_DELIVERY",
    "BLOCKED",
  ]).has(status);
}

/**
 * Validates optional remediation metadata against earlier local records.
 *
 * @remarks
 * A remediation record must name every earlier active blocker it addresses and
 * supply a substantive reason. Earlier-only targets prevent circular chains.
 *
 * @param records - Parsed records indexed by identifier.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends remediation metadata findings.
 *
 */
function validateRemediationMetadata(records, findings) {
  for (const record of records.values()) {
    const targets = record.metadata.remediation_of;
    const reason = record.metadata.remediation_reason;
    if (targets === undefined && reason === undefined) continue;
    if (targets !== undefined) {
      validateRemediationTargets(record, targets, records, findings);
    }
    validateRemediationReason(record, targets, reason, findings);
  }
}

/**
 * Validates the remediation target collection and each earlier blocker target.
 *
 * @remarks
 * Earlier-only targets prevent self-reference and circular remediation chains.
 *
 * @param record - Record declaring remediation metadata.
 *
 * @param targets - Raw remediation_of metadata value.
 *
 * @param records - Parsed records indexed by identifier.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends remediation target findings.
 *
 */
function validateRemediationTargets(record, targets, records, findings) {
  if (
    !Array.isArray(targets) ||
    targets.some((target) => typeof target !== "string")
  ) {
    findings.push(
      `${record.path}: remediation_of must be an array of IMP-### identifiers.`,
    );
    return;
  }
  if (new Set(targets).size !== targets.length) {
    findings.push(
      `${record.path}: remediation_of cannot contain duplicate targets.`,
    );
  }
  for (const targetId of targets) {
    validateRemediationTarget(record, targetId, records, findings);
  }
}

/**
 * Validates one remediation target identifier against local record ordering.
 *
 * @remarks
 * Every target must exist, precede the remediation record and remain active.
 *
 * @param record - Record declaring remediation metadata.
 *
 * @param targetId - Raw target identifier.
 *
 * @param records - Parsed records indexed by identifier.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends target findings.
 *
 */
function validateRemediationTarget(record, targetId, records, findings) {
  if (!/^IMP-\d{3}$/.test(targetId)) {
    findings.push(
      `${record.path}: remediation target ${targetId} must use the IMP-### format.`,
    );
    return;
  }
  const target = records.get(targetId);
  if (!target) {
    findings.push(
      `${record.path}: remediation target ${targetId} does not exist.`,
    );
    return;
  }
  if (targetId === record.metadata.id) {
    findings.push(`${record.path}: remediation cannot target its own record.`);
    return;
  }
  if (Number(targetId.slice(4)) >= Number(record.metadata.id.slice(4))) {
    findings.push(
      `${record.path}: remediation target ${targetId} must precede ${record.metadata.id} to avoid circular dependencies.`,
    );
    return;
  }
  if (!isActiveStatus(target.metadata.status)) {
    findings.push(
      `${record.path}: remediation target ${targetId} must remain an active implementation.`,
    );
  }
}

/**
 * Validates the substantive remediation reason and its target relationship.
 *
 * @remarks
 * A reason is required only when targets exist and must be at least 20
 * characters without unresolved template markers.
 *
 * @param record - Record declaring remediation metadata.
 *
 * @param targets - Raw remediation_of metadata value.
 *
 * @param reason - Raw remediation_reason metadata value.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends reason findings.
 *
 */
function validateRemediationReason(record, targets, reason, findings) {
  const hasTargets = Array.isArray(targets) && targets.length > 0;
  if (
    hasTargets &&
    (typeof reason !== "string" ||
      reason.trim().length < 20 ||
      /\b(?:TODO|TBD)\b/i.test(reason))
  ) {
    findings.push(
      `${record.path}: remediation_of requires a substantive remediation_reason of at least 20 characters.`,
    );
  }
  if (!hasTargets && typeof reason === "string" && reason.trim().length > 0) {
    findings.push(
      `${record.path}: remediation_reason requires remediation_of targets.`,
    );
  }
}

/**
 * Enforces strict prospective sequencing with an explicit remediation escape.
 *
 * @remarks
 * Later active or completed records need explicit remediation of every earlier
 * active blocker. Planned queues stay allowed; completion evidence remains
 * independently strict.
 *
 * @param records - Parsed records indexed by identifier.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends sequencing findings.
 *
 */
function validateActiveSequencing(records, findings) {
  const ordered = [...records.values()].sort(
    (left, right) =>
      Number(left.metadata.id.slice(4)) - Number(right.metadata.id.slice(4)),
  );
  for (let index = 0; index < ordered.length; index += 1) {
    const record = ordered[index];
    if (!requiresSequencing(record)) continue;
    const unmet = unmetEarlierActive(record, ordered, index);
    if (unmet.length === 0) continue;
    const action =
      record.metadata.status === "COMPLETED" ? "complete" : "start";
    findings.push(
      `${record.path}: cannot ${action} ${record.metadata.id} while ${unmet[0].metadata.id} is ${unmet[0].metadata.status}; finish earlier work or declare remediation_of for every earlier active record with remediation_reason.`,
    );
  }
}

/**
 * Reports whether a record participates in later-work sequencing checks.
 *
 * @remarks
 * Planned, cancelled, superseded and otherwise inactive records do not start
 * new active work and are excluded.
 *
 * @param record - Parsed implementation record.
 *
 * @returns Whether the record is active or completed.
 *
 */
function requiresSequencing(record) {
  return (
    isActiveStatus(record.metadata.status) ||
    record.metadata.status === "COMPLETED"
  );
}

/**
 * Lists earlier active records not covered by explicit remediation metadata.
 *
 * @remarks
 * Remediation metadata must name every earlier active blocker, so the
 * returned list is empty only for an ordinary first active record or a fully
 * documented remediation.
 *
 * @param record - Candidate later record.
 *
 * @param ordered - All records sorted by numeric identifier.
 *
 * @param index - Position of the candidate record in the ordered list.
 *
 * @returns Earlier active records not named in remediation_of.
 *
 */
function unmetEarlierActive(record, ordered, index) {
  const earlierActive = ordered
    .slice(0, index)
    .filter((candidate) => isActiveStatus(candidate.metadata.status));
  if (earlierActive.length === 0) return [];
  const targets = Array.isArray(record.metadata.remediation_of)
    ? new Set(record.metadata.remediation_of)
    : new Set();
  return earlierActive.filter(
    (candidate) => !targets.has(candidate.metadata.id),
  );
}

/**
 * Validates local and qualified cross-repository implementation references.
 *
 * @remarks
 * Remote repository records cannot be fetched during local static validation;
 * qualified references are syntax-checked, while local references must exist.
 *
 * @param records - Parsed records indexed by identifier.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends unresolved or malformed references.
 *
 */
function validateRelatedRecords(records, findings) {
  for (const record of records.values()) {
    const relatedItems = Array.isArray(record.metadata.related_implementations)
      ? record.metadata.related_implementations
      : [];
    for (const related of relatedItems) {
      if (related.includes(":")) {
        validateQualifiedReference(record, related, records, findings);
      } else if (!records.has(related)) {
        findings.push(
          `${record.path}: related implementation ${related} does not exist.`,
        );
      }
    }
  }
}

/**
 * Validates a repository-qualified implementation reference and local ownership.
 *
 * @remarks
 * A qualified NexSignVault reference is still checked against the local record
 * set; Nex UI references are syntax-checked only.
 *
 * @param owner - Record containing the reference.
 *
 * @param value - Qualified repository and implementation identifier.
 *
 * @param records - Local implementation records.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends malformed or unresolved findings.
 *
 */
function validateQualifiedReference(owner, value, records, findings) {
  const [repository, identifier, extra] = value.split(":");
  if (
    extra !== undefined ||
    (repository !== "nex-ui" && repository !== policy.repository) ||
    !/^IMP-\d{3}$/.test(identifier ?? "")
  ) {
    findings.push(
      `${owner.path}: invalid related implementation reference ${value}.`,
    );
    return;
  }
  if (repository === policy.repository && !records.has(identifier)) {
    findings.push(
      `${owner.path}: related implementation ${value} does not exist.`,
    );
  }
}

/**
 * Parses categorized Unreleased entries and validates record parity.
 *
 * @remarks
 * Wrapped Markdown descriptions are joined before semantic placeholder checks.
 *
 * @param changelog - Changelog Markdown.
 *
 * @param records - Parsed implementation records.
 *
 * @param files - The complete snapshot used to resolve links.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends changelog and link findings.
 *
 */
function validateChangelog(changelog, records, files, findings) {
  const section = findUnreleasedSection(changelog, findings);
  if (!section) return;
  const entries = parseChangelogEntries(section, findings);
  const counts = countEntryIdentifiers(entries);
  for (const entry of entries) {
    validateChangelogEntry(entry, records, files, findings);
  }
  validateChangelogCoverage(records, counts, findings);
}

/**
 * Extracts lines belonging to the single Unreleased section.
 *
 * @remarks
 * Release sections are preserved and excluded from active implementation
 * validation.
 *
 * @param changelog - Complete changelog Markdown.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns Unreleased lines, or undefined when the section is absent.
 *
 */
function findUnreleasedSection(changelog, findings) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line === policy.unreleasedHeading);
  if (start < 0) {
    findings.push(
      `${policy.changelog} must contain a ## [Unreleased] section.`,
    );
    return undefined;
  }
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  return lines.slice(start + 1, end < 0 ? lines.length : end);
}

/**
 * Parses implementation entries and tracks their Keep a Changelog category.
 *
 * @remarks
 * Entry summaries may continue on indented lines to support readable Markdown.
 *
 * @param lines - Lines inside the Unreleased section.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns Parsed implementation entries.
 *
 */
function parseChangelogEntries(lines, findings) {
  const entries = [];
  let category;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith("### ")) {
      category = line.slice(4);
      validateChangelogCategory(category, findings);
      continue;
    }
    const parsed = parseChangelogEntry(line, category, findings);
    if (!parsed) continue;
    const continuation = collectContinuation(lines, index, parsed.summary);
    index = continuation.lastIndex;
    entries.push({ ...parsed, summary: continuation.summary });
  }
  return entries;
}

/**
 * Validates that a changelog heading uses an allowed release category.
 *
 * @remarks
 * Unknown categories are reported without preventing subsequent entries from
 * being checked.
 *
 * @param category - Category heading without its Markdown prefix.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends unsupported-category findings.
 *
 */
function validateChangelogCategory(category, findings) {
  if (!policy.categories.has(category)) {
    findings.push(`${policy.changelog}: unsupported category ${category}.`);
  }
}

/**
 * Parses a linked implementation entry or reports a malformed candidate.
 *
 * @remarks
 * Ordinary changelog bullets are ignored because only record-linked entries
 * participate in implementation traceability.
 *
 * @param line - Changelog line to inspect.
 *
 * @param category - Current Keep a Changelog category.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns Parsed entry fields, or undefined for non-entries.
 *
 */
function parseChangelogEntry(line, category, findings) {
  const parsed = line.match(
    /^- \[(IMP-\d{3}) — ([^\]]+)\]\(([^)]+)\):\s*(.*)$/,
  );
  if (parsed) {
    return {
      id: parsed[1],
      title: parsed[2],
      link: parsed[3],
      category,
      summary: parsed[4].trim(),
    };
  }
  if (/^- \[IMP-\d{3}\b/.test(line)) {
    findings.push(
      `${policy.changelog}: malformed implementation entry: ${line}`,
    );
  }
  return undefined;
}

/**
 * Joins indented continuation lines into the current entry summary.
 *
 * @remarks
 * The returned line index lets the parser resume at the next independent item.
 *
 * @param lines - Unreleased section lines.
 *
 * @param startIndex - Index of the entry's primary line.
 *
 * @param primarySummary - Summary text parsed from the primary line.
 *
 * @returns Last consumed line and normalized continuation text.
 *
 */
function collectContinuation(lines, startIndex, primarySummary) {
  const description = [primarySummary];
  let lastIndex = startIndex;
  while (
    lastIndex + 1 < lines.length &&
    /^\s{2,}\S/.test(lines[lastIndex + 1])
  ) {
    description.push(lines[lastIndex + 1].trim());
    lastIndex += 1;
  }
  return { lastIndex, summary: description.join(" ") };
}

/**
 * Counts identifiers to detect repeated changelog entries.
 *
 * @remarks
 * Coverage is validated separately so malformed links do not hide duplicates.
 *
 * @param entries - Parsed implementation entries.
 *
 * @returns Entry counts keyed by identifier.
 *
 */
function countEntryIdentifiers(entries) {
  const counts = new Map();
  for (const entry of entries) {
    counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
  }
  return counts;
}

/**
 * Checks one changelog entry against its record and relative path.
 *
 * @remarks
 * Entry text remains concise; a human reviewer confirms that its claim matches
 * the actual implementation.
 *
 * @param entry - Parsed changelog entry.
 *
 * @param records - Implementation records indexed by ID.
 *
 * @param files - Complete selected snapshot.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends entry-level findings.
 *
 */
function validateChangelogEntry(entry, records, files, findings) {
  const record = records.get(entry.id);
  if (!record) {
    findings.push(
      `${policy.changelog}: ${entry.id} has no implementation record.`,
    );
    return;
  }
  if (entry.title !== record.metadata.title) {
    findings.push(
      `${policy.changelog}: ${entry.id} title does not match its record.`,
    );
  }
  if (!entry.category)
    findings.push(`${policy.changelog}: ${entry.id} must be categorized.`);
  if (!entry.summary || /^(?:todo|tbd|planned change)$/i.test(entry.summary)) {
    findings.push(
      `${policy.changelog}: ${entry.id} requires a meaningful summary.`,
    );
  }
  if (
    record.metadata.status === "PLANNED" &&
    !/\bplanned\b/i.test(entry.summary)
  ) {
    findings.push(
      `${policy.changelog}: planned record ${entry.id} must be identified as planned.`,
    );
  }
  validateChangelogLink(entry, record, files, findings);
}

/**
 * Resolves a changelog link within the frontend and checks record identity.
 *
 * @remarks
 * Absolute links and parent traversal are rejected before filesystem lookup.
 *
 * @param entry - Parsed changelog entry.
 *
 * @param record - Record expected at the link destination.
 *
 * @param files - Complete selected file map.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends link violations.
 *
 */
function validateChangelogLink(entry, record, files, findings) {
  if (
    entry.link.startsWith("/") ||
    entry.link.includes("\\") ||
    entry.link.split("/").includes("..")
  ) {
    findings.push(
      `${policy.changelog}: ${entry.id} link must stay within the frontend.`,
    );
    return;
  }
  const linkedPath = resolve(policy.workspaceRoot, entry.link);
  const workspacePath = relative(policy.workspaceRoot, linkedPath)
    .split(sep)
    .join("/");
  if (!files.has(workspacePath)) {
    findings.push(
      `${policy.changelog}: ${entry.id} link does not resolve to ${workspacePath}.`,
    );
  } else if (workspacePath !== record.path) {
    findings.push(
      `${policy.changelog}: ${entry.id} link targets another record.`,
    );
  }
}

/**
 * Ensures every active record has one changelog entry and no ID is duplicated.
 *
 * @remarks
 * Cancelled and superseded work remains historically documented without
 * claiming it as an active release change.
 *
 * @param records - Implementation records indexed by ID.
 *
 * @param counts - Unreleased entry counts.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends parity findings.
 *
 */
function validateChangelogCoverage(records, counts, findings) {
  for (const record of records.values()) {
    if (["CANCELLED", "SUPERSEDED"].includes(record.metadata.status)) continue;
    if (counts.get(record.metadata.id) !== 1) {
      findings.push(
        `${policy.changelog}: ${record.metadata.id} requires exactly one Unreleased entry.`,
      );
    }
  }
  for (const [id, count] of counts) {
    if (count > 1)
      findings.push(
        `${policy.changelog}: ${id} appears more than once in Unreleased.`,
      );
  }
}

/**
 * Matches the automated dependency subject produced by Dependabot.
 *
 * @remarks
 * The narrow automated dependency policy accepts only this subject shape and
 * constrains its changed files, so ordinary commits keep strict Commitlint
 * validation.
 *
 */
export const automatedDependencySubjectPattern =
  /^build\(deps(?:-dev)?\): (?:Bump|bump) \S/u;

/**
 * Frontend dependency metadata files an automated dependency commit may change.
 *
 * @remarks
 * Root-only GitHub Actions updates change no frontend path and are validated
 * through Commitlint alone.
 *
 */
const automatedDependencyFiles = new Set([
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
]);

/**
 * Reports whether a commit message uses the automated dependency subject.
 *
 * @remarks
 * Root-only GitHub Actions updates change no frontend path, so the range
 * validator only applies the frontend trim to the implementation policy.
 *
 * @param message - Complete commit message text.
 *
 * @returns Whether the subject matches the documented dependency shape.
 *
 */
export function isAutomatedDependencyMessage(message) {
  const subject = (message.split(/\r?\n/u)[0] ?? "").trim();
  return automatedDependencySubjectPattern.test(subject);
}

/**
 * Validates the narrow automated dependency update commit policy.
 *
 * @remarks
 * Dependabot commits keep Conventional type and scope but cannot carry
 * implementation trailers, so the policy accepts only their exact subject
 * shape over frontend dependency metadata; everything else remains a normal
 * governed commit.
 *
 * @param options - Commit message and changed frontend paths.
 *
 * @param options.message - Complete commit message text.
 *
 * @param options.changedPaths - Frontend-relative paths changed by the commit.
 *
 * @returns Actionable findings for automated dependency commits.
 *
 */
export function validateAutomatedDependencyCommit({ message, changedPaths }) {
  const findings = [];
  const subject = (message.split(/\r?\n/u)[0] ?? "").trim();
  if (!automatedDependencySubjectPattern.test(subject)) {
    findings.push(
      "Automated dependency commit subject must use build(deps): Bump <package>.",
    );
  }
  if (changedPaths.length === 0) {
    findings.push(
      "Automated dependency commit must change dependency metadata.",
    );
  }
  for (const changedPath of changedPaths) {
    if (!automatedDependencyFiles.has(changedPath)) {
      findings.push(
        `Automated dependency commit cannot change ${changedPath}.`,
      );
    }
  }
  return findings;
}

/**
 * Validates one commit's implementation references and staged record updates.
 *
 * @remarks
 * Ordinary commits and GitHub squash-merge commits share one contract: at
 * least one `Implementation: IMP-###` reference, and every referenced record
 * must exist in the validated snapshot, be changed by the same commit, and
 * publish an Unreleased changelog entry. GitHub's multi-commit squash format
 * is read section by section so each listed source commit keeps its reference.
 *
 * @param options - Commit message, parsed trailers, changed paths, and records.
 *
 * @param options.message - Complete commit message including subject and body.
 *
 * @param options.trailers - Canonical trailer lines parsed by Git.
 *
 * @param options.stagedPaths - Frontend-relative paths changed by the commit.
 *
 * @param options.records - Valid implementation records in the snapshot.
 *
 * @param options.changelogIds - Identifiers with Unreleased changelog entries.
 *
 * @returns Actionable commit-traceability findings.
 *
 */
export function validateCommitTraceability({
  message,
  trailers,
  stagedPaths,
  records,
  changelogIds,
}) {
  const findings = [];
  const lines = message.trimEnd().split(/\r?\n/);
  const body = lines
    .slice(1)
    .filter((line) => !trailers.includes(line))
    .join("\n")
    .trim();
  if (!body || /^(?:todo|tbd|describe the change)\.?$/i.test(body)) {
    findings.push("Commit message requires a meaningful body.");
  }
  const identifiers = commitImplementationReferences(
    message,
    trailers,
    findings,
  );
  findings.push(
    ...validateImplementationReferences({
      identifiers,
      records,
      stagedPaths,
      changelogIds,
    }),
  );
  validateRelatedTrailers(trailers, findings);
  if (!lines[0]?.trim()) findings.push("Commit subject cannot be empty.");
  return findings;
}

/**
 * Collects the implementation references a commit message declares.
 *
 * @remarks
 * Squash sections are validated one by one so each listed source commit keeps
 * its own reference; ordinary commits read the parsed trailer block.
 *
 * @param message - Complete commit message text.
 *
 * @param trailers - Canonical trailer lines parsed by Git.
 *
 * @param findings - Shared diagnostics that receive malformed and missing references.
 *
 * @returns Valid identifiers named by the commit or pull request.
 *
 */
function commitImplementationReferences(message, trailers, findings) {
  const squashSections = parseSquashCommitSections(message);
  if (!squashSections) {
    const references = implementationReferences(trailers);
    findings.push(...references.findings);
    if (references.identifiers.length === 0) {
      findings.push(
        "Commit message requires at least one Implementation: IMP-### trailer.",
      );
    }
    return references.identifiers;
  }
  const identifiers = [];
  for (const section of squashSections) {
    const references = implementationReferences(section.lines);
    findings.push(...references.findings);
    if (references.identifiers.length === 0) {
      findings.push(
        `Squash commit section "* ${section.subject}" requires an Implementation: IMP-### trailer.`,
      );
    }
    identifiers.push(...references.identifiers);
  }
  return identifiers;
}

/**
 * Splits a GitHub multi-commit squash message into its source commit sections.
 *
 * @remarks
 * GitHub lists every source commit message as a `* subject` block inside the
 * squash body and appends generated trailers after a `---------` separator.
 * Messages that do not match that exact shape keep ordinary commit rules.
 *
 * @param message - Complete commit message text.
 *
 * @returns Parsed source commit sections, or null for an ordinary message.
 *
 */
export function parseSquashCommitSections(message) {
  const lines = message.replaceAll("\r\n", "\n").trimEnd().split("\n");
  if (lines.length < 4 || lines[1].trim() !== "") return null;
  const separatorIndex = lines.findIndex(
    (line, index) => index > 1 && /^-{3,}$/.test(line.trim()),
  );
  if (separatorIndex < 0) return null;
  if (!hasTrailerOnlyFooter(lines.slice(separatorIndex + 1))) return null;
  return buildSquashSections(lines.slice(2, separatorIndex));
}

/**
 * Reports whether every footer line after the squash separator is a trailer.
 *
 * @remarks
 * GitHub appends generated trailers such as `Co-authored-by` after the
 * separator, so unrelated prose disqualifies the multi-commit shape.
 *
 * @param lines - Footer lines that follow the separator.
 *
 * @returns Whether the footer contains only blank and trailer lines.
 *
 */
function hasTrailerOnlyFooter(lines) {
  return lines.every(
    (line) => line.trim() === "" || /^[A-Za-z][A-Za-z0-9-]*:\s+\S/.test(line),
  );
}

/**
 * Builds squash sections from the body lines that precede the separator.
 *
 * @remarks
 * A bullet line starts a section; a non-bullet line before any section means
 * the message is not GitHub's documented multi-commit squash layout.
 *
 * @param lines - Body lines between the subject and the separator.
 *
 * @returns Parsed sections, or null when the layout does not match.
 *
 */
function buildSquashSections(lines) {
  const sections = [];
  for (const line of lines) {
    if (/^\* \S/.test(line)) {
      sections.push({ subject: line.slice(2).trim(), lines: [] });
      continue;
    }
    if (sections.length === 0) {
      if (line.trim() === "") continue;
      return null;
    }
    sections[sections.length - 1].lines.push(line);
  }
  return sections.length === 0 ? null : sections;
}

/**
 * Extracts implementation references from trailer or squash section lines.
 *
 * @remarks
 * Only lines that begin with the canonical trailer token are read, so prose
 * that mentions an identifier is never treated as a reference.
 *
 * @param lines - Trailer lines or squash section lines to inspect.
 *
 * @returns Valid identifiers plus findings for malformed references.
 *
 */
export function implementationReferences(lines) {
  const identifiers = [];
  const findings = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("Implementation:")) continue;
    const value = trimmed.slice("Implementation:".length).trim();
    if (!/^IMP-\d{3}$/.test(value)) {
      findings.push(`Invalid Implementation trailer: ${trimmed}`);
      continue;
    }
    identifiers.push(value);
  }
  return { identifiers, findings };
}

/**
 * Validates every referenced implementation identifier against the snapshot.
 *
 * @remarks
 * Missing, repeated, unchanged, or unreleased references are findings, so a
 * commit or pull request cannot name an arbitrary identifier.
 *
 * @param options - References, validated records, changed paths, and changelog identifiers.
 *
 * @param options.identifiers - Implementation identifiers named by the commit.
 *
 * @param options.records - Valid implementation records in the snapshot.
 *
 * @param options.stagedPaths - Frontend-relative paths changed by the commit.
 *
 * @param options.changelogIds - Identifiers with Unreleased changelog entries.
 *
 * @returns Actionable findings for repeated or unresolvable references.
 *
 */
export function validateImplementationReferences({
  identifiers,
  records,
  stagedPaths,
  changelogIds,
}) {
  const findings = [];
  if (identifiers.length === 0) return findings;
  const unique = [...new Set(identifiers)];
  if (unique.length !== identifiers.length) {
    findings.push(
      "Commit message lists the same implementation record more than once.",
    );
  }
  for (const identifier of unique) {
    const record = records.get(identifier);
    if (!record) {
      findings.push(
        `Commit references ${identifier}, but its record is absent from the staged snapshot.`,
      );
      continue;
    }
    if (!stagedPaths.has(record.path)) {
      findings.push(
        `${identifier}: its implementation record must be updated in this commit.`,
      );
    }
    if (changelogIds && !changelogIds.has(identifier)) {
      findings.push(
        `${identifier}: no ${policy.changelog} Unreleased entry was found.`,
      );
    }
  }
  return findings;
}

/**
 * Collects implementation identifiers with Unreleased changelog entries.
 *
 * @remarks
 * Release sections stay excluded, matching the document validator's
 * Unreleased-only lifecycle coverage rule.
 *
 * @param changelog - Complete changelog Markdown.
 *
 * @returns Identifiers listed inside the Unreleased section.
 *
 */
export function changelogEntryIds(changelog) {
  const identifiers = new Set();
  const lines = String(changelog ?? "").split(/\r?\n/);
  const start = lines.indexOf(policy.unreleasedHeading);
  if (start < 0) return identifiers;
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  for (const line of lines.slice(start + 1, end < 0 ? lines.length : end)) {
    const entry = line.match(/^- \[(IMP-\d{3}) — /);
    if (entry) identifiers.add(entry[1]);
  }
  return identifiers;
}

/**
 * Checks cross-repository implementation trailer syntax.
 *
 * @remarks
 * A qualified target is syntax-checked locally; remote existence is verified
 * through the related repository's own governance workflow.
 *
 * @param trailers - Canonical trailer lines parsed by Git.
 *
 * @param findings - Shared validation diagnostics.
 *
 * @returns No value; appends malformed related-reference findings.
 *
 */
function validateRelatedTrailers(trailers, findings) {
  for (const line of trailers) {
    if (!line.startsWith("Related-Implementation:")) continue;
    const value = line.slice("Related-Implementation:".length).trim();
    if (!/^(?:nex-ui|nexsignvault\/frontend):IMP-\d{3}$/.test(value)) {
      findings.push(`Invalid Related-Implementation trailer: ${line}`);
    }
  }
}

/**
 * Parses stage-zero index entries and returns frontend-relative blob IDs.
 *
 * @remarks
 * Repository paths outside `frontend/` are excluded from this workspace's
 * staged document view.
 *
 * @param output - NUL-separated `git ls-files --stage --full-name` output.
 *
 * @returns Frontend-relative paths and Git object identifiers.
 *
 */
export function parseIndexEntries(output) {
  const entries = [];
  for (const item of output.split("\0").filter(Boolean)) {
    const match = item.match(/^\d+ ([0-9a-f]+) ([0-3])\t([\s\S]+)$/);
    if (!match || match[2] !== "0") continue;
    if (!match[3].startsWith(policy.workspacePrefix)) continue;
    entries.push({
      path: match[3].slice(policy.workspacePrefix.length),
      objectId: match[1],
    });
  }
  return entries;
}

/**
 * Reads record and changelog blobs from the Git index, not from disk.
 *
 * @remarks
 * This snapshot includes staged versions of partially staged files and omits
 * unstaged or untracked content.
 *
 * @returns Staged governance files and their changed frontend-relative paths.
 *
 */
function readStagedDocuments() {
  const index = execFileSync(
    "git",
    ["ls-files", "--stage", "--full-name", "-z"],
    {
      cwd: policy.repositoryRoot,
      encoding: "utf8",
    },
  );
  const files = new Map();
  for (const entry of parseIndexEntries(index)) {
    if (
      entry.path !== policy.changelog &&
      !entry.path.startsWith(`${policy.recordDirectory}/`)
    )
      continue;
    files.set(
      entry.path,
      execFileSync("git", ["cat-file", "blob", entry.objectId], {
        cwd: policy.repositoryRoot,
        encoding: "utf8",
      }),
    );
  }
  const changed = execFileSync(
    "git",
    ["diff", "--cached", policy.changelogNameOnlyFlag, "-z"],
    {
      cwd: policy.repositoryRoot,
      encoding: "utf8",
    },
  );
  const stagedPaths = new Set(
    changed
      .split("\0")
      .filter((path) => path.startsWith(policy.workspacePrefix))
      .map((path) => path.slice(policy.workspacePrefix.length)),
  );
  return { files, stagedPaths };
}

/**
 * Reads current worktree governance documents including untracked records.
 *
 * @remarks
 * A static glob includes newly created files while TypeScript's system reader
 * keeps filesystem access consistent with existing frontend governance tools.
 *
 * @returns Frontend-relative changelog and record content.
 *
 * @throws {Error} When a required file cannot be read.
 *
 */
function readWorktreeDocuments() {
  const changelogPath = join(policy.workspaceRoot, policy.changelog);
  const changelog = ts.sys.readFile(changelogPath);
  if (changelog === undefined)
    throw new Error(`Could not read ${policy.changelog}.`);
  const files = new Map([[policy.changelog, changelog]]);
  const pattern = `${policy.recordDirectory}/**/*.md`;
  for (const path of globSync(pattern, { cwd: policy.workspaceRoot })) {
    const content = ts.sys.readFile(resolve(policy.workspaceRoot, path));
    if (content === undefined)
      throw new Error(`Could not read implementation file ${path}.`);
    files.set(path, content);
  }
  return files;
}

/**
 * Reads only governance documents committed in the specified tree.
 *
 * @remarks
 * Commit-range validation must not use a later unstaged worktree version to
 * satisfy a historical commit's record reference.
 *
 * @param commit - Commit SHA whose tree is authoritative.
 *
 * @returns Frontend-relative changelog and implementation record content.
 *
 */
function readTreeDocuments(commit) {
  const output = execFileSync(
    "git",
    ["ls-tree", "-r", policy.changelogNameOnlyFlag, "-z", commit],
    {
      cwd: policy.repositoryRoot,
      encoding: "utf8",
    },
  );
  const paths = output
    .split("\0")
    .filter(
      (path) =>
        path === `${policy.workspacePrefix}${policy.changelog}` ||
        path.startsWith(`${policy.workspacePrefix}${policy.recordDirectory}/`),
    );
  const files = new Map();
  for (const path of paths) {
    files.set(
      path.slice(policy.workspacePrefix.length),
      execFileSync("git", ["show", `${commit}:${path}`], {
        cwd: policy.repositoryRoot,
        encoding: "utf8",
      }),
    );
  }
  return files;
}

/**
 * Parses commit-message footer lines with Git's canonical trailer parser.
 *
 * @remarks
 * Git handles continuation lines and trailer-block syntax; substring scanning
 * is not used to identify implementation references.
 *
 * @param message - Complete commit message.
 *
 * @returns Parsed trailer lines.
 *
 */
function parseTrailers(message) {
  return execFileSync("git", ["interpret-trailers", "--parse"], {
    cwd: policy.repositoryRoot,
    input: stripGeneratedFooter(message),
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean);
}

/**
 * Removes the generated GitHub footer from a squash commit message.
 *
 * @remarks
 * GitHub appends a `---------` separator and generated trailers after the
 * pull request body, which hides the pull request trailers from Git's trailer
 * parser. Only a separator followed exclusively by trailer lines is removed,
 * so ordinary commit bodies stay untouched.
 *
 * @param message - Complete commit message text.
 *
 * @returns The message without the generated footer, otherwise the original.
 *
 */
export function stripGeneratedFooter(message) {
  const lines = message.replaceAll("\r\n", "\n").trimEnd().split("\n");
  const separatorIndex = lines.findIndex(
    (line, index) => index > 0 && /^-{3,}$/.test(line.trim()),
  );
  if (
    separatorIndex > 0 &&
    hasTrailerOnlyFooter(lines.slice(separatorIndex + 1))
  ) {
    return lines.slice(0, separatorIndex).join("\n").trimEnd();
  }
  const end = trailingGeneratedFooterStart(lines);
  if (end < 0) return message;
  return lines.slice(0, Math.max(end, 1)).join("\n").trimEnd();
}

/**
 * Finds where trailing GitHub generated trailer paragraphs begin.
 *
 * @remarks
 * GitHub appends its generated co-author trailer as a separate trailing
 * paragraph after the pull request body. Walking those paragraphs keeps a
 * pull request trailer block in the last parsed paragraph.
 *
 * @param lines - Message lines of the stripped message.
 *
 * @returns Index of the first generated footer line, or -1 when absent.
 *
 */
function trailingGeneratedFooterStart(lines) {
  let footerStart = -1;
  let end = lines.length;
  while (end > 0) {
    const start = lastParagraphStart(lines, end);
    if (start === end) return footerStart;
    if (!lines.slice(start, end).every(isGeneratedFooterLine)) {
      return footerStart;
    }
    footerStart = start;
    end = start - 1;
  }
  return footerStart;
}

/**
 * Finds the first line of the last non-empty paragraph before an index.
 *
 * @remarks
 * Trailing blank lines separate paragraphs in commit messages, so the result
 * marks the paragraph boundary used by footer detection.
 *
 * @param lines - Message lines of the stripped message.
 *
 * @param end - Exclusive end index to scan backwards from.
 *
 * @returns Index of the paragraph start, or the requested end index when empty.
 *
 */
function lastParagraphStart(lines, end) {
  let cursor = end;
  while (cursor > 0 && lines[cursor - 1].trim() === "") cursor -= 1;
  const paragraphEnd = cursor;
  while (cursor > 0 && lines[cursor - 1].trim() !== "") cursor -= 1;
  return cursor === paragraphEnd ? end : cursor;
}

/**
 * Reports whether one line is a GitHub generated trailer line.
 *
 * @remarks
 * GitHub appends its generated co-author trailer as its own paragraph after
 * the pull request body, so only that generated token identifies a footer.
 *
 * @param line - Message line to inspect.
 *
 * @returns Whether the line is a generated footer trailer.
 *
 */
function isGeneratedFooterLine(line) {
  const match = /^([A-Za-z][A-Za-z0-9-]*):\s+\S/.exec(line);
  return match !== null && match[1] === policy.generatedFooterToken;
}

/**
 * Runs a Git query without shell evaluation while capturing status and output.
 *
 * @remarks
 * Resolution distinguishes an absent ref (exit status 1) from an unexpected
 * Git failure so hooks and CI never turn broken history into silent success.
 *
 * @param arguments_ - Git arguments passed verbatim after the executable.
 *
 * @returns Captured process status, standard output, and standard error.
 *
 * @throws {Error} When Git cannot be spawned.
 *
 */
function runGit(arguments_) {
  const result = spawnSync("git", arguments_, {
    cwd: policy.repositoryRoot,
    encoding: "utf8",
  });
  if (result.error) {
    throw new Error(
      `Could not run git ${arguments_.join(" ")}: ${result.error.message}`,
    );
  }
  return result;
}

/**
 * Formats an unexpected Git failure with the command that produced it.
 *
 * @remarks
 * Diagnostics always include both the failing command and Git's stderr or exit
 * status so fail-closed resolution errors are actionable.
 *
 * @param result - Failed subprocess result.
 *
 * @param command - Human-readable Git command description.
 *
 * @returns Error containing the command context and original diagnostic.
 *
 */
function gitCommandFailure(result, command) {
  const diagnostic = result.stderr?.trim() || `exit ${result.status}`;
  return new Error(`${command} failed: ${diagnostic}`);
}

/**
 * Normalizes and validates the configured default branch name.
 *
 * @remarks
 * The explicit argument wins over `DEFAULT_BRANCH`, with `main` as the final
 * fallback. Invalid ref names fail loudly instead of being passed to Git.
 *
 * @param explicitDefaultBranch - Optional branch name supplied by the caller.
 *
 * @returns Safe default branch name without a `refs/heads/` prefix.
 *
 * @throws {Error} When the configured branch name is not a safe ref name.
 *
 */
function normalizeDefaultBranch(explicitDefaultBranch) {
  const candidate = [explicitDefaultBranch, process.env.DEFAULT_BRANCH].find(
    (value) => typeof value === "string" && value.trim() !== "",
  );
  if (!candidate) return "main";
  const branch = candidate.trim().replace(/^refs\/heads\//u, "");
  if (
    !branch ||
    branch.startsWith("-") ||
    branch.startsWith("/") ||
    branch.endsWith("/") ||
    branch.endsWith(".lock") ||
    branch.includes("..") ||
    /[\s~^:?*[\\]/u.test(branch)
  ) {
    throw new Error(`Invalid default branch name: ${candidate}.`);
  }
  return branch;
}

/**
 * Resolves one revision to a full commit identifier.
 *
 * @remarks
 * Missing or non-commit revisions return null; unexpected Git statuses still
 * throw so broken repositories never look like absent refs.
 *
 * @param revision - Commit SHA or ref name to verify.
 *
 * @param label - Context label used in diagnostics.
 *
 * @returns Full commit SHA, or null when the revision is absent.
 *
 * @throws {Error} When the revision is empty or Git exits unexpectedly.
 *
 */
function resolveCommitSha(revision, label) {
  if (typeof revision !== "string" || revision.trim() === "") {
    throw new Error(`${label} revision is required.`);
  }
  const spec = `${revision.trim()}^{commit}`;
  const result = runGit(["rev-parse", "--verify", "--quiet", spec]);
  if (result.status === 0 && result.stdout.trim() !== "") {
    return result.stdout.trim();
  }
  if (result.status === 0 || result.status === 1) return null;
  throw gitCommandFailure(result, `git rev-parse --verify --quiet ${spec}`);
}

/**
 * Reports whether a local or remote-tracking ref currently exists.
 *
 * @remarks
 * Exit status 1 means the ref is absent; any other non-zero status is treated
 * as an unexpected Git failure.
 *
 * @param ref - Full ref name such as `refs/remotes/origin/main`.
 *
 * @returns Whether Git resolves the ref.
 *
 * @throws {Error} When `show-ref` exits with an unexpected status.
 *
 */
function refExists(ref) {
  const result = runGit(["show-ref", "--verify", "--quiet", ref]);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  throw gitCommandFailure(result, `git show-ref --verify --quiet ${ref}`);
}

/**
 * Finds the common ancestor of two commits using Git's merge-base query.
 *
 * @remarks
 * Exit status 1 represents unrelated histories; unexpected statuses throw with
 * the exact command and Git diagnostic.
 *
 * @param first - First commit identifier or ref.
 *
 * @param second - Second commit identifier or ref.
 *
 * @returns Merge-base SHA, or null when the histories are unrelated.
 *
 * @throws {Error} When `merge-base` exits with an unexpected status.
 *
 */
function findMergeBaseCommit(first, second) {
  const result = runGit([policy.mergeBaseCommand, first, second]);
  if (result.status === 0 && result.stdout.trim() !== "") {
    return result.stdout.trim();
  }
  if (result.status === 1) return null;
  throw gitCommandFailure(
    result,
    `git ${policy.mergeBaseCommand} ${first} ${second}`,
  );
}

/**
 * Lists commits in chronological order for one revision or range.
 *
 * @remarks
 * Any `rev-list` failure throws instead of returning an empty range, so range
 * validation never silently passes after a broken history query.
 *
 * @param revisionOrRange - Single revision such as `head` or `base..head`.
 *
 * @returns Nonempty commit identifiers in oldest-first order.
 *
 * @throws {Error} When `rev-list` fails.
 *
 */
function listRangeCommits(revisionOrRange) {
  const result = runGit(["rev-list", "--reverse", revisionOrRange]);
  if (result.status !== 0) {
    throw gitCommandFailure(
      result,
      `git rev-list --reverse ${revisionOrRange}`,
    );
  }
  return result.stdout
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Builds a full-history resolution that always includes the head commit.
 *
 * @remarks
 * Explicit all-zero bases and exhausted fallbacks both validate the complete
 * reachable history, optionally recording the default-branch ref consulted.
 *
 * @param resolvedHead - Full head commit identifier.
 *
 * @param defaultBranch - Normalized default branch name.
 *
 * @param reference - Optional default-branch ref that was consulted.
 *
 * @returns Full-history resolution object.
 *
 */
function fullHistoryResolution(resolvedHead, defaultBranch, reference) {
  const commits = listRangeCommits(resolvedHead);
  return {
    base: null,
    head: resolvedHead,
    commits: commits.length > 0 ? commits : [resolvedHead],
    source: RESOLUTION_SOURCE.fullHistory,
    defaultBranch,
    ...(reference ? { reference } : {}),
  };
}

/**
 * Resolves a range whose non-zero base exists in the object database.
 *
 * @remarks
 * An empty `base..head` range validates the head commit itself rather than
 * returning a silent pass.
 *
 * @param resolvedBase - Source base commit identifier.
 *
 * @param resolvedHead - Full head commit identifier.
 *
 * @param defaultBranch - Normalized default branch name.
 *
 * @returns Range or head-commit resolution object.
 *
 */
function resolvedBaseRange(resolvedBase, resolvedHead, defaultBranch) {
  const commits = listRangeCommits(`${resolvedBase}..${resolvedHead}`);
  if (commits.length > 0) {
    return {
      base: resolvedBase,
      head: resolvedHead,
      commits,
      source: RESOLUTION_SOURCE.range,
      defaultBranch,
    };
  }
  return {
    base: resolvedBase,
    head: resolvedHead,
    commits: [resolvedHead],
    source: RESOLUTION_SOURCE.headCommit,
    defaultBranch,
  };
}

/**
 * Resolves a missing non-zero base through default-branch merge-base fallback.
 *
 * @remarks
 * The remote-tracking ref is tried before the local default branch; exhaustion
 * falls back to complete reachable history including the root commit.
 *
 * @param resolvedHead - Full head commit identifier.
 *
 * @param defaultBranch - Normalized default branch name.
 *
 * @returns Merge-base or full-history resolution object.
 *
 */
function missingBaseRange(resolvedHead, defaultBranch) {
  for (const ref of [
    `refs/remotes/origin/${defaultBranch}`,
    `refs/heads/${defaultBranch}`,
  ]) {
    if (!refExists(ref)) continue;
    const refSha = resolveCommitSha(ref, `Reference ${ref}`);
    if (!refSha) continue;
    const mergeBase = findMergeBaseCommit(refSha, resolvedHead);
    if (!mergeBase) continue;
    const commits = listRangeCommits(`${mergeBase}..${resolvedHead}`);
    if (commits.length > 0) {
      return {
        base: mergeBase,
        head: resolvedHead,
        commits,
        source: RESOLUTION_SOURCE.mergeBase,
        defaultBranch,
        reference: ref,
      };
    }
    return fullHistoryResolution(resolvedHead, defaultBranch, ref);
  }
  return fullHistoryResolution(resolvedHead, defaultBranch);
}

/**
 * Resolves a validated set of commits for a required base and head pair.
 *
 * @remarks
 * Resolution precedence is deterministic and fail-closed: an unresolvable head
 * throws; an omitted or empty base is malformed; only an explicit all-zero base
 * validates complete reachable history including the root commit; a resolvable
 * non-zero base validates `base..head`; a missing non-zero base tries the merge
 * base with `origin/<default-branch>` then local `<default-branch>` before
 * falling back to complete reachable history. An empty resolved range validates
 * the head commit itself, and unexpected Git failures throw with context.
 *
 * @param base - Required base commit SHA or ref, or an explicit all-zero SHA.
 *
 * @param head - Required head commit SHA or ref being reviewed.
 *
 * @param options - Optional resolution settings.
 *
 * @param options.defaultBranch - Explicit default branch name for fallback.
 *
 * @returns Resolved base, head, chronological commits, and resolution source.
 *
 * @throws {Error} When arguments are malformed, the head is unresolvable, or Git fails unexpectedly.
 *
 */
export function resolveCommitRange(base, head, options = {}) {
  const defaultBranch = normalizeDefaultBranch(options.defaultBranch);
  if (typeof base !== "string" || base.trim() === "") {
    throw new Error(
      "A non-empty base commit is required to resolve a commit range.",
    );
  }
  if (typeof head !== "string" || head.trim() === "") {
    throw new Error("A head commit is required to resolve a commit range.");
  }
  const resolvedHead = resolveCommitSha(head, "Head");
  if (!resolvedHead) {
    throw new Error(
      `Could not resolve head commit "${head}" with git rev-parse --verify --quiet ${head.trim()}^{commit}.`,
    );
  }
  const trimmedBase = base.trim();
  if (/^0+$/u.test(trimmedBase)) {
    return fullHistoryResolution(resolvedHead, defaultBranch);
  }
  const resolvedBase = resolveCommitSha(trimmedBase, "Base");
  if (resolvedBase) {
    return resolvedBaseRange(resolvedBase, resolvedHead, defaultBranch);
  }
  return missingBaseRange(resolvedHead, defaultBranch);
}

/**
 * Validates all commits in a base-to-head range using the committed head tree.
 *
 * @remarks
 * The function runs Commitlint for each commit and checks that its record was
 * changed in that same commit.
 *
 * @param base - Required base SHA or explicit all-zero SHA for full history.
 *
 * @param head - Required head SHA for the range.
 *
 * @param options - Optional resolution settings.
 *
 * @param options.defaultBranch - Explicit default branch name for fallback.
 *
 * @returns Findings from document and commit validation.
 *
 */
export async function validateCommitRange(base, head, options = {}) {
  const resolution = resolveCommitRange(base, head, options);
  const commits = resolution.commits;
  const changedPaths = new Map(
    commits.map((commit) => [commit, readCommitPaths(commit)]),
  );
  const includesFrontendChanges = hasFrontendChangesInRange(changedPaths);
  const files = includesFrontendChanges
    ? readTreeDocuments(resolution.head)
    : new Map();
  const findings = includesFrontendChanges
    ? validateImplementationDocuments(files)
    : [];
  const records = includesFrontendChanges ? readRecords(files, []) : new Map();
  const changelogIds = includesFrontendChanges
    ? changelogEntryIds(files.get(policy.changelog))
    : new Set();

  for (const commit of commits) {
    findings.push(
      ...validateRangeCommit(commit, { changedPaths, changelogIds, records }),
    );
  }
  return findings;
}

/**
 * Validates one commit inside a base-to-head range.
 *
 * @remarks
 * Automated dependency commits follow the narrow dependency policy instead of
 * the implementation trailer rules, while every other commit keeps the full
 * Commitlint and traceability contract.
 *
 * @param commit - Commit identifier being validated.
 *
 * @param context - Range validation context for the commit.
 *
 * @param context.changedPaths - Frontend-relative changed paths by commit.
 *
 * @param context.changelogIds - Identifiers with Unreleased changelog entries.
 *
 * @param context.records - Valid implementation records in the head snapshot.
 *
 * @returns Findings for this commit, prefixed with its short identifier.
 *
 */
function validateRangeCommit(commit, { changedPaths, changelogIds, records }) {
  const message = execFileSync("git", ["show", "-s", "--format=%B", commit], {
    cwd: policy.repositoryRoot,
    encoding: "utf8",
  });
  execFileSync("pnpm", ["exec", "commitlint"], {
    cwd: policy.workspaceRoot,
    input: message,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  for (const section of parseSquashCommitSections(message) ?? []) {
    execFileSync("pnpm", ["exec", "commitlint"], {
      cwd: policy.workspaceRoot,
      input: [section.subject, "", ...section.lines].join("\n"),
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
  }
  const changed = changedPaths.get(commit);
  if (changed.size === 0) return [];
  const commitFindings = isAutomatedDependencyMessage(message)
    ? validateAutomatedDependencyCommit({ changedPaths: [...changed], message })
    : validateCommitTraceability({
        message,
        trailers: parseTrailers(message),
        stagedPaths: changed,
        records,
        changelogIds,
      });
  return commitFindings.map((finding) => `${commit.slice(0, 12)}: ${finding}`);
}

/**
 * Lists every frontend-owned path in one committed tree.
 *
 * @remarks
 * Used when a pull request has no merge base, so every frontend path in the
 * head tree is treated as changed for traceability purposes.
 *
 * @param commit - Commit whose complete tree paths are requested.
 *
 * @returns Frontend-relative paths in Git tree order.
 *
 * @throws {Error} When Git cannot list the committed tree.
 *
 */
function listFrontendTreePaths(commit) {
  const output = execFileSync(
    "git",
    ["ls-tree", "-r", policy.changelogNameOnlyFlag, "-z", commit],
    {
      cwd: policy.repositoryRoot,
      encoding: "utf8",
    },
  );
  return output
    .split("\0")
    .filter(Boolean)
    .filter((path) => path.startsWith(policy.workspacePrefix))
    .map((path) => path.slice(policy.workspacePrefix.length));
}

/**
 * Collects frontend-relative changed paths for a pull request.
 *
 * @remarks
 * Changed paths come from the merge base of the PR base and head. An
 * unresolvable base uses the resolver's default-branch merge-base fallback, and
 * when no merge base exists at all every frontend path in the head tree is
 * treated as changed so traceability is enforced instead of skipped.
 *
 * @param resolution - Resolved commit range for the pull request.
 *
 * @returns Frontend-relative changed paths for the future squash commit.
 *
 */
function collectPullRequestFrontendPaths(resolution) {
  let comparisonBase = null;
  if (
    resolution.source === RESOLUTION_SOURCE.range ||
    resolution.source === RESOLUTION_SOURCE.headCommit
  ) {
    comparisonBase = findMergeBaseCommit(resolution.base, resolution.head);
  } else if (resolution.source === RESOLUTION_SOURCE.mergeBase) {
    comparisonBase = resolution.base;
  }
  if (!comparisonBase) return listFrontendTreePaths(resolution.head);
  const changed = execFileSync(
    "git",
    ["diff", policy.changelogNameOnlyFlag, comparisonBase, resolution.head],
    { cwd: policy.repositoryRoot, encoding: "utf8" },
  );
  return changed
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((path) => path.startsWith(policy.workspacePrefix))
    .map((path) => path.slice(policy.workspacePrefix.length));
}

/**
 * Validates a pull request title and body as its future squash commit message.
 *
 * @remarks
 * Pull requests are squashed with the pull request title and body as the
 * commit message, so Commitlint and the traceability contract run before the
 * merge. Pull requests that change no frontend path keep Conventional Commit
 * validation without requiring frontend implementation records.
 *
 * @param options - Base and head revisions plus the message file path.
 *
 * @param options.base - Pull request base commit identifier.
 *
 * @param options.head - Pull request head commit identifier.
 *
 * @param options.messagePath - File containing the pull request title and body.
 *
 * @param options.defaultBranch - Optional explicit default branch fallback.
 *
 * @returns Actionable findings for the message and the changed frontend files.
 *
 * @throws {Error} When the message file cannot be read.
 *
 */
export async function validatePullRequest({
  base,
  head,
  messagePath,
  defaultBranch,
}) {
  const message = ts.sys.readFile(resolve(process.cwd(), messagePath));
  if (message === undefined)
    throw new Error(`Could not read pull request message ${messagePath}.`);
  execFileSync("pnpm", ["exec", "commitlint"], {
    cwd: policy.workspaceRoot,
    input: message,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  const resolution = resolveCommitRange(base, head, { defaultBranch });
  const stagedPaths = new Set(collectPullRequestFrontendPaths(resolution));
  if (stagedPaths.size === 0) return [];
  const files = readTreeDocuments(resolution.head);
  const findings = validateImplementationDocuments(files);
  findings.push(
    ...validateCommitTraceability({
      message,
      trailers: parseTrailers(message),
      stagedPaths,
      records: readRecords(files, []),
      changelogIds: changelogEntryIds(files.get(policy.changelog)),
    }),
  );
  return findings;
}

/**
 * Determines whether an outgoing commit range contains frontend-owned files.
 *
 * @remarks
 * Root-only repository changes still require Conventional Commit validation,
 * but do not require frontend implementation records or changelog updates.
 *
 * @param changedPathsByCommit - Frontend-relative paths grouped by commit.
 *
 * @returns Whether at least one outgoing commit changes the frontend.
 *
 */
export function hasFrontendChangesInRange(changedPathsByCommit) {
  return [...changedPathsByCommit.values()].some((paths) => paths.size > 0);
}

/**
 * Returns frontend-relative paths changed by one commit.
 *
 * @remarks
 * Git returns repository-root paths, so the monorepo prefix is removed before
 * comparison with workspace-owned records.
 *
 * @param commit - Commit SHA to inspect.
 *
 * @returns Set of changed frontend-relative paths.
 *
 */
function readCommitPaths(commit) {
  const changed = execFileSync(
    "git",
    [
      "diff-tree",
      "--root",
      "--no-commit-id",
      policy.changelogNameOnlyFlag,
      "-r",
      commit,
    ],
    { cwd: policy.repositoryRoot, encoding: "utf8" },
  );
  return new Set(
    changed
      .split(/\r?\n/)
      .filter((path) => path.startsWith(policy.workspacePrefix))
      .map((path) => path.slice(policy.workspacePrefix.length)),
  );
}

/**
 * Parses the ref updates sent to a pre-push hook.
 *
 * @remarks
 * Malformed lines are ignored because Git's documented input has exactly four
 * whitespace-separated fields per update.
 *
 * @param input - Newline-delimited local and remote ref/SHA tuples.
 *
 * @returns Parsed ref updates.
 *
 */
export function parsePushRefUpdates(input) {
  return input
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length === 4)
    .map(([localRef, localSha, remoteRef, remoteSha]) => ({
      localRef,
      localSha,
      remoteRef,
      remoteSha,
    }));
}

/**
 * Resolves one pre-push new-branch base from its remote-tracking ref.
 *
 * @remarks
 * Returns null when the tracking ref does not exist or cannot resolve, allowing
 * the caller to try the default-branch merge-base fallback.
 *
 * @param remoteName - Remote name supplied by Git.
 *
 * @param remoteRef - Remote branch ref from the pre-push update.
 *
 * @returns Tracking commit SHA, or null when unavailable.
 *
 * @throws {Error} When Git ref lookup fails unexpectedly.
 *
 */
function resolveTrackingBase(remoteName, remoteRef) {
  const remoteBranch = remoteRef.replace(/^refs\/heads\//u, "");
  const trackingRef = `refs/remotes/${remoteName}/${remoteBranch}`;
  if (!refExists(trackingRef)) return null;
  return resolveCommitSha(trackingRef, `Reference ${trackingRef}`);
}

/**
 * Resolves a new-branch base through the default-branch merge base.
 *
 * @remarks
 * The remote-tracking default branch is tried before the local default branch;
 * unrelated histories return null so the caller can fall back to full history.
 *
 * @param defaultBranch - Normalized default branch name.
 *
 * @param resolvedLocal - Full local head commit identifier.
 *
 * @returns Merge-base SHA, or null when no merge base exists.
 *
 * @throws {Error} When a ref lookup fails unexpectedly.
 *
 */
function defaultBranchMergeBase(defaultBranch, resolvedLocal) {
  for (const ref of [
    `refs/remotes/origin/${defaultBranch}`,
    `refs/heads/${defaultBranch}`,
  ]) {
    if (!refExists(ref)) continue;
    const refSha = resolveCommitSha(ref, `Reference ${ref}`);
    if (!refSha) continue;
    const mergeBase = findMergeBaseCommit(refSha, resolvedLocal);
    if (mergeBase) return mergeBase;
  }
  return null;
}

/**
 * Resolves the base SHA for one pre-push ref update.
 *
 * @remarks
 * Existing remote tips are used directly. New branches resolve their
 * remote-tracking ref, then the merge base with the default-branch remote or
 * local ref, and finally fall back to the all-zero SHA so the shared resolver
 * validates complete reachable history.
 *
 * @param update - Parsed local-to-remote ref update.
 *
 * @param remoteName - Remote name supplied by Git.
 *
 * @param options - Optional resolution settings.
 *
 * @param options.defaultBranch - Explicit default branch fallback.
 *
 * @returns Base revision for the shared commit-range resolver.
 *
 * @throws {Error} When the default branch, head, or Git lookup fails.
 *
 */
function resolvePushBase(update, remoteName, options = {}) {
  if (!/^0+$/u.test(update.remoteSha)) return update.remoteSha;
  const trackingSha = resolveTrackingBase(remoteName, update.remoteRef);
  if (trackingSha) return trackingSha;
  const defaultBranch = normalizeDefaultBranch(options.defaultBranch);
  const resolvedLocal = resolveCommitSha(update.localSha, "Head");
  if (!resolvedLocal) {
    throw new Error(
      `Could not resolve head commit "${update.localSha}" with git rev-parse --verify --quiet ${update.localSha}^{commit}.`,
    );
  }
  return defaultBranchMergeBase(defaultBranch, resolvedLocal) ?? policy.zeroSha;
}

/**
 * Validates the outgoing commit range for each push ref update.
 *
 * @remarks
 * Branch deletions are skipped because no commits are sent. New branches
 * resolve a tracking ref, then the merge base with the default branch, then the
 * all-zero base that validates complete reachable history including the root.
 *
 * @param input - Git pre-push stdin.
 *
 * @param remoteName - Remote name passed by Git to the hook.
 *
 * @param options - Optional resolution settings.
 *
 * @param options.defaultBranch - Explicit default branch fallback.
 *
 * @returns Findings for every outgoing commit range.
 *
 */
export async function validatePushUpdates(input, remoteName, options = {}) {
  if (typeof remoteName !== "string" || remoteName.trim() === "") {
    throw new Error("A remote name is required to validate push updates.");
  }
  const findings = [];
  for (const update of parsePushRefUpdates(input)) {
    if (/^0+$/u.test(update.localSha)) continue;
    const base = resolvePushBase(update, remoteName, options);
    findings.push(
      ...(await validateCommitRange(base, update.localSha, options)),
    );
  }
  return findings;
}

/**
 * Creates a planned record and matching categorized changelog entry.
 *
 * @remarks
 * The caller supplies the title and summary; the generator does not invent
 * project motivation, implementation details, or validation results.
 *
 * @param options - User-supplied record title, area, type, category, and summary.
 *
 * @returns Resolves after creating the record and updating the changelog.
 *
 * @throws {Error} When required options are invalid or a file would be overwritten.
 *
 */
async function createRecord(options) {
  validateDraftOptions(options);
  const paths = globSync(`${policy.recordDirectory}/*.md`, {
    cwd: policy.workspaceRoot,
  });
  const identifier = nextIdentifier(paths);
  const template = readWorkspaceFile(
    join(policy.recordDirectory, policy.templateFilename),
  );
  const changelog = readWorkspaceFile(policy.changelog);
  const draft = createDraft(identifier, options, template);
  const updated = insertChangelogEntry(
    changelog,
    options.category,
    draft.entry,
  );
  const recordFile = resolve(policy.workspaceRoot, draft.path);
  if (ts.sys.fileExists(recordFile))
    throw new Error(`Refusing to overwrite ${draft.path}.`);
  ts.sys.writeFile(recordFile, draft.content);
  if (ts.sys.readFile(recordFile) !== draft.content) {
    throw new Error(`Could not verify implementation record ${draft.path}.`);
  }
  const changelogPath = join(policy.workspaceRoot, policy.changelog);
  ts.sys.writeFile(changelogPath, updated);
  if (ts.sys.readFile(changelogPath) !== updated) {
    throw new Error(`Could not verify ${policy.changelog}.`);
  }
  process.stdout.write(`${identifier}: ${draft.path}\n`);
}

/**
 * Validates the user-controlled fields required for a new record.
 *
 * @remarks
 * The title and summary remain prose; only the area and enumerated fields use
 * structural constraints.
 *
 * @param options - Values parsed from the command line.
 *
 * @returns No value when valid.
 *
 * @throws {Error} When a required value or supported category is invalid.
 *
 */
function validateDraftOptions(options) {
  const { title, area, type, category, summary } = options;
  if (
    ![title, area, type, category, summary].every(
      (value) => typeof value === "string" && value.trim(),
    )
  ) {
    throw new Error(
      "Usage: implementation:new --title TITLE --area AREA --type TYPE --category CATEGORY --summary SUMMARY",
    );
  }
  if (!isKebabSlug(area))
    throw new Error(
      "Implementation area must be a lowercase architectural slug.",
    );
  if (!policy.types.has(type))
    throw new Error(`Unsupported implementation type: ${type}`);
  if (!policy.categories.has(category))
    throw new Error(`Unsupported changelog category: ${category}`);
  if (!toSlug(title))
    throw new Error("Title must include at least one ASCII letter or digit.");
}

/**
 * Allocates one higher than the largest valid record filename prefix.
 *
 * @remarks
 * Existing record numbers are never renumbered or reused.
 *
 * @param paths - Markdown paths returned by the canonical records glob.
 *
 * @returns Next repository-local identifier.
 *
 */
function nextIdentifier(paths) {
  const numbers = paths
    .map((path) => path.split("/").at(-1)?.slice(0, 3) ?? "")
    .filter((prefix) => /^\d{3}$/.test(prefix))
    .map(Number);
  const next = Math.max(0, ...numbers) + 1;
  return `IMP-${String(next).padStart(3, "0")}`;
}

/**
 * Builds a record document and its relative changelog entry from the template.
 *
 * @remarks
 * Template placeholders remain only in the planned document sections; no
 * completion or test result is generated.
 *
 * @param identifier - Allocated record ID.
 *
 * @param options - Validated record metadata and user-authored summary.
 *
 * @param template - Canonical template Markdown.
 *
 * @returns Record path, populated document, and categorized changelog entry.
 *
 */
function createDraft(identifier, options, template) {
  const title = options.title.trim();
  const filename = `${identifier.slice(4)}-${toSlug(title)}.md`;
  const path = `${policy.recordDirectory}/${filename}`;
  const content = template
    .replaceAll("IMP-000", identifier)
    .replaceAll("<descriptive title>", title)
    .replaceAll("<architectural area>", options.area)
    .replaceAll(
      "<feature|fix|refactor|performance|documentation|dependency|tooling|governance>",
      options.type,
    )
    .replaceAll("YYYY-MM-DD", new Date().toISOString().slice(0, 10));
  const entry = `- [${identifier} — ${title}](${path}): Planned: ${options.summary.trim()}`;
  return { path, content, entry };
}

/**
 * Inserts one planning entry under its Keep a Changelog category.
 *
 * @remarks
 * The existing changelog is preserved and only the active Unreleased section
 * is modified.
 *
 * @param changelog - Existing frontend changelog.
 *
 * @param category - Standard changelog category.
 *
 * @param entry - Record-linked planning entry.
 *
 * @returns Updated changelog.
 *
 * @throws {Error} When the Unreleased section is absent.
 *
 */
function insertChangelogEntry(changelog, category, entry) {
  const lines = changelog.split(/\r?\n/);
  const insertion = findCategoryInsertionPoint(lines, category);
  if (insertion.categoryIndex < 0) {
    lines.splice(insertion.index, 0, "", `### ${category}`, "", entry);
  } else {
    lines.splice(insertion.index, 0, "", entry);
  }
  return `${lines.join("\n").replace(/\n+$/, "")}\n`;
}

/**
 * Finds where a new implementation entry belongs within Unreleased.
 *
 * @remarks
 * Existing categories receive entries after their heading; absent categories
 * are inserted at the beginning of the Unreleased section.
 *
 * @param lines - Changelog lines.
 *
 * @param category - Destination release category.
 *
 * @returns Insertion index and matching category index, if present.
 *
 * @throws {Error} When the Unreleased section is absent.
 *
 */
function findCategoryInsertionPoint(lines, category) {
  const start = lines.indexOf(policy.unreleasedHeading);
  if (start < 0)
    throw new Error(
      `${policy.changelog} must contain ${policy.unreleasedHeading}.`,
    );
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  const sectionEnd = end < 0 ? lines.length : end;
  const categoryIndex = lines.findIndex(
    (line, index) =>
      index > start && index < sectionEnd && line === `### ${category}`,
  );
  return {
    index: categoryIndex < 0 ? start + 1 : categoryIndex + 1,
    categoryIndex,
  };
}

/**
 * Reads a required frontend file through TypeScript's filesystem abstraction.
 *
 * @remarks
 * This helper reports missing files explicitly and prevents silent fallbacks.
 *
 * @param filePath - Workspace-relative path to read.
 *
 * @returns Complete file content.
 *
 * @throws {Error} When the required file cannot be read.
 *
 */
function readWorkspaceFile(filePath) {
  const content = ts.sys.readFile(resolve(policy.workspaceRoot, filePath));
  if (content === undefined)
    throw new Error(`Could not read required file ${filePath}.`);
  return content;
}

/**
 * Parses named command options without evaluating shell expressions.
 *
 * @remarks
 * Each `--key` must be followed by exactly one value.
 *
 * @param args - Command arguments after the subcommand.
 *
 * @returns Options keyed by their lowercase flag names.
 *
 * @throws {Error} When an option is malformed.
 *
 */
function parseOptions(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 2) {
    if (!args[index]?.startsWith("--") || !args[index + 1]) {
      throw new Error(`Expected a value after ${args[index] ?? "option"}.`);
    }
    options[args[index].slice(2)] = args[index + 1];
  }
  return options;
}

/**
 * Normalizes a YAML date into an ISO calendar date.
 *
 * @remarks
 * Round-tripping prevents values such as February 31 from being accepted.
 *
 * @param value - Parsed YAML date value.
 *
 * @returns ISO date string, or undefined for invalid input.
 *
 */
function toCalendarDate(value) {
  const text = value instanceof Date ? value.toISOString().slice(0, 10) : value;
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text))
    return undefined;
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== text)
    return undefined;
  return text;
}

/**
 * Checks a lowercase kebab-case architectural slug without nested quantifiers.
 *
 * @remarks
 * The function rejects empty, repeated, leading, and trailing separators.
 *
 * @param value - Candidate area or filename slug.
 *
 * @returns Whether the value is a valid kebab-case slug.
 *
 */
function isKebabSlug(value) {
  return (
    typeof value === "string" &&
    /^[a-z0-9-]+$/.test(value) &&
    !value.startsWith("-") &&
    !value.endsWith("-") &&
    !value.includes("--")
  );
}

/**
 * Converts a user-authored title into a filesystem-safe descriptive slug.
 *
 * @remarks
 * The generated filename contains only lowercase ASCII letters, digits, and
 * single hyphen separators.
 *
 * @param title - Implementation title.
 *
 * @returns Kebab-case title slug.
 *
 */
function toSlug(title) {
  return title
    .normalize("NFKD")
    .replaceAll(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

/**
 * Prints findings and sets a failing process status when validation fails.
 *
 * @remarks
 * All diagnostics go to stderr so CI logs preserve a clear distinction between
 * success and actionable failures.
 *
 * @param findings - Governance diagnostics.
 *
 * @returns No value.
 *
 */
function report(findings) {
  if (findings.length) {
    for (const finding of findings) process.stderr.write(`- ${finding}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write("Implementation traceability checks passed.\n");
}

/**
 * Runs one governance command requested by pnpm, Husky, or GitHub Actions.
 *
 * @remarks
 * Static validation reads the worktree; staged and commit checks read Git
 * objects so unstaged files cannot be mistaken for committed content.
 *
 * @param arguments_ - Command-line arguments, defaulting to the process arguments.
 *
 * @returns Resolves when the command succeeds.
 *
 * @throws {Error} When required arguments, files, Git operations, or validation fail.
 *
 */
export async function main(arguments_ = process.argv.slice(2)) {
  const [command, ...rawArguments] = arguments_;
  const args = rawArguments[0] === "--" ? rawArguments.slice(1) : rawArguments;
  switch (command) {
    case "validate":
      return validateCommand(args);
    case "commit":
      return validateCommitMessageFile(args);
    case "range":
      return validateRangeCommand(args);
    case "pr":
      return validatePullRequestCommand(args);
    case "push-range":
      return validatePushRangeCommand(args);
    case "new":
      return createRecord(parseOptions(args));
    default:
      throw new Error(
        "Commands: validate [--staged], commit <message-file>, range <base> <head>, pr <base> <head> <message-file>, push-range <remote>, new --title ...",
      );
  }
}

/**
 * Runs worktree or staged-snapshot validation.
 *
 * @remarks
 * Staged mode requires an actual frontend change to prevent empty commits from
 * passing as traceable work.
 *
 * @param args - Validation command arguments.
 *
 * @returns No value; reports findings and sets the process exit status.
 *
 */
function validateCommand(args) {
  const staged = args.includes("--staged");
  const snapshot = staged
    ? readStagedDocuments()
    : { files: readWorktreeDocuments() };
  const findings = validateImplementationDocuments(snapshot.files);
  if (staged && snapshot.stagedPaths.size === 0)
    findings.push("No frontend changes are staged.");
  report(findings);
}

/**
 * Validates a commit range using its base and head object identifiers.
 *
 * @remarks
 * The range validator reads commit snapshots from Git without changing the index.
 *
 * @param args - Base and head commit identifiers.
 *
 * @returns Resolves after reporting traceability findings.
 *
 * @throws {Error} When either commit identifier is missing.
 *
 */
async function validateRangeCommand(args) {
  if (
    args.length !== 2 ||
    args.some(
      (argument) => typeof argument !== "string" || argument.trim() === "",
    )
  )
    throw new Error(
      "Usage: implementation:validate range <base-sha> <head-sha>",
    );
  report(await validateCommitRange(args[0], args[1]));
}

/**
 * Validates branch updates read from Git's pre-push protocol.
 *
 * @remarks
 * The remote name is required to compare local commits against the matching
 * remote-tracking history.
 *
 * @param args - Push-range command arguments.
 *
 * @returns Resolves after reporting traceability findings.
 *
 * @throws {Error} When a remote name is missing.
 *
 */
async function validatePushRangeCommand(args) {
  if (args.length !== 1 || args[0].trim() === "")
    throw new Error("Usage: implementation:validate push-range <remote-name>");
  report(await validatePushUpdates(readFileSync(0, "utf8"), args[0]));
}

/**
 * Validates a pull request message from the pull request workflow.
 *
 * @remarks
 * The base and head revisions bound which changed paths satisfy the record
 * requirement, so the check mirrors the eventual squash commit.
 *
 * @param args - Base revision, head revision, and message file path.
 *
 * @returns Resolves after reporting traceability findings.
 *
 * @throws {Error} When an argument is missing.
 *
 */
async function validatePullRequestCommand(args) {
  if (
    args.length !== 3 ||
    args.some(
      (argument) => typeof argument !== "string" || argument.trim() === "",
    )
  )
    throw new Error(
      "Usage: implementation:pr <base-sha> <head-sha> <message-file>",
    );
  report(
    await validatePullRequest({
      base: args[0],
      head: args[1],
      messagePath: args[2],
    }),
  );
}

/**
 * Validates the commit message file against staged governance documents.
 *
 * @remarks
 * The message path is resolved from the caller's current directory; the hook
 * passes an absolute path after changing into the frontend workspace.
 *
 * @param args - Hook arguments containing the message-file path.
 *
 * @returns No value; reports validation findings.
 *
 * @throws {Error} When the message file or Git index cannot be read.
 *
 */
async function validateCommitMessageFile(args) {
  const messagePath = args.find((argument) => !argument.startsWith("--"));
  if (!messagePath)
    throw new Error("Usage: implementation:commit <message-file>");
  const message = ts.sys.readFile(resolve(process.cwd(), messagePath));
  if (message === undefined)
    throw new Error(`Could not read commit message ${messagePath}.`);
  const snapshot = readStagedDocuments();
  const findings = validateImplementationDocuments(snapshot.files);
  findings.push(
    ...validateCommitTraceability({
      message,
      trailers: parseTrailers(message),
      stagedPaths: snapshot.stagedPaths,
      records: readRecords(snapshot.files, []),
    }),
  );
  return report(findings);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
