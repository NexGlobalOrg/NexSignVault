import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

import { HARD_LIMITS } from "@alvarolorentedev/opencode-flowgraph/core";
import { describe, expect, it } from "vitest";

import {
  collectWorkflowFindings,
  inspectWorkflowDefinitions,
  runWorkflowValidation,
} from "#scripts/governance/validate-workflow-definitions.mjs";

/**
 * Project-local directory that holds FlowGraph workflow definitions.
 *
 * @remarks
 * The official FlowGraph CLI reads the same directory in the real repository.
 *
 */
const flowgraphDirectory = ".flowgraph";
/**
 * Valid workflow YAML reused by the positive fixture test.
 *
 * @remarks
 * The file stem matches the workflow name so the FlowGraph loader accepts it.
 *
 */
const validWorkflow = `version: 1
name: valid-workflow
description: "Valid workflow"
entry: a
limits: { max_steps: 3, timeout_seconds: 600 }
nodes:
  a:
    agent: nex-preparation
    next: complete
`;

/**
 * Runs the official FlowGraph validator against temporary workflow fixtures.
 *
 * @remarks
 * The temporary project is removed after the validation finishes, including
 * when the validator rejects a fixture.
 *
 * @param files - Workflow file names mapped to their YAML contents.
 *
 * @returns Findings reported by the official FlowGraph CLI.
 *
 */
