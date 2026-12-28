import { execFileSync, spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { resolve } from "node:path";

import ts from "typescript";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  changelogEntryIds,
  hasFrontendChangesInRange,
  isAutomatedDependencyMessage,
  validateAutomatedDependencyCommit,
  implementationReferences,
  main,
  parsePushRefUpdates,
  parseIndexEntries,
  parseSquashCommitSections,
  stripGeneratedFooter,
  resolveCommitRange,
  validateCommitTraceability,
  validateCommitRange,
  validateImplementationDocuments,
  validatePullRequest,
  validatePushUpdates,
} from "#scripts/governance/validate-implementation-records.mjs";

vi.mock("node:child_process", () => ({
  execFileSync: vi.fn(),
  spawnSync: vi.fn(),
}));

vi.mock("node:fs", async (importOriginal) => ({
  ...(await importOriginal()),
  globSync: vi.fn(),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.useRealTimers();
});

/**
 * Keep a Changelog category used by the changelog snapshots.
 *
 * @remarks
 * Records must carry an Unreleased changelog entry inside a real category.
 *
 */
const changelogCategory = "### Changed";

/**
 * Trailer text for the second implementation record in multi-reference cases.
 *
 * @remarks
 * Shared so positive and negative cases reference the same identifier.
 *
 */
const secondImplementationTrailer = "Implementation: IMP-002";

/**
 * Heading for a released changelog section in the test snapshots.
 *
 * @remarks
 * Released entries must stay outside the active Unreleased validation set.
 *
 */
const releasedHeading = "## [0.1.0]";

/**
 * Commit message file name used by the hook and pull request command tests.
 *
 * @remarks
 * Both commands resolve the message path from the caller directory.
 *
 */
const messageFile = "message.txt";

/**
 * Git command name used by push-base and pull request range resolution.
 *
 * @remarks
 * Shared so both resolution paths are asserted against the same command.
 *
 */
const mergeBaseCommand = "merge-base";

/**
 * Finding text for a commit message without any implementation reference.
 *
 * @remarks
 * Shared by the ordinary and pull request message cases.
 *
 */
const missingImplementationFinding =
  "Commit message requires at least one Implementation: IMP-### trailer.";

/**
 * Holds stable paths and delimiters used by the governance fixtures.
 *
 * @remarks
 * Shared fixture values keep the record and changelog snapshots aligned.
 *
 */
const fixture = {
  recordPath: "docs/implementation-plan/001-traceability-governance.md",
  recordId: "IMP-001",
  title: "Traceability governance",
  repository: "nexsignvault/frontend",
  changelogPath: "CHANGELOG.md",
  unreleasedHeading: "## [Unreleased]",
  plannedSummary: "Planned frontend governance.",
  commitBranch: "refs/heads/topic",
  blank: "",
  delimiter: "---",
  updated: "updated: 2026-12-23",
  completed: "completed: null",
  related: "related_implementations: []",
  changelogHeading: "# Changelog",
  missingTrailer: "Implementation: IMP-999",
  area: "area: governance",
  type: "type: governance",
  created: "created: 2026-12-23",
  issues: "related_issues: []",
  pullRequests: "related_pull_requests: []",
  breaking: "breaking_change: false",
  changelogPrefix: "# Changelog\n\n## [Unreleased]\n",
  recordPathPrefix: "docs/implementation-plan/other.md",
  implementationTrailer: "Implementation: IMP-001",
  missingEntry: "requires exactly one Unreleased entry",
  missingTitle: "Expected a value after --title",
  success: "Implementation traceability checks passed.\n",
  commitMessage:
    "chore: update\n\nExplain the change.\n\nImplementation: IMP-001\n",
  interpretTrailers: "interpret-trailers",
  newBranch: "refs/heads/topic local refs/heads/topic 0000",
};

/**
 * Stable commit identifiers, refs, and diagnostics for range-resolution tests.
 *
 * @remarks
 * Shared literals keep the mocked Git harnesses consistent with the assertions
 * and avoid repeating identifiers across scenarios.
 *
 */
const gitRangeFixture = {
  originMainRef: "refs/remotes/origin/main",
  upstreamTrackingRef: "refs/remotes/upstream/topic",
  pushRangeCommand: "push-range",
  headSha: "head-sha",
  rootSha: "root-sha",
  baseSha: "base-sha",
  mainSha: "main-sha",
  oldBase: "old-base",
  trackingSha: "tracking-sha",
  localSha: "local-sha",
  commonSha: "common-sha",
  fullHistory: "full-history",
  range: "range",
  headCommit: "head-commit",
  repositoryUnavailable: "repository unavailable",
  rangeDiagnostic: "range <base-sha> <head-sha>",
  prDiagnostic: "pr <base-sha> <head-sha> <message-file>",
  pushRangeDiagnostic: "push-range <remote-name>",
};

/**
 * Shared evidence headings used by lifecycle-state tests.
 *
 * @remarks
 * Keeping the literals here prevents repeated fixture text across tests.
 *
 */
const lifecycleEvidence = {
  testHeading: "## 29. Section 29",
  testReplacement: "## 29. Actual Unit Test Results\n\nAll tests passed.",
  qualityHeading: "## 30. Section 30",
  qualityReplacement: "## 30. Quality Gate Results\n\npnpm quality exit 0.",
  outcomeHeading: "## 38. Section 38",
  awaitingOutcome: "## 38. Final Outcome\n\nAwaiting delivery.",
};

/**
 * Adds completed local-test and quality evidence to a snapshot record.
 *
 * @remarks
 * Used only by lifecycle-state acceptance and sequencing tests.
 *
 * @param snapshot - Repository document snapshot to update.
 *
 * @returns The updated snapshot.
 *
 */
function addLocalEvidence(snapshot) {
  const record = snapshot
    .get(fixture.recordPath)
    .replace(lifecycleEvidence.testHeading, lifecycleEvidence.testReplacement)
    .replace(
      lifecycleEvidence.qualityHeading,
      lifecycleEvidence.qualityReplacement,
    )
    .replace(
      lifecycleEvidence.outcomeHeading,
      lifecycleEvidence.awaitingOutcome,
    );
  snapshot.set(fixture.recordPath, record);
  return snapshot;
}

/**
 * Builds a numbered record fixture with a selected lifecycle status.
 *
 * @remarks
 * The body includes all required section headings so each test can isolate one
 * validator behavior without relying on unrelated prose.
 *
 * @param status - Lifecycle status written to frontmatter.
 *
 * @returns Complete record Markdown.
 *
 */
function recordContent(status = "IN_PROGRESS") {
  const sections = Array.from(
    { length: 38 },
    (_, index) => `## ${index + 1}. Section ${index + 1}`,
  );
  return [
    fixture.delimiter,
    `id: ${fixture.recordId}`,
    `title: ${fixture.title}`,
    `repository: ${fixture.repository}`,
    fixture.area,
    fixture.type,
    `status: ${status}`,
    fixture.created,
    fixture.updated,
    fixture.completed,
    fixture.related,
    fixture.issues,
    fixture.pullRequests,
    "related_decisions: []",
    fixture.breaking,
    "affected_versions: []",
    fixture.delimiter,
    fixture.blank,
    `# ${fixture.recordId} — ${fixture.title}`,
    fixture.blank,
    ...sections,
    fixture.blank,
  ].join("\n");
}

/**
 * Creates a valid selected frontend snapshot with one record and one entry.
 *
 * @remarks
 * The summary can be changed to model a false delivery claim for planned work.
 *
 * @param options - Optional status and summary overrides.
 *
 * @returns Frontend-relative document paths and contents.
 *
 */
function validSnapshot(options = {}) {
  const status = options.status ?? "IN_PROGRESS";
  const summary =
    options.summary ??
    (status === "PLANNED"
      ? fixture.plannedSummary
      : "Added frontend governance.");
  const changelog = [
    fixture.changelogHeading,
    fixture.blank,
    fixture.unreleasedHeading,
    fixture.blank,
    changelogCategory,
    fixture.blank,
    `- [${fixture.recordId} — ${fixture.title}](${fixture.recordPath}): ${summary}`,
    fixture.blank,
  ].join("\n");
  return new Map([
    [fixture.changelogPath, changelog],
    [fixture.recordPath, recordContent(status)],
  ]);
}

/**
 * Adds observed test, quality, review, merge and post-merge evidence to a record.
 *
 * @remarks
 * Completion evidence is applied to the selected record snapshot.
 *
 * @param snapshot - Existing implementation snapshot.
 *
 * @param recordPath - Selected record path to update.
 *
 * @returns The updated snapshot.
 *
 */
function addCompletionEvidence(snapshot, recordPath = fixture.recordPath) {
  const record = snapshot
    .get(recordPath)
    .replace(fixture.completed, "completed: 2026-12-24")
    .replace(
      fixture.pullRequests,
      'related_pull_requests: ["https://github.com/example/repo/pull/123"]',
    )
    .replace(lifecycleEvidence.testHeading, lifecycleEvidence.testReplacement)
    .replace(
      lifecycleEvidence.qualityHeading,
      lifecycleEvidence.qualityReplacement,
    )
    .replace(
      lifecycleEvidence.outcomeHeading,
      "## 38. Final Outcome\n\nPR #123 independently reviewed and merged to main; post-merge checks passed.",
    );
  snapshot.set(recordPath, record);
  return snapshot;
}

/**
 * Adds a second numbered record to a frontend validation snapshot.
 *
 * @remarks
 * Remediation metadata is inserted only in the test fixture frontmatter.
 *
 * @param snapshot - Existing frontend snapshot.
 *
 * @param options - Identifier, status, title, and optional remediation metadata.
 *
 * @param options.id - IMP-### identifier for the added record.
 *
 * @param options.status - Lifecycle status for the added record.
 *
 * @param options.title - Title for the added record.
 *
 * @param options.remediationOf - Optional remediation targets.
 *
 * @param options.remediationReason - Optional remediation justification.
 *
 * @returns The updated snapshot.
 *
 */
function addLaterRecord(snapshot, options) {
  const title = options.title ?? "Second record";
  const path = `docs/implementation-plan/${options.id.slice(4)}-second.md`;
  const lines = recordContent(options.status)
    .replaceAll(fixture.recordId, options.id)
    .replaceAll(fixture.title, title)
    .split("\n");
  const metadata = [];
  if (options.remediationOf !== undefined) {
    metadata.push(`remediation_of: [${options.remediationOf.join(", ")}]`);
  }
  if (options.remediationReason !== undefined) {
    metadata.push(
      `remediation_reason: ${JSON.stringify(options.remediationReason)}`,
    );
  }
  const insertion = lines.indexOf(fixture.breaking);
  if (metadata.length > 0 && insertion >= 0) {
    lines.splice(insertion, 0, ...metadata);
  }
  snapshot.set(path, lines.join("\n"));
  snapshot.set(
    fixture.changelogPath,
    snapshot
      .get(fixture.changelogPath)
      .replace(
        `${changelogCategory}\n\n`,
        `${changelogCategory}\n\n- [${options.id} — ${title}](${path}): Added second work.\n`,
      ),
  );
  return snapshot;
}

describe("implementation document validation", () => {
  it("accepts a complete record with one linked changelog entry", () => {
    expect(validateImplementationDocuments(validSnapshot())).toEqual([]);
  });

  it("accepts locally validated and awaiting-delivery records with evidence", () => {
    for (const status of ["LOCALLY_VALIDATED", "AWAITING_DELIVERY"]) {
      const snapshot = addLocalEvidence(validSnapshot({ status }));
      expect(validateImplementationDocuments(snapshot)).toEqual([]);
    }
  });

  it("requires local validation evidence for locally validated and awaiting-delivery states", () => {
    for (const status of ["LOCALLY_VALIDATED", "AWAITING_DELIVERY"]) {
      const findings = validateImplementationDocuments(
        validSnapshot({ status }),
      ).join("\n");
      expect(findings).toContain(
        `${status} requires completed Actual Unit Test Results evidence`,
      );
      expect(findings).toContain(
        `${status} requires completed Quality Gate Results evidence`,
      );
    }
  });

  it("requires blocker and resolution details for blocked records", () => {
    const findings = validateImplementationDocuments(
      validSnapshot({ status: "BLOCKED" }),
    ).join("\n");
    expect(findings).toContain("BLOCKED records must state the blocker");
    expect(findings).toContain(
      "BLOCKED records must state the required resolution action",
    );
  });

  it("accepts completion only with local and observed delivery evidence", () => {
    const snapshot = addCompletionEvidence(
      validSnapshot({ status: "COMPLETED" }),
    );
    expect(validateImplementationDocuments(snapshot)).toEqual([]);
  });

  it("rejects status-only completion without PR, review, merge or post-merge evidence", () => {
    const findings = validateImplementationDocuments(
      validSnapshot({ status: "COMPLETED" }),
    ).join("\n");
    expect(findings).toContain(
      "COMPLETED requires completed Actual Unit Test Results evidence",
    );
    expect(findings).toContain(
      "COMPLETED requires completed Quality Gate Results evidence",
    );
    expect(findings).toContain(
      "COMPLETED requires at least one related pull request",
    );
    expect(findings).toContain(
      "COMPLETED requires independent review evidence",
    );
    expect(findings).toContain("COMPLETED requires merge evidence");
    expect(findings).toContain(
      "COMPLETED requires post-merge validation evidence",
    );
  });

  it("rejects planned work whose changelog summary implies delivery", () => {
    const findings = validateImplementationDocuments(
      validSnapshot({ status: "PLANNED", summary: "Adds the commit checks." }),
    );

    expect(findings.join("\n")).toContain("must be identified as planned");
  });

  it("preserves primary and wrapped text in planned changelog summaries", () => {
    const snapshot = validSnapshot({ status: "PLANNED" });
    const changelog = snapshot.get(fixture.changelogPath);
    snapshot.set(
      fixture.changelogPath,
      changelog.replace(
        fixture.plannedSummary,
        `${fixture.plannedSummary}\n  Hook and CI checks are validated independently.`,
      ),
    );

    expect(validateImplementationDocuments(snapshot)).toEqual([]);
  });

  it("reports missing sections and broken record links", () => {
    const snapshot = validSnapshot();
    snapshot.set(
      fixture.recordPath,
      recordContent().replace(lifecycleEvidence.outcomeHeading, "## Outcome"),
    );
    snapshot.set(
      fixture.changelogPath,
      snapshot
        .get(fixture.changelogPath)
        .replace(fixture.recordPath, "docs/implementation-plan/002-missing.md"),
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("missing required section");
    expect(findings).toContain("link does not resolve");
  });

  it("detects duplicate repository-local identifiers", () => {
    const snapshot = validSnapshot();
    snapshot.set(
      "docs/implementation-plan/001-another-name.md",
      recordContent(),
    );

    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      "duplicate implementation identifier",
    );
  });

  it.each([
    ["missing", "no frontmatter", "YAML frontmatter is required"],
    ["non-mapping", "---\n- item\n---\nbody", "frontmatter must be a mapping"],
    ["invalid YAML", "---\nid: [broken\n---\nbody", "invalid YAML frontmatter"],
  ])("reports %s record frontmatter", (_label, content, diagnostic) => {
    const snapshot = validSnapshot();
    snapshot.set(fixture.recordPath, content);
    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      diagnostic,
    );
  });

  it("validates lifecycle dates and completed record placeholders", () => {
    const snapshot = validSnapshot({ status: "COMPLETED" });
    snapshot.set(
      fixture.recordPath,
      recordContent("COMPLETED")
        .replace(fixture.updated, "updated: 2026-12-22")
        .replace(fixture.completed, "completed: 2026-12-21")
        .replace("## 1. Section 1", "## 1. Section 1\nTODO"),
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("updated cannot precede created");
    expect(findings).toContain("completed cannot precede created");
    expect(findings).toContain(
      "completed records cannot retain template placeholders",
    );
    snapshot.set(fixture.recordPath, recordContent("COMPLETED"));
    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      "completed records require a completion date",
    );
    snapshot.set(
      fixture.recordPath,
      recordContent().replace(fixture.completed, "completed: 2026-02-30"),
    );
    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      "completed must be null or a real YYYY-MM-DD date",
    );
  });

  it("checks local and qualified related implementation references", () => {
    const snapshot = validSnapshot();
    snapshot.set(
      fixture.recordPath,
      recordContent().replace(
        fixture.related,
        "related_implementations: [IMP-999, 'nexsignvault/frontend:IMP-998', 'other:IMP-001', 'nex-ui:IMP-002']",
      ),
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("related implementation IMP-999 does not exist");
    expect(findings).toContain(
      "related implementation nexsignvault/frontend:IMP-998 does not exist",
    );
    expect(findings).toContain(
      "invalid related implementation reference other:IMP-001",
    );
    expect(findings).not.toContain("nex-ui:IMP-002");
  });

  it("rejects duplicate changelog entries and links escaping the workspace", () => {
    const snapshot = validSnapshot();
    const entry = `- [${fixture.recordId} — ${fixture.title}](../outside.md): Added governance.`;
    snapshot.set(
      fixture.changelogPath,
      `${fixture.changelogPrefix}\n### Changed\n${entry}\n${entry}\n`,
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("link must stay within the frontend");
    expect(findings).toContain("appears more than once in Unreleased");
    expect(findings).toContain(fixture.missingEntry);
  });

  it("requires a changelog and its Unreleased section", () => {
    const snapshot = validSnapshot();
    snapshot.delete(fixture.changelogPath);
    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      "CHANGELOG.md is missing",
    );
    snapshot.set(fixture.changelogPath, `${fixture.changelogHeading}\n`);
    expect(validateImplementationDocuments(snapshot).join("\n")).toContain(
      "must contain a ## [Unreleased] section",
    );
  });

  it("reports independent invalid record fields and completion-state conflicts", () => {
    const snapshot = validSnapshot();
    snapshot.set(
      fixture.recordPath,
      recordContent()
        .replace("title: Traceability governance", 'title: ""')
        .replace("repository: nexsignvault/frontend", "repository: elsewhere")
        .replace(fixture.area, "area: Bad_Area")
        .replace(fixture.type, "type: unknown")
        .replace("status: IN_PROGRESS", "status: unknown")
        .replace(fixture.created, "created: 2026-02-30")
        .replace(fixture.completed, "completed: 2026-12-23")
        .replace(fixture.issues, "related_issues: [123]")
        .replace(fixture.breaking, "breaking_change: no"),
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    for (const diagnostic of [
      "title must be a nonempty string",
      "repository must be nexsignvault/frontend",
      "area must be a lowercase architectural slug",
      "unsupported implementation type",
      "unsupported lifecycle status",
      "created must be a real YYYY-MM-DD date",
      "completion date is only valid for COMPLETED records",
      "related_issues must be an array of strings",
      "breaking_change must be boolean",
      "first-level heading must match",
    ]) {
      expect(findings).toContain(diagnostic);
    }
  });

  it.each(["CANCELLED", "SUPERSEDED"])(
    "does not require unreleased changelog entries for %s records",
    (status) => {
      const snapshot = validSnapshot({ status });
      snapshot.set(fixture.changelogPath, fixture.changelogPrefix);
      expect(validateImplementationDocuments(snapshot)).toEqual([]);
    },
  );

  it("ignores released and ordinary bullets but reports malformed active entries", () => {
    const snapshot = validSnapshot();
    snapshot.set(
      fixture.changelogPath,
      `${fixture.changelogPrefix}\n### Unknown\n` +
        "- Ordinary change.\n- [IMP-001 malformed entry\n\n" +
        "## [1.0.0]\n\n### Changed\n- [IMP-999 — Old](missing.md): Old.\n",
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("unsupported category Unknown");
    expect(findings).toContain("malformed implementation entry");
    expect(findings).toContain(fixture.missingEntry);
    expect(findings).not.toContain("IMP-999");
  });

  it("checks category, title, summary and record identity for changelog links", () => {
    const snapshot = validSnapshot();
    snapshot.set(fixture.recordPathPrefix, "unrelated");
    snapshot.set(
      fixture.changelogPath,
      `${fixture.changelogPrefix}\n` +
        `- [IMP-001 — Wrong title](${fixture.recordPathPrefix}): TODO\n`,
    );
    const findings = validateImplementationDocuments(snapshot).join("\n");

    expect(findings).toContain("title does not match its record");
    expect(findings).toContain("must be categorized");
    expect(findings).toContain("requires a meaningful summary");
    expect(findings).toContain("link targets another record");
  });

  it("blocks later active and completed work behind an active implementation", () => {
    const active = addLaterRecord(validSnapshot({ status: "IN_PROGRESS" }), {
      id: "IMP-002",
      status: "IN_PROGRESS",
    });
    expect(validateImplementationDocuments(active).join("\n")).toContain(
      "cannot start IMP-002 while IMP-001 is IN_PROGRESS",
    );

    const completed = addLaterRecord(validSnapshot({ status: "IN_PROGRESS" }), {
      id: "IMP-002",
      status: "COMPLETED",
    });
    expect(validateImplementationDocuments(completed).join("\n")).toContain(
      "cannot complete IMP-002 while IMP-001 is IN_PROGRESS",
    );
  });

  it("allows documented remediation of every earlier active blocker", () => {
    const snapshot = addLaterRecord(validSnapshot({ status: "IN_PROGRESS" }), {
      id: "IMP-002",
      status: "IN_PROGRESS",
      title: "Governance remediation",
      remediationOf: ["IMP-001"],
      remediationReason:
        "Resolves the governance blocker recorded in IMP-001 without a circular dependency.",
    });

    expect(validateImplementationDocuments(snapshot)).toEqual([]);
  });

  it("rejects self, missing, and unsubstantiated remediation metadata", () => {
    const selfAndMissing = addLaterRecord(
      validSnapshot({ status: "IN_PROGRESS" }),
      {
        id: "IMP-002",
        status: "IN_PROGRESS",
        remediationOf: ["IMP-002", "IMP-003"],
        remediationReason: "Attempts to resolve an active governance blocker.",
      },
    );
    const findings = validateImplementationDocuments(selfAndMissing).join("\n");
    expect(findings).toContain("remediation cannot target its own record");
    expect(findings).toContain("remediation target IMP-003 does not exist");

    const missingReason = addLaterRecord(
      validSnapshot({ status: "IN_PROGRESS" }),
      {
        id: "IMP-002",
        status: "IN_PROGRESS",
        remediationOf: ["IMP-001"],
        remediationReason: "short",
      },
    );
    expect(validateImplementationDocuments(missingReason).join("\n")).toContain(
      "requires a substantive remediation_reason",
    );
  });
});

describe("staged snapshot and commit traceability", () => {
  it("applies frontend record policy only to ranges that modify frontend files", () => {
    expect(
      hasFrontendChangesInRange(
        new Map([
          ["root-policy", new Set()],
          ["root-editor-config", new Set()],
        ]),
      ),
    ).toBe(false);
    expect(
      hasFrontendChangesInRange(
        new Map([
          ["root-tooling", new Set()],
          ["frontend-hook", new Set(["scripts/quality.mjs"])],
        ]),
      ),
    ).toBe(true);
  });

  it("maps only staged frontend index blobs to workspace-relative paths", () => {
    const entries = parseIndexEntries(
      `100644 aabbcc 0\tfrontend/CHANGELOG.md\0` +
        `100644 ddeeff 0\tfrontend/${fixture.recordPath}\0` +
        "100644 123456 0\tREADME.md\0",
    );

    expect(entries).toEqual([
      { path: fixture.changelogPath, objectId: "aabbcc" },
      { path: fixture.recordPath, objectId: "ddeeff" },
    ]);
  });

  it("parses valid Git pre-push ref updates and skips malformed lines", () => {
    const localSha = "a".repeat(40);
    const remoteSha = "b".repeat(40);
    const updates = parsePushRefUpdates(
      `${fixture.commitBranch} ${localSha} ${fixture.commitBranch} ${remoteSha}\nmalformed update`,
    );

    expect(updates).toEqual([
      {
        localRef: fixture.commitBranch,
        localSha,
        remoteRef: fixture.commitBranch,
        remoteSha,
      },
    ]);
  });

  it("requires a meaningful commit body, existing record, and staged record update", () => {
    const message =
      "chore(governance): link frontend changes\n\nAdd record checks to the standard lint and commit flow.";
    const records = new Map([
      [
        fixture.recordId,
        { path: fixture.recordPath, metadata: { id: fixture.recordId } },
      ],
    ]);
    const trailers = [`Implementation: ${fixture.recordId}`];

    expect(
      validateCommitTraceability({
        message,
        trailers,
        stagedPaths: new Set(),
        records,
      }),
    ).toContain(
      `${fixture.recordId}: its implementation record must be updated in this commit.`,
    );
    expect(
      validateCommitTraceability({
        message,
        trailers,
        stagedPaths: new Set([fixture.recordPath]),
        records,
      }),
    ).toEqual([]);
    expect(
      validateCommitTraceability({
        message: "docs(governance): add history\n\nTODO",
        trailers: [],
        stagedPaths: new Set([fixture.recordPath]),
        records,
      }).join("\n"),
    ).toContain("meaningful body");
  });

  it("rejects malformed, duplicate, and unknown implementation trailers", () => {
    const options = {
      message: "chore: update\n\nExplain the change.",
      stagedPaths: new Set(),
      records: new Map(),
    };

    expect(
      validateCommitTraceability({
        ...options,
        trailers: ["Implementation: bad"],
      }).join("\n"),
    ).toContain("Invalid Implementation trailer: Implementation: bad");
    expect(
      validateCommitTraceability({
        ...options,
        trailers: [fixture.missingTrailer],
      }).join("\n"),
    ).toContain("its record is absent from the staged snapshot");
    expect(
      validateCommitTraceability({
        ...options,
        trailers: [fixture.implementationTrailer, secondImplementationTrailer],
      }).join("\n"),
    ).toContain(
      "Commit references IMP-002, but its record is absent from the staged snapshot.",
    );
    expect(
      validateCommitTraceability({
        ...options,
        trailers: [
          fixture.missingTrailer,
          "Related-Implementation: other:IMP-001",
        ],
      }).join("\n"),
    ).toContain("Invalid Related-Implementation trailer");
  });

  it("ignores unmerged and malformed index entries", () => {
    expect(
      parseIndexEntries(
        "100644 aabb 1\tfrontend/conflict.md\0bad entry\0" +
          "100644 bbbb 0\tfrontend/path with spaces.md\0",
      ),
    ).toEqual([{ path: "path with spaces.md", objectId: "bbbb" }]);
  });

  it("accepts qualified related trailers and rejects a trailer-only body", () => {
    const trailers = [
      fixture.implementationTrailer,
      "Related-Implementation: nex-ui:IMP-002",
    ];
    const options = {
      trailers,
      stagedPaths: new Set([fixture.recordPath]),
      records: new Map([[fixture.recordId, { path: fixture.recordPath }]]),
    };

    expect(
      validateCommitTraceability({
        ...options,
        message: `chore: update\n\nExplain the change.\n\n${trailers.join("\n")}`,
      }),
    ).toEqual([]);
    expect(
      validateCommitTraceability({
        ...options,
        message: `chore: update\n\n${trailers.join("\n")}`,
      }),
    ).toContain("Commit message requires a meaningful body.");
  });
});

describe("draft command", () => {
  const title = "  Café & audit  ";
  const titleFlag = "--title";
  const templatePath = "docs/implementation-plan/TEMPLATE.md";
  const options = [
    titleFlag,
    title,
    "--area",
    "governance",
    "--type",
    "tooling",
    "--category",
    "Changed",
    "--summary",
    "  Document checks.  ",
  ];

  it.each([
    [[titleFlag], fixture.missingTitle],
    [["title", "value"], "Expected a value after title"],
    [[], "Usage: implementation:new"],
    [
      options.map((value) => (value === "governance" ? "Bad_Area" : value)),
      "area must be",
    ],
    [
      options.map((value) => (value === "tooling" ? "other" : value)),
      "Unsupported implementation type",
    ],
    [
      options.map((value) => (value === "Changed" ? "Other" : value)),
      "Unsupported changelog category",
    ],
    [
      options.map((value) => (value === title ? "!!!" : value)),
      "Title must include",
    ],
  ])("rejects invalid draft options %#", async (args, diagnostic) => {
    await expect(main(["new", ...args])).rejects.toThrow(diagnostic);
  });

  it.each([true, false])(
    "generates a numbered draft with existing category: %s",
    async (categoryExists) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-24T10:00:00Z"));
      vi.mocked(globSync).mockReturnValue([
        "docs/implementation-plan/002-old.md",
        "docs/implementation-plan/011-latest.md",
        templatePath,
      ]);
      const files = new Map([
        [
          resolve(templatePath),
          "IMP-000 <descriptive title> <architectural area> " +
            "<feature|fix|refactor|performance|documentation|dependency|tooling|governance> YYYY-MM-DD",
        ],
        [
          resolve(fixture.changelogPath),
          `# Changelog\n\n## [Unreleased]\n${categoryExists ? "\n### Changed\n\n- Existing.\n" : ""}\n## [1.0.0]\n\n### Changed\n- Released.\n`,
        ],
      ]);
      vi.spyOn(ts.sys, "readFile").mockImplementation((path) =>
        files.get(path),
      );
      vi.spyOn(ts.sys, "fileExists").mockImplementation((path) =>
        files.has(path),
      );
      vi.spyOn(ts.sys, "writeFile").mockImplementation((path, content) => {
        files.set(path, content);
      });
      const output = vi
        .spyOn(process.stdout, "write")
        .mockImplementation(() => true);

      await main(["new", ...options]);

      const path = "docs/implementation-plan/012-cafe-audit.md";
      expect(files.get(resolve(path))).toBe(
        "IMP-012 Café & audit governance tooling 2026-12-24",
      );
      const changelog = files.get(resolve(fixture.changelogPath));
      expect(changelog).toContain(
        `- [IMP-012 — Café & audit](${path}): Planned: Document checks.`,
      );
      expect(changelog.match(/### Changed/g)).toHaveLength(2);
      expect(changelog).toContain("## [1.0.0]\n\n### Changed\n- Released.");
      expect(output).toHaveBeenCalledWith(`IMP-012: ${path}\n`);
    },
  );

  it("refuses an overwrite and leaves the changelog untouched", async () => {
    vi.mocked(globSync).mockReturnValue([]);
    vi.spyOn(ts.sys, "readFile").mockReturnValue(
      `${fixture.unreleasedHeading}\n`,
    );
    vi.spyOn(ts.sys, "fileExists").mockReturnValue(true);
    const write = vi.spyOn(ts.sys, "writeFile").mockImplementation(() => {});

    await expect(main(["new", ...options])).rejects.toThrow(
      "Refusing to overwrite",
    );
    expect(write).not.toHaveBeenCalled();
  });

  it("fails when the changelog has no Unreleased section", async () => {
    vi.mocked(globSync).mockReturnValue([]);
    vi.spyOn(ts.sys, "readFile").mockReturnValue(
      `${fixture.changelogHeading}\n`,
    );
    const write = vi.spyOn(ts.sys, "writeFile").mockImplementation(() => {});
    await expect(main(["new", ...options])).rejects.toThrow(
      "must contain ## [Unreleased]",
    );
    expect(write).not.toHaveBeenCalled();
  });
});

describe("command dispatch and Git snapshots", () => {
  it.each([
    [[], "Commands: validate"],
    [["range"], gitRangeFixture.rangeDiagnostic],
    [[gitRangeFixture.pushRangeCommand], gitRangeFixture.pushRangeDiagnostic],
    [["commit"], "commit <message-file>"],
    [["new", "--title"], fixture.missingTitle],
  ])("rejects invalid command arguments %#", async (args, diagnostic) => {
    await expect(main(args)).rejects.toThrow(diagnostic);
  });

  it("validates the worktree using the record glob and file reader", async () => {
    const files = validSnapshot();
    vi.mocked(globSync).mockReturnValue([fixture.recordPath]);
    vi.spyOn(ts.sys, "readFile").mockImplementation((path) =>
      files.get(path.slice(`${process.cwd()}/`.length)),
    );
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    await main(["validate"]);
    expect(output).toHaveBeenCalledWith(fixture.success);
  });

  it("validates a commit message using index blobs and parsed trailers", async () => {
    const files = validSnapshot();
    const message = fixture.commitMessage;
    vi.spyOn(ts.sys, "readFile").mockReturnValue(message);
    vi.mocked(execFileSync).mockImplementation((_command, args) => {
      if (args[0] === "ls-files")
        return (
          `100644 aaaa 0\tfrontend/CHANGELOG.md\0` +
          `100644 bbbb 0\tfrontend/${fixture.recordPath}\0`
        );
      if (args[0] === "cat-file")
        return files.get(
          args[2] === "aaaa" ? fixture.changelogPath : fixture.recordPath,
        );
      if (args[0] === "diff") return `frontend/${fixture.recordPath}\0`;
      if (args[0] === fixture.interpretTrailers)
        return `${fixture.implementationTrailer}\n`;
      throw new Error(`Unexpected command ${args.join(" ")}`);
    });
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    await main(["commit", "--", messageFile]);
    expect(output).toHaveBeenCalledWith(fixture.success);
    expect(execFileSync).toHaveBeenCalledWith(
      "git",
      [fixture.interpretTrailers, "--parse"],
      expect.objectContaining({ input: message }),
    );
  });

  it("validates the staged blobs, not worktree files, and checks changed paths", async () => {
    const files = validSnapshot();
    vi.mocked(execFileSync).mockImplementation((_command, args) => {
      if (args[0] === "ls-files")
        return (
          `100644 aaaa 0\tfrontend/CHANGELOG.md\0` +
          `100644 bbbb 0\tfrontend/${fixture.recordPath}\0` +
          "100644 cccc 0\tfrontend/src/ignored.ts\0"
        );
      if (args[0] === "cat-file")
        return args[2] === "aaaa"
          ? files.get(fixture.changelogPath)
          : files.get(fixture.recordPath);
      if (args[0] === "diff") return "frontend/src/change.ts\0README.md\0";
      throw new Error(`Unexpected command ${args.join(" ")}`);
    });
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    await main(["validate", "--", "--staged"]);
    expect(output).toHaveBeenCalledWith(fixture.success);
    expect(execFileSync).toHaveBeenCalledTimes(4);
    expect(execFileSync).toHaveBeenCalledWith(
      "git",
      ["ls-files", "--stage", "--full-name", "-z"],
      expect.objectContaining({ cwd: resolve(process.cwd(), "..") }),
    );
  });

  it("requires staged frontend changes even when staged documents are valid", async () => {
    const files = validSnapshot();
    vi.mocked(execFileSync).mockImplementation((_command, args) => {
      if (args[0] === "ls-files")
        return (
          `100644 aaaa 0\tfrontend/CHANGELOG.md\0` +
          `100644 bbbb 0\tfrontend/${fixture.recordPath}\0`
        );
      if (args[0] === "cat-file")
        return files.get(
          args[2] === "aaaa" ? fixture.changelogPath : fixture.recordPath,
        );
      return "README.md\0";
    });
    const error = vi
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    const previousExitCode = process.exitCode;
    try {
      await main(["validate", "--staged"]);
      expect(error).toHaveBeenCalledWith("- No frontend changes are staged.\n");
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = previousExitCode;
    }
  });

  it("validates committed frontend paths against the head tree and each commit message", async () => {
    const files = validSnapshot();
    const message = fixture.commitMessage;
    vi.mocked(spawnSync).mockImplementation((_command, args) => {
      if (args[0] === "rev-parse") {
        return {
          status: 0,
          stdout: `${String(args.at(-1)).replace("^{commit}", "")}\n`,
          stderr: "",
        };
      }
      if (args[0] === "rev-list") {
        return { status: 0, stdout: "abcdef1234567890\n", stderr: "" };
      }
      throw new Error(`Unexpected git ${args.join(" ")}`);
    });
    vi.mocked(execFileSync).mockImplementation((command, args) => {
      if (command === "pnpm") return "";
      if (args[0] === "diff-tree")
        return `frontend/${fixture.recordPath}\nREADME.md\n`;
      if (args[0] === "ls-tree")
        return `frontend/CHANGELOG.md\0frontend/${fixture.recordPath}\0README.md\0`;
      if (args[0] === "show" && args[1] === "-s") return message;
      if (args[0] === "show")
        return files.get(args[1].slice("head:frontend/".length));
      if (args[0] === fixture.interpretTrailers)
        return `${fixture.implementationTrailer}\n`;
      throw new Error(`Unexpected command ${args.join(" ")}`);
    });
    expect(await validateCommitRange("base", "head")).toEqual([]);
    expect(spawnSync).toHaveBeenCalledWith(
      "git",
      ["rev-list", "--reverse", "base..head"],
      expect.objectContaining({ cwd: resolve(process.cwd(), "..") }),
    );
    expect(execFileSync).toHaveBeenCalledWith(
      "pnpm",
      ["exec", "commitlint"],
      expect.objectContaining({ input: message }),
    );
  });

  it("still runs commitlint on root-only commits without reading frontend trees", async () => {
    vi.mocked(spawnSync).mockImplementation((_command, args) => {
      if (args[0] === "rev-parse") {
        return {
          status: 0,
          stdout: `${String(args.at(-1)).replace("^{commit}", "")}\n`,
          stderr: "",
        };
      }
      if (args[0] === "rev-list") {
        return { status: 0, stdout: "abcdef\n", stderr: "" };
      }
      throw new Error(`Unexpected git ${args.join(" ")}`);
    });
    vi.mocked(execFileSync).mockImplementation((command, args) => {
      if (command === "pnpm") return "";
      if (args[0] === "diff-tree") return "README.md\n";
      if (args[0] === "show") return "docs: update root\n";
      throw new Error(`Unexpected command ${args.join(" ")}`);
    });
    expect(await validateCommitRange("0000", "head")).toEqual([]);
    expect(spawnSync).toHaveBeenCalledWith(
      "git",
      ["rev-list", "--reverse", "head"],
      expect.any(Object),
    );
    expect(execFileSync).toHaveBeenCalledWith(
      "pnpm",
      ["exec", "commitlint"],
      expect.any(Object),
    );
  });

  it("skips deleted refs and selects the remote-tracking base for new branches", async () => {
    vi.mocked(spawnSync).mockImplementation((_command, args) => {
      if (args[0] === "show-ref") {
        return { status: 0, stdout: "", stderr: "" };
      }
      if (args[0] === "rev-parse") {
        const revision = String(args.at(-1)).replace("^{commit}", "");
        const resolved =
          revision === gitRangeFixture.upstreamTrackingRef ||
          revision === gitRangeFixture.trackingSha
            ? gitRangeFixture.trackingSha
            : gitRangeFixture.localSha;
        return { status: 0, stdout: `${resolved}\n`, stderr: "" };
      }
      if (args[0] === "rev-list") {
        return {
          status: 0,
          stdout: `${gitRangeFixture.localSha}\n`,
          stderr: "",
        };
      }
      throw new Error(`Unexpected git ${args.join(" ")}`);
    });
    vi.mocked(execFileSync).mockReturnValue("");
    await expect(
      validatePushUpdates(
        `refs/heads/deleted 0000 refs/heads/deleted abcd\n${fixture.commitBranch} local refs/heads/topic 0000`,
        "upstream",
      ),
    ).resolves.toEqual([]);
    expect(spawnSync).toHaveBeenCalledWith(
      "git",
      ["show-ref", "--verify", "--quiet", gitRangeFixture.upstreamTrackingRef],
      expect.any(Object),
    );
    expect(spawnSync).toHaveBeenCalledWith(
      "git",
      [
        "rev-list",
        "--reverse",
        `${gitRangeFixture.trackingSha}..${gitRangeFixture.localSha}`,
      ],
      expect.any(Object),
    );
  });

  it("reports unexpected Git failures instead of treating them as missing refs", async () => {
    const gitError = gitRangeFixture.repositoryUnavailable;
    vi.mocked(spawnSync).mockReturnValue({
      status: 2,
      stdout: "",
      stderr: gitError,
    });
    await expect(
      validatePushUpdates(fixture.newBranch, "origin"),
    ).rejects.toThrow(gitError);
  });

  it("uses the merge base of origin/main when a tracking branch is absent", async () => {
    vi.mocked(spawnSync).mockImplementation((_command, args) => {
      if (args[0] === "show-ref")
        return {
          status: args.at(-1) === gitRangeFixture.originMainRef ? 0 : 1,
          stdout: "",
          stderr: "",
        };
      if (args[0] === "rev-parse") {
        const revision = String(args.at(-1)).replace("^{commit}", "");
        const revisions = new Map([
          [gitRangeFixture.originMainRef, gitRangeFixture.mainSha],
          ["local", gitRangeFixture.localSha],
          [gitRangeFixture.localSha, gitRangeFixture.localSha],
          [gitRangeFixture.commonSha, gitRangeFixture.commonSha],
        ]);
        const resolved = revisions.get(revision);
        return resolved
          ? { status: 0, stdout: `${resolved}\n`, stderr: "" }
          : { status: 1, stdout: "", stderr: "" };
      }
      if (args[0] === mergeBaseCommand)
        return {
          status: 0,
          stdout: `${gitRangeFixture.commonSha}\n`,
          stderr: "",
        };
      if (args[0] === "rev-list")
        return {
          status: 0,
          stdout: `${gitRangeFixture.localSha}\n`,
          stderr: "",
        };
      throw new Error(`Unexpected git ${args.join(" ")}`);
    });
    vi.mocked(execFileSync).mockReturnValue("");
    await validatePushUpdates(fixture.newBranch, "upstream");
    expect(spawnSync).toHaveBeenCalledWith(
      "git",
      [
        "rev-list",
        "--reverse",
        `${gitRangeFixture.commonSha}..${gitRangeFixture.localSha}`,
      ],
      expect.any(Object),
    );
  });
});

describe("centralized commit-range resolution", () => {
  const headHistoryCommand = `rev-list --reverse ${gitRangeFixture.headSha}`;

  /**
   * Formats one mocked child-process result.
   *
   * @remarks
   * The shape matches Node's `spawnSync` result fields consumed by the validator.
   *
   * @param status - Exit status.
   *
   * @param stdout - Standard output text.
   *
   * @param stderr - Standard error text.
   *
   * @returns Mocked process result.
   *
   */
  function mockResponse(status, stdout = "", stderr = "") {
    return { status, stdout, stderr };
  }

  /**
   * Resolves a revision in the mocked Git object database.
   *
   * @remarks
   * Revisions, refs, and known SHA literals mirror the precedence used by the
   * production resolver for `rev-parse`.
   *
   * @param revision - Revision text without the `^{commit}` suffix.
   *
   * @param config - Harness configuration.
   *
   * @returns Mocked rev-parse result.
   *
   */
  function resolveMockRevision(revision, config) {
    if (Object.hasOwn(config.revisions, revision)) {
      const resolved = config.revisions[revision];
      return resolved ? mockResponse(0, `${resolved}\n`) : mockResponse(1);
    }
    const fromRef = config.refs[revision];
    if (Object.hasOwn(config.refs, revision)) {
      return fromRef ? mockResponse(0, `${fromRef}\n`) : mockResponse(1);
    }
    return config.knownShas.has(revision)
      ? mockResponse(0, `${revision}\n`)
      : mockResponse(1);
  }

  /**
   * Handles one mocked Git spawnSync invocation.
   *
   * @remarks
   * Routes by Git subcommand and records the joined command key for assertions.
   *
   * @param config - Harness configuration.
   *
   * @param args - Git argument list.
   *
   * @returns Mocked process result.
   *
   * @throws {Error} When an unexpected Git subcommand is requested.
   *
   */
  function spawnCommandResult(config, args) {
    const key = args.join(" ");
    const failure = config.failures[key];
    if (failure) {
      return mockResponse(failure.status, "", failure.stderr);
    }
    const handlers = {
      "rev-parse": () =>
        resolveMockRevision(
          String(args.at(-1)).replace("^{commit}", ""),
          config,
        ),
      "show-ref": () =>
        config.refs[String(args.at(-1))] ? mockResponse(0) : mockResponse(1),
      [mergeBaseCommand]: () => {
        const sha = config.options.mergeBase?.(args[1], args[2]) ?? null;
        return sha ? mockResponse(0, `${sha}\n`) : mockResponse(1);
      },
      "rev-list": () => {
        const list = config.revLists[args.at(-1)] ?? [];
        return mockResponse(0, list.length ? `${list.join("\n")}\n` : "");
      },
    };
    const handler = handlers[args[0]];
    if (!handler) throw new Error(`Unexpected spawnSync git ${key}`);
    return handler();
  }

  /**
   * Builds the mocked spawnSync function for one harness.
   *
   * @remarks
   * Every invocation is recorded in the shared call list before resolution.
   *
   * @param config - Harness configuration.
   *
   * @param spawnCalls - Shared recorded spawn commands.
   *
   * @returns Mocked spawnSync function.
   *
   */
  function createSpawnMock(config, spawnCalls) {
    return vi.fn((_command, args) => {
      spawnCalls.push(args.join(" "));
      return spawnCommandResult(config, args);
    });
  }

  /**
   * Returns the committed file content addressed by a `git show` spec.
   *
   * @remarks
   * Non-frontend tree paths are outside the validator snapshot and return empty.
   *
   * @param spec - Commit and path specification.
   *
   * @param files - Frontend-relative snapshot files.
   *
   * @returns File contents or an empty string.
   *
   */
  function showSpecContent(spec, files) {
    const path = spec.slice(spec.indexOf(":") + 1);
    return path.startsWith("frontend/")
      ? (files.get(path.slice("frontend/".length)) ?? "")
      : "";
  }

  /**
   * Handles one mocked Git execFileSync invocation.
   *
   * @remarks
   * Commitlint, tree reads, diffs, and trailer parsing mirror the actual
   * validator calls without mutating the repository.
   *
   * @param command - Executable name.
   *
   * @param args - Executable arguments.
   *
   * @param processOptions - Options including standard input.
   *
   * @param config - Harness configuration.
   *
   * @returns Mocked standard output.
   *
   * @throws {Error} When an unexpected Git subcommand is requested.
   *
   */
  function execCommandResult(command, args, processOptions, config) {
    if (command === "pnpm") return "";
    const handlers = {
      "ls-tree": () =>
        [...config.files.keys()].map((path) => `frontend/${path}\0`).join(""),
      show: () =>
        args[1] === "-s"
          ? (config.messages[args[3]] ?? config.message)
          : showSpecContent(String(args[1]), config.files),
      "diff-tree": () =>
        (config.changedPaths[args.at(-1)] ?? [])
          .map((path) => `${path}\n`)
          .join(""),
      diff: () => {
        const paths =
          typeof config.options.diffPaths === "function"
            ? config.options.diffPaths(args[2], args[3])
            : config.diffPaths;
        return paths.map((path) => `${path}\n`).join("");
      },
      [fixture.interpretTrailers]: () =>
        String(processOptions.input ?? "").includes("Implementation:")
          ? `${fixture.implementationTrailer}\n`
          : "",
    };
    const handler = handlers[args[0]];
    if (!handler) {
      throw new Error(`Unexpected execFileSync ${command} ${args.join(" ")}`);
    }
    return handler();
  }

  /**
   * Builds the mocked execFileSync function for one harness.
   *
   * @remarks
   * Every invocation is recorded in the shared call list before execution.
   *
   * @param config - Harness configuration.
   *
   * @param execCalls - Shared recorded exec commands.
   *
   * @returns Mocked execFileSync function.
   *
   */
  function createExecMock(config, execCalls) {
    return vi.fn((command, args, processOptions = {}) => {
      execCalls.push([command, ...args].join(" "));
      return execCommandResult(command, args, processOptions, config);
    });
  }

  /**
   * Creates a deterministic Git mock pair for range-resolution tests.
   *
   * @remarks
   * The harness models commits, refs, merge bases, and snapshots so resolution
   * scenarios run without touching a real repository.
   *
   * @param options - Revisions, refs, merge bases, commit lists, and files.
   *
   * @returns Mocked child-process functions plus recorded command calls.
   *
   */
  function createGitHarness(options = {}) {
    const headSha = options.headSha ?? gitRangeFixture.headSha;
    const revisions = {
      [options.headRevision ?? "head"]: headSha,
      ...(options.revisions ?? {}),
    };
    const config = {
      changedPaths: options.changedPaths ?? {},
      diffPaths: options.diff ?? [`frontend/${fixture.recordPath}`],
      failures: options.failures ?? {},
      files: options.files ?? validSnapshot(),
      knownShas: new Set([
        headSha,
        ...Object.values(revisions).filter(Boolean),
        ...(options.knownShas ?? []),
      ]),
      message: options.message ?? fixture.commitMessage,
      messages: options.messages ?? {},
      options,
      refs: options.refs ?? {},
      revLists: options.revLists ?? {},
      revisions,
    };
    const spawnCalls = [];
    const execCalls = [];
    return {
      execCalls,
      execFileSync: createExecMock(config, execCalls),
      spawnCalls,
      spawnSync: createSpawnMock(config, spawnCalls),
    };
  }

  /**
   * Installs one Git harness into the mocked child-process module.
   *
   * @remarks
   * Both spawnSync and execFileSync mocks are replaced for the current test.
   *
   * @param harness - Harness created by `createGitHarness`.
   *
   * @returns The installed harness.
   *
   */
  function installHarness(harness) {
    vi.mocked(spawnSync).mockImplementation(harness.spawnSync);
    vi.mocked(execFileSync).mockImplementation(harness.execFileSync);
    return harness;
  }

  /**
   * Builds a harness whose listed commits pass traceability validation.
   *
   * @remarks
   * Each listed commit changes the fixture record path by default, with caller
   * overrides applied last.
   *
   * @param options - Harness overrides for a resolution scenario.
   *
   * @returns Configured Git mock harness.
   *
   */
  function validHarness(options = {}) {
    const commits = options.commits ?? [gitRangeFixture.headSha];
    const changedPaths = Object.fromEntries(
      commits.map((commit) => [commit, [`frontend/${fixture.recordPath}`]]),
    );
    return createGitHarness({ changedPaths, ...options });
  }

  it("validates full reachable history from an all-zero base including the root", async () => {
    const harness = installHarness(
      validHarness({
        commits: ["root-sha", "head-sha"],
        revLists: { "head-sha": ["root-sha", "head-sha"] },
      }),
    );
    const resolution = resolveCommitRange(
      "0000000000000000000000000000000000000000",
      "head",
    );
    expect(resolution).toMatchObject({
      base: null,
      commits: ["root-sha", "head-sha"],
      source: gitRangeFixture.fullHistory,
    });
    expect(await validateCommitRange("0000", "head")).toEqual([]);
    expect(harness.spawnCalls).toContain(headHistoryCommand);
    expect(
      harness.spawnCalls.some((call) => call.startsWith(mergeBaseCommand)),
    ).toBe(false);
  });

  it("rejects empty or omitted base and head arguments before Git resolution", () => {
    installHarness(validHarness());
    expect(() => resolveCommitRange("", "head")).toThrow(
      /base commit is required/u,
    );
    expect(() => resolveCommitRange("   ", "head")).toThrow(
      /base commit is required/u,
    );
    expect(() => resolveCommitRange(42, "head")).toThrow(
      /base commit is required/u,
    );
    expect(() => resolveCommitRange("0000", "")).toThrow(
      /head commit is required/u,
    );
  });

  it("uses the default-branch merge base for a missing non-zero base", async () => {
    const harness = installHarness(
      validHarness({
        mergeBase: (first, second) =>
          first === "main-sha" && second === "head-sha" ? "base-sha" : null,
        refs: { [gitRangeFixture.originMainRef]: "main-sha" },
        revisions: { "old-base": null },
        revLists: { "base-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(resolveCommitRange("old-base", "head")).toMatchObject({
      base: "base-sha",
      commits: ["head-sha"],
      source: mergeBaseCommand,
    });
    expect(await validateCommitRange("old-base", "head")).toEqual([]);
    expect(harness.spawnCalls).toContain(
      "show-ref --verify --quiet refs/remotes/origin/main",
    );
    expect(harness.spawnCalls).toContain("merge-base main-sha head-sha");
  });

  it("supports explicit and environment default branches with local ref fallback", () => {
    installHarness(
      validHarness({
        mergeBase: (first, second) =>
          first === "trunk-sha" && second === "head-sha" ? "base-sha" : null,
        refs: { "refs/heads/trunk": "trunk-sha" },
        revisions: { "old-base": null },
        revLists: { "base-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(
      resolveCommitRange("old-base", "head", { defaultBranch: "trunk" }),
    ).toMatchObject({ base: "base-sha", source: mergeBaseCommand });
    vi.stubEnv("DEFAULT_BRANCH", "trunk");
    try {
      expect(resolveCommitRange("old-base", "head")).toMatchObject({
        base: "base-sha",
        source: mergeBaseCommand,
      });
    } finally {
      vi.unstubAllEnvs();
    }
    expect(() =>
      resolveCommitRange("old-base", "head", {
        defaultBranch: "bad branch",
      }),
    ).toThrow(/Invalid default branch name/u);
  });

  it("falls back to complete history when no default ref or merge base exists", async () => {
    const harness = installHarness(
      validHarness({
        commits: ["root-sha", "head-sha"],
        revisions: { "old-base": null },
        revLists: { "head-sha": ["root-sha", "head-sha"] },
      }),
    );
    expect(resolveCommitRange("old-base", "head")).toMatchObject({
      base: null,
      commits: ["root-sha", "head-sha"],
      source: gitRangeFixture.fullHistory,
    });
    expect(await validateCommitRange("old-base", "head")).toEqual([]);
    expect(harness.spawnCalls).toContain(headHistoryCommand);
  });

  it("falls back to complete history when merge-base..head is empty", () => {
    installHarness(
      validHarness({
        commits: ["root-sha", "head-sha"],
        mergeBase: () => "head-sha",
        refs: { [gitRangeFixture.originMainRef]: "main-sha" },
        revisions: { "old-base": null },
        revLists: {
          "head-sha": ["root-sha", "head-sha"],
          "head-sha..head-sha": [],
        },
      }),
    );
    expect(resolveCommitRange("old-base", "head")).toMatchObject({
      commits: ["root-sha", "head-sha"],
      source: gitRangeFixture.fullHistory,
    });
  });

  it("validates the head commit itself when a resolved range is empty", async () => {
    const harness = installHarness(
      validHarness({
        revisions: { base: "head-sha" },
        revLists: { "head-sha..head-sha": [] },
      }),
    );
    expect(resolveCommitRange("base", "head")).toMatchObject({
      base: "head-sha",
      commits: ["head-sha"],
      source: gitRangeFixture.headCommit,
    });
    expect(await validateCommitRange("base", "head")).toEqual([]);
    expect(harness.execCalls).toContain(
      "git diff-tree --root --no-commit-id --name-only -r head-sha",
    );
  });

  it("validates head history for a resolvable unrelated base", () => {
    installHarness(
      validHarness({
        revisions: { base: "other-sha" },
        revLists: { "other-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(resolveCommitRange("base", "head")).toMatchObject({
      base: "other-sha",
      commits: ["head-sha"],
      source: "range",
    });
  });

  it("resolves new-branch pushes through tracking ref, default merge base, then full history", async () => {
    const trackingHarness = installHarness(
      validHarness({
        knownShas: [gitRangeFixture.localSha, gitRangeFixture.trackingSha],
        refs: {
          [gitRangeFixture.upstreamTrackingRef]: gitRangeFixture.trackingSha,
        },
        revisions: { local: gitRangeFixture.localSha },
        revLists: { "tracking-sha..local-sha": [gitRangeFixture.localSha] },
        commits: [gitRangeFixture.localSha],
      }),
    );
    expect(await validatePushUpdates(fixture.newBranch, "upstream")).toEqual(
      [],
    );
    expect(trackingHarness.spawnCalls).toContain(
      "show-ref --verify --quiet refs/remotes/upstream/topic",
    );
    expect(trackingHarness.spawnCalls).toContain(
      "rev-list --reverse tracking-sha..local-sha",
    );

    const mergeBaseHarness = installHarness(
      validHarness({
        commits: [gitRangeFixture.localSha],
        knownShas: [gitRangeFixture.localSha, gitRangeFixture.commonSha],
        mergeBase: (first, second) =>
          first === "main-sha" && second === gitRangeFixture.localSha
            ? gitRangeFixture.commonSha
            : null,
        refs: { [gitRangeFixture.originMainRef]: "main-sha" },
        revisions: { local: gitRangeFixture.localSha },
        revLists: { "common-sha..local-sha": [gitRangeFixture.localSha] },
      }),
    );
    expect(await validatePushUpdates(fixture.newBranch, "upstream")).toEqual(
      [],
    );
    expect(mergeBaseHarness.spawnCalls).toContain(
      "merge-base main-sha local-sha",
    );

    const fullHistoryHarness = installHarness(
      validHarness({
        commits: ["root-sha", gitRangeFixture.localSha],
        knownShas: [gitRangeFixture.localSha],
        revisions: { local: gitRangeFixture.localSha },
        revLists: {
          [gitRangeFixture.localSha]: ["root-sha", gitRangeFixture.localSha],
        },
      }),
    );
    expect(await validatePushUpdates(fixture.newBranch, "upstream")).toEqual(
      [],
    );
    expect(fullHistoryHarness.spawnCalls).toContain(
      "rev-list --reverse local-sha",
    );
  });

  it("uses the remote tip as the exact ancestor range for an ordinary push", async () => {
    const harness = installHarness(
      validHarness({
        commits: [gitRangeFixture.localSha],
        knownShas: [gitRangeFixture.localSha, "old-sha"],
        revisions: { local: gitRangeFixture.localSha },
        revLists: { "old-sha..local-sha": [gitRangeFixture.localSha] },
      }),
    );
    expect(
      await validatePushUpdates(
        "refs/heads/topic local refs/heads/topic old-sha",
        "origin",
      ),
    ).toEqual([]);
    expect(harness.spawnCalls).toContain(
      "rev-list --reverse old-sha..local-sha",
    );
  });

  it("validates pull requests with merge-base changed paths and the squash message", async () => {
    vi.spyOn(ts.sys, "readFile").mockReturnValue(fixture.commitMessage);
    const harness = installHarness(
      validHarness({
        diff: [`frontend/${fixture.recordPath}`],
        mergeBase: (first, second) =>
          first === "base-sha" && second === "head-sha" ? "base-sha" : null,
        revisions: { base: "base-sha" },
        revLists: { "base-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(
      await validatePullRequest({
        base: "base",
        head: "head",
        messagePath: messageFile,
      }),
    ).toEqual([]);
    expect(harness.execCalls).toContain(
      "git diff --name-only base-sha head-sha",
    );
  });

  it("resolves a missing pull request base through the default-branch fallback", async () => {
    vi.spyOn(ts.sys, "readFile").mockReturnValue(fixture.commitMessage);
    const harness = installHarness(
      validHarness({
        diff: [`frontend/${fixture.recordPath}`],
        mergeBase: (first, second) =>
          first === "main-sha" && second === "head-sha" ? "pr-base-sha" : null,
        refs: { [gitRangeFixture.originMainRef]: "main-sha" },
        revisions: { "old-base": null },
        revLists: { "pr-base-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(
      await validatePullRequest({
        base: "old-base",
        head: "head",
        messagePath: messageFile,
      }),
    ).toEqual([]);
    expect(harness.execCalls).toContain(
      "git diff --name-only pr-base-sha head-sha",
    );
  });

  it("treats every head-tree path as changed when a pull request has no merge base", async () => {
    vi.spyOn(ts.sys, "readFile").mockReturnValue(fixture.commitMessage);
    const harness = installHarness(
      validHarness({
        mergeBase: () => null,
        revisions: { "old-base": null },
        revLists: { "head-sha": ["head-sha"] },
      }),
    );
    expect(
      await validatePullRequest({
        base: "old-base",
        head: "head",
        messagePath: messageFile,
      }),
    ).toEqual([]);
    expect(harness.execCalls).toContain(
      "git ls-tree -r --name-only -z head-sha",
    );
    expect(harness.execCalls.some((call) => call.startsWith("git diff "))).toBe(
      false,
    );
  });

  it("rejects a pull request squash message without an implementation trailer", async () => {
    const invalidMessage = "fix(governance): missing trailer\n\nBody only.\n";
    vi.spyOn(ts.sys, "readFile").mockReturnValue(invalidMessage);
    installHarness(
      validHarness({
        diff: [`frontend/${fixture.recordPath}`],
        mergeBase: () => "base-sha",
        revisions: { base: "base-sha" },
        revLists: { "base-sha..head-sha": ["head-sha"] },
        message: invalidMessage,
      }),
    );
    expect(
      await validatePullRequest({
        base: "base",
        head: "head",
        messagePath: messageFile,
      }),
    ).toContain(missingImplementationFinding);
  });

  it("throws for a missing head, a rev-list failure, and an unexpected Git status", () => {
    installHarness(
      createGitHarness({
        revisions: { missing: null },
      }),
    );
    expect(() => resolveCommitRange("0000", "missing")).toThrow(
      /Could not resolve head commit "missing"/u,
    );

    vi.mocked(spawnSync).mockReset();
    vi.mocked(execFileSync).mockReset();
    installHarness(
      validHarness({
        failures: {
          [headHistoryCommand]: {
            status: 2,
            stderr: "history unavailable",
          },
        },
      }),
    );
    expect(() => resolveCommitRange("0000", "head")).toThrow(
      /git rev-list --reverse head-sha failed: history unavailable/u,
    );

    vi.mocked(spawnSync).mockReset();
    vi.mocked(execFileSync).mockReset();
    installHarness(
      validHarness({
        failures: {
          "rev-parse --verify --quiet head^{commit}": {
            status: 2,
            stderr: gitRangeFixture.repositoryUnavailable,
          },
        },
      }),
    );
    expect(() => resolveCommitRange("0000", "head")).toThrow(
      /git rev-parse --verify --quiet head\^\{commit\} failed: repository unavailable/u,
    );
  });

  it("still reports findings for an invalid commit inside a resolved range", async () => {
    const invalidMessage = [
      "fix(governance): missing the reference",
      "",
      "Describe a commit without its implementation trailer.",
    ].join("\n");
    installHarness(
      validHarness({
        changedPaths: {
          "bad-sha": [`frontend/${fixture.recordPath}`],
          "head-sha": [`frontend/${fixture.recordPath}`],
        },
        messages: {
          "bad-sha": invalidMessage,
          "head-sha": fixture.commitMessage,
        },
        revisions: { base: "base-sha" },
        revLists: { "base-sha..head-sha": ["bad-sha", "head-sha"] },
      }),
    );
    const rangeFindings = await validateCommitRange("base", "head");
    const findings = rangeFindings.join("\n");
    expect(findings).toContain(`bad-sha: ${missingImplementationFinding}`);
  });

  it("preserves root-only range behavior without frontend record requirements", async () => {
    const harness = installHarness(
      validHarness({
        changedPaths: { "head-sha": ["README.md"] },
        message: "docs: update root\n\nRoot docs change.\n",
        revisions: { base: "base-sha" },
        revLists: { "base-sha..head-sha": ["head-sha"] },
      }),
    );
    expect(await validateCommitRange("base", "head")).toEqual([]);
    expect(
      harness.execCalls.some((call) => call.startsWith("git ls-tree ")),
    ).toBe(false);
    expect(harness.execCalls).toContain("pnpm exec commitlint");
  });

  it("enforces the two-argument range CLI and DEFAULT_BRANCH environment contract", async () => {
    const harness = installHarness(
      validHarness({
        mergeBase: (first, second) =>
          first === "trunk-sha" && second === "head-sha" ? "base-sha" : null,
        refs: { "refs/remotes/origin/trunk": "trunk-sha" },
        revisions: { "old-base": null },
        revLists: { "base-sha..head-sha": ["head-sha"] },
      }),
    );
    await expect(
      main(["range", "--", "base", "head", "extra"]),
    ).rejects.toThrow(gitRangeFixture.rangeDiagnostic);
    await expect(main(["range", "--", "", "head"])).rejects.toThrow(
      /range <base-sha> <head-sha>/u,
    );
    await expect(main(["range", "--", "base"])).rejects.toThrow(
      /range <base-sha> <head-sha>/u,
    );
    await expect(
      main(["pr", "--", "base", "head", messageFile, "extra"]),
    ).rejects.toThrow(gitRangeFixture.prDiagnostic);
    await expect(
      main([gitRangeFixture.pushRangeCommand, "--", "origin", "extra"]),
    ).rejects.toThrow(gitRangeFixture.pushRangeDiagnostic);
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    vi.stubEnv("DEFAULT_BRANCH", "trunk");
    try {
      await main(["range", "--", "old-base", "head"]);
    } finally {
      vi.unstubAllEnvs();
      output.mockRestore();
    }
    expect(harness.spawnCalls).toContain(
      "show-ref --verify --quiet refs/remotes/origin/trunk",
    );
  });
});

describe("GitHub squash merge traceability", () => {
  const secondRecordPath = "docs/implementation-plan/002-second-record.md";
  const secondRecordId = "IMP-002";
  const secondReference = secondImplementationTrailer;
  const changedCategory = changelogCategory;
  const squashSubject = "feat(governance): land the squash policy";
  const fixSubject = "fix(governance): correct the trailer parser";
  const squashBullet = `* ${squashSubject}`;
  const fixBullet = `* ${fixSubject}`;
  const coauthorTrailer =
    "Co-authored-by: Example <example@users.noreply.github.com>";
  const policyDescription = "Describe the policy and its validation evidence.";
  const secondDescription =
    "Describe the second source commit and its validation evidence.";

  /**
   * Builds records and changelog identifiers for multi-reference cases.
   *
   * @remarks
   * Both identifiers are Unreleased entries, while a released identifier stays
   * outside the accepted set.
   *
   * @returns Records map and changelog identifiers for two implementation records.
   *
   */
  function twoRecordContext() {
    const records = new Map([
      [
        fixture.recordId,
        { path: fixture.recordPath, metadata: { id: fixture.recordId } },
      ],
      [
        secondRecordId,
        { path: secondRecordPath, metadata: { id: secondRecordId } },
      ],
    ]);
    const changelogIds = changelogEntryIds(
      [
        fixture.changelogHeading,
        fixture.blank,
        fixture.unreleasedHeading,
        fixture.blank,
        changedCategory,
        fixture.blank,
        `- [${fixture.recordId} — ${fixture.title}](${fixture.recordPath}): Completed: validated.`,
        fixture.blank,
        `- [${secondRecordId} — Second record](${secondRecordPath}): Completed: validated.`,
        fixture.blank,
        releasedHeading,
        fixture.blank,
        "- [IMP-003 — Old](docs/implementation-plan/003-old.md): Released: old.",
      ].join("\n"),
    );
    return { records, changelogIds };
  }

  it("accepts the pull request title and body squash shape with several references", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      "Describe the policy change and why it applies to every merge method.",
      fixture.blank,
      fixture.implementationTrailer,
      secondReference,
    ].join("\n");
    const findings = validateCommitTraceability({
      message,
      trailers: [fixture.implementationTrailer, secondReference],
      stagedPaths: new Set([fixture.recordPath, secondRecordPath]),
      records,
      changelogIds,
    });
    expect(findings).toEqual([]);
    expect(parseSquashCommitSections(message)).toBeNull();
  });

  it("accepts GitHub multi-commit squash sections with one reference each", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      squashBullet,
      fixture.blank,
      "Describe the first source commit and its validation evidence.",
      fixture.blank,
      fixture.implementationTrailer,
      fixture.blank,
      fixBullet,
      fixture.blank,
      secondDescription,
      fixture.blank,
      secondReference,
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    expect(
      parseSquashCommitSections(message)?.map((section) => section.subject),
    ).toEqual([squashSubject, fixSubject]);
    expect(
      validateCommitTraceability({
        message,
        trailers: [coauthorTrailer],
        stagedPaths: new Set([fixture.recordPath, secondRecordPath]),
        records,
        changelogIds,
      }),
    ).toEqual([]);
  });

  it("rejects squash sections without references or with invalid ones", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      squashBullet,
      fixture.blank,
      "Describe the first source commit without any trailer.",
      fixture.blank,
      fixBullet,
      fixture.blank,
      "Describe the malformed reference below.",
      fixture.blank,
      "Implementation: IMP-12",
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    const findings = validateCommitTraceability({
      message,
      trailers: [],
      stagedPaths: new Set([fixture.recordPath, secondRecordPath]),
      records,
      changelogIds,
    }).join("\n");
    expect(findings).toContain(
      `Squash commit section "${squashBullet}" requires an Implementation`,
    );
    expect(findings).toContain(
      "Invalid Implementation trailer: Implementation: IMP-12",
    );
  });

  it("rejects unknown, unchanged, unreleased, and repeated references", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      squashBullet,
      fixture.blank,
      "Describe the source commit and its references.",
      fixture.blank,
      fixture.implementationTrailer,
      secondReference,
      "Implementation: IMP-099",
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    const unchanged = validateCommitTraceability({
      message,
      trailers: [],
      stagedPaths: new Set([fixture.recordPath]),
      records,
      changelogIds,
    }).join("\n");
    expect(unchanged).toContain(
      "IMP-002: its implementation record must be updated in this commit.",
    );
    expect(unchanged).toContain(
      "Commit references IMP-099, but its record is absent from the staged snapshot.",
    );
    const missingChangelog = validateCommitTraceability({
      message,
      trailers: [],
      stagedPaths: new Set([fixture.recordPath, secondRecordPath]),
      records,
      changelogIds: new Set([fixture.recordId]),
    }).join("\n");
    expect(missingChangelog).toContain(
      "IMP-002: no CHANGELOG.md Unreleased entry was found.",
    );
    const repeated = validateCommitTraceability({
      message: [
        squashSubject,
        fixture.blank,
        policyDescription,
        fixture.blank,
        fixture.implementationTrailer,
        fixture.implementationTrailer,
      ].join("\n"),
      trailers: [fixture.implementationTrailer, fixture.implementationTrailer],
      stagedPaths: new Set([fixture.recordPath]),
      records,
      changelogIds,
    }).join("\n");
    expect(repeated).toContain(
      "Commit message lists the same implementation record more than once.",
    );
  });

  it("keeps ordinary message rules and ignores bullet-shaped bodies", () => {
    const { records, changelogIds } = twoRecordContext();
    expect(
      parseSquashCommitSections(
        [
          squashSubject,
          fixture.blank,
          "* first item",
          "* second item",
          fixture.blank,
          fixture.implementationTrailer,
        ].join("\n"),
      ),
    ).toBeNull();
    expect(
      implementationReferences([
        fixture.implementationTrailer,
        "Implementation: invalid",
      ]).findings,
    ).toEqual(["Invalid Implementation trailer: Implementation: invalid"]);
    expect(
      validateCommitTraceability({
        message: [squashSubject, fixture.blank, policyDescription].join("\n"),
        trailers: [],
        stagedPaths: new Set([fixture.recordPath]),
        records,
        changelogIds,
      }).join("\n"),
    ).toContain(missingImplementationFinding);
  });

  it("reads pull request trailers placed above the generated GitHub footer", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      policyDescription,
      fixture.blank,
      fixture.implementationTrailer,
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    expect(stripGeneratedFooter(message)).toBe(
      [
        squashSubject,
        fixture.blank,
        policyDescription,
        fixture.blank,
        fixture.implementationTrailer,
      ].join("\n"),
    );
    expect(
      validateCommitTraceability({
        message,
        trailers: [fixture.implementationTrailer],
        stagedPaths: new Set([fixture.recordPath]),
        records,
        changelogIds,
      }),
    ).toEqual([]);
    const withoutImplementation = [
      squashSubject,
      fixture.blank,
      policyDescription,
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    expect(
      validateCommitTraceability({
        message: withoutImplementation,
        trailers: [],
        stagedPaths: new Set([fixture.recordPath]),
        records,
        changelogIds,
      }).join("\n"),
    ).toContain(missingImplementationFinding);
    expect(stripGeneratedFooter(`${message}\nNot a trailer line.`)).toContain(
      "---------",
    );
    expect(stripGeneratedFooter(policyDescription)).toBe(policyDescription);
  });

  it("ignores a generated co-author paragraph after the trailer block", () => {
    const { records, changelogIds } = twoRecordContext();
    const message = [
      squashSubject,
      fixture.blank,
      policyDescription,
      fixture.blank,
      fixture.implementationTrailer,
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    expect(stripGeneratedFooter(message)).toBe(
      [
        squashSubject,
        fixture.blank,
        policyDescription,
        fixture.blank,
        fixture.implementationTrailer,
      ].join("\n"),
    );
    expect(
      validateCommitTraceability({
        message,
        trailers: [fixture.implementationTrailer],
        stagedPaths: new Set([fixture.recordPath]),
        records,
        changelogIds,
      }),
    ).toEqual([]);
    const withoutImplementation = [
      squashSubject,
      fixture.blank,
      policyDescription,
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    expect(
      validateCommitTraceability({
        message: withoutImplementation,
        trailers: [],
        stagedPaths: new Set([fixture.recordPath]),
        records,
        changelogIds,
      }).join("\n"),
    ).toContain(missingImplementationFinding);
    const plainMessage = "feat(governance): keep the body";
    expect(stripGeneratedFooter(plainMessage)).toBe(plainMessage);
  });

  it("collects only Unreleased changelog identifiers", () => {
    const ids = changelogEntryIds(
      [
        fixture.unreleasedHeading,
        `- [${fixture.recordId} — ${fixture.title}](${fixture.recordPath}): Completed: one.`,
        releasedHeading,
        "- [IMP-002 — Two](docs/implementation-plan/002-two.md): Released: two.",
      ].join("\n"),
    );
    expect([...ids]).toEqual([fixture.recordId]);
    expect(changelogEntryIds(`${fixture.changelogHeading}\n`).size).toBe(0);
  });

  it("rejects layouts that only resemble a GitHub squash message", () => {
    const withoutSeparator = [
      squashSubject,
      fixture.blank,
      squashBullet,
      fixture.blank,
      fixture.implementationTrailer,
    ].join("\n");
    const footerProse = [
      squashSubject,
      fixture.blank,
      squashBullet,
      fixture.blank,
      fixture.implementationTrailer,
      fixture.blank,
      "---------",
      fixture.blank,
      "Not a trailer line.",
    ].join("\n");
    const leadProse = [
      squashSubject,
      fixture.blank,
      "Plain prose before any bullet.",
      fixture.blank,
      squashBullet,
      fixture.blank,
      fixture.implementationTrailer,
      fixture.blank,
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    const emptyBody = [
      squashSubject,
      fixture.blank,
      "",
      "---------",
      fixture.blank,
      coauthorTrailer,
    ].join("\n");
    for (const message of [withoutSeparator, footerProse, leadProse, emptyBody])
      expect(parseSquashCommitSections(message)).toBeNull();
  });

  it("ignores the changelog check when no identifier set is supplied", () => {
    const { records } = twoRecordContext();
    expect(
      validateCommitTraceability({
        message: [
          squashSubject,
          fixture.blank,
          policyDescription,
          fixture.blank,
          fixture.implementationTrailer,
        ].join("\n"),
        trailers: [fixture.implementationTrailer],
        stagedPaths: new Set([fixture.recordPath]),
        records,
      }),
    ).toEqual([]);
  });

  it("validates a pull request message as the future squash commit", async () => {
    const files = validSnapshot();
    const message = `${fixture.commitMessage}`;
    vi.spyOn(ts.sys, "readFile").mockReturnValue(message);
    vi.mocked(spawnSync).mockImplementation((_command, args) => {
      if (args[0] === "rev-parse") {
        return {
          status: 0,
          stdout: `${String(args.at(-1)).replace("^{commit}", "")}\n`,
          stderr: "",
        };
      }
      if (args[0] === mergeBaseCommand) {
        return { status: 0, stdout: "base-sha\n", stderr: "" };
      }
      if (args[0] === "rev-list") {
        return { status: 0, stdout: "head-sha\n", stderr: "" };
      }
      throw new Error(`Unexpected git ${args.join(" ")}`);
    });
    vi.mocked(execFileSync).mockImplementation((command, args) => {
      if (command === "pnpm") return "";
      if (args[0] === "diff")
        return `frontend/${fixture.recordPath}\nREADME.md\n`;
      if (args[0] === "ls-tree")
        return `frontend/CHANGELOG.md\0frontend/${fixture.recordPath}\0`;
      if (args[0] === "show") {
        const spec = String(args[1]);
        const path = spec.slice(spec.indexOf(":") + 1);
        return files.get(path.slice("frontend/".length));
      }
      if (args[0] === fixture.interpretTrailers)
        return `${fixture.implementationTrailer}\n`;
      throw new Error(`Unexpected command ${args.join(" ")}`);
    });
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    await main(["pr", "--", "base-sha", "head-sha", messageFile]);
    expect(output).toHaveBeenCalledWith(fixture.success);
  });
});

describe("automated dependency commit policy", () => {
  const reactBumpMessage = "build(deps): Bump react from 18.3.1 to 18.4.0";
  const packageJsonFile = "package.json";

  it("accepts only the Dependabot subject over frontend dependency metadata", () => {
    const message = "build(deps): Bump stylelint from 18.2.0 to 18.3.0";

    expect(isAutomatedDependencyMessage(message)).toBe(true);
    expect(
      isAutomatedDependencyMessage(
        "build(deps-dev): Bump @testing-library/user-event from 14 to 15",
      ),
    ).toBe(true);
    expect(isAutomatedDependencyMessage("build(ci): update the runner")).toBe(
      false,
    );
    expect(
      validateAutomatedDependencyCommit({
        changedPaths: [packageJsonFile, "pnpm-lock.yaml"],
        message,
      }),
    ).toEqual([]);
  });

  it("rejects unrelated frontend paths, empty changes, and other subjects", () => {
    const findings = validateAutomatedDependencyCommit({
      changedPaths: ["src/App.tsx", packageJsonFile],
      message: "build(deps): tidy the files",
    }).join("\n");

    expect(findings).toContain(
      "Automated dependency commit subject must use build(deps): Bump <package>.",
    );
    expect(findings).toContain(
      "Automated dependency commit cannot change src/App.tsx.",
    );
    expect(
      validateAutomatedDependencyCommit({
        changedPaths: [],
        message: reactBumpMessage,
      }).join("\n"),
    ).toContain("must change dependency metadata");
    expect(
      validateAutomatedDependencyCommit({
        changedPaths: ["docs/engineering/IMPLEMENTATION_WORKFLOW.md"],
        message: reactBumpMessage,
      }).join("\n"),
    ).toContain("cannot change docs/engineering/IMPLEMENTATION_WORKFLOW.md.");
  });
});