async function validateFixtures(files) {
  const fileSystem = process.getBuiltinModule("node:fs");
  const directory = mkdtempSync(join(tmpdir(), "nexsignvault-flowgraph-"));
  try {
    fileSystem.mkdirSync(join(directory, flowgraphDirectory));
    for (const [name, content] of Object.entries(files)) {
      fileSystem.writeFileSync(
        join(directory, flowgraphDirectory, name),
        content,
      );
    }
    return await inspectWorkflowDefinitions({ projectDirectory: directory });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe("FlowGraph workflow validation", () => {
  it("accepts the repository workflows", async () => {
    expect(await inspectWorkflowDefinitions()).toEqual([]);
  });

  it("resolves default paths independently of the working directory", async () => {
    const originalDirectory = process.cwd();
    const directory = mkdtempSync(
      join(tmpdir(), "nexsignvault-flowgraph-cwd-"),
    );
    try {
      process.chdir(directory);
      expect(await inspectWorkflowDefinitions()).toEqual([]);
    } finally {
      process.chdir(originalDirectory);
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("accepts a valid workflow fixture", async () => {
    const findings = await validateFixtures({
      "valid-workflow.yaml": validWorkflow,
    });

    expect(findings).toEqual([]);
  });

  it("rejects malformed YAML", async () => {
    const findings = await validateFixtures({
      "broken.yaml": `version: 1
name: broken
description: Broken: colon in plain scalar
entry: [unclosed
`,
    });

    expect(findings.join("\n")).toContain("broken");
  });

  it("rejects unrecognized schema keys", async () => {
    const findings = await validateFixtures({
      "bad-schema.yaml": `version: 1
name: bad-schema
entry: a
limits: { max_steps: 3, timeout_seconds: 600 }
nodes:
  a:
    agent: nex-preparation
    next: complete
    unknownField: true
`,
    });

    expect(findings.join("\n")).toContain('Unrecognized key: "unknownField"');
  });

  it("rejects unresolved route targets", async () => {
    const findings = await validateFixtures({
      "bad-route.yaml": `version: 1
name: bad-route
entry: a
limits: { max_steps: 3, timeout_seconds: 600 }
nodes:
  a:
    agent: nex-preparation
    routes: { approved: missing-node, blocked: fail }
`,
    });

    expect(findings.join("\n")).toContain(
      'transition target "missing-node" is neither a node nor a terminal',
    );
  });

  it("rejects invalid workflow references", async () => {
    const findings = await validateFixtures({
      "bad-call.yaml": `version: 1
name: bad-call
entry: call
limits: { max_steps: 3, timeout_seconds: 600 }
nodes:
  call:
    workflow: no-such-workflow
    routes: { complete: complete, fail: fail }
`,
    });

    expect(findings.join("\n")).toContain("workflow not found");
  });

  it("rejects recursive workflow calls", async () => {
    const findings = await validateFixtures({
      "bad-cycle.yaml": `version: 1
name: bad-cycle
entry: call
limits: { max_steps: 3, timeout_seconds: 600 }
nodes:
  call:
    workflow: bad-cycle
    routes: { complete: complete, fail: fail }
`,
    });

    expect(findings.join("\n")).toContain(
      'recursive workflow call to "bad-cycle"',
    );
  });

  it("reports a missing FlowGraph CLI binary", async () => {
    const findings = await inspectWorkflowDefinitions({
      projectDirectory: tmpdir(),
      binaryPath: "/nonexistent/flowgraph",
    });

    expect(findings.join("\n")).toContain("FlowGraph CLI binary not found");
  });

  it("reports when no workflows are discovered", async () => {
    const directory = mkdtempSync(
      join(tmpdir(), "nexsignvault-flowgraph-empty-"),
    );
    try {
      const findings = await inspectWorkflowDefinitions({
        projectDirectory: directory,
      });
      expect(findings.join("\n")).toContain("no workflow definitions");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

/**
 * Captures stream output written by the reporting helper.
 *
 * @remarks
 * The returned object exposes the accumulated text for assertions.
 *
 * @returns A writable-like stream with a text accessor.
 *
 */
function captureStream() {
  let text = "";
  return {
    write(chunk) {
      text += String(chunk);
    },
    get text() {
      return text;
    },
  };
}

describe("FlowGraph validation reporting", () => {
  it("reports validator verdict edge cases", () => {
    expect(collectWorkflowFindings(null)).toEqual([
      "FlowGraph CLI returned an unexpected validation payload.",
    ]);
    expect(collectWorkflowFindings({ workflows: [] }).join("\n")).toContain(
      "found no workflow definitions in .flowgraph",
    );
    expect(
      collectWorkflowFindings({
        workflows: Array.from({ length: HARD_LIMITS.maxWorkflows + 1 }, () => ({
          id: "w",
          valid: true,
        })),
      }).join("\n"),
    ).toContain("above the supported maximum");
    expect(
      collectWorkflowFindings({
        workflows: [
          { id: "missing-errors", valid: false },
          { id: "empty-error", valid: false, errors: [{}] },
        ],
      }),
    ).toEqual([
      "workflows/missing-errors: invalid workflow definition.",
      "workflows/empty-error: document: invalid",
    ]);
  });

  it("reports non-JSON validator output", async () => {
    const fileSystem = process.getBuiltinModule("node:fs");
    const directory = mkdtempSync(
      join(tmpdir(), "nexsignvault-flowgraph-bin-"),
    );
    const binaryPath = join(directory, "fake-flowgraph");
    try {
      fileSystem.writeFileSync(binaryPath, "#!/bin/sh\necho not-json\n");
      fileSystem.chmodSync(binaryPath, 0o755);
      const findings = await inspectWorkflowDefinitions({
        projectDirectory: directory,
        binaryPath,
      });
      expect(findings.join("\n")).toContain("not valid JSON");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("reports a failing validator process", async () => {
    const findings = await inspectWorkflowDefinitions({
      projectDirectory: tmpdir(),
      binaryPath: process.execPath,
    });
    expect(findings.join("\n")).toContain("FlowGraph CLI validation failed");
  });

  it("writes findings and returns a failure status", async () => {
    const stdout = captureStream();
    const stderr = captureStream();
    const status = await runWorkflowValidation({
      projectDirectory: tmpdir(),
      stdout,
      stderr,
    });
    expect(status).toBe(1);
    expect(stderr.text).toContain("found no workflow definitions");
    expect(stdout.text).toBe("");
  });

  it("writes the success message and returns zero", async () => {
    const stdout = captureStream();
    const stderr = captureStream();
    const status = await runWorkflowValidation({ stdout, stderr });
    expect(status).toBe(0);
    expect(stdout.text).toContain("passed structural validation");
    expect(stderr.text).toBe("");
  });
});
