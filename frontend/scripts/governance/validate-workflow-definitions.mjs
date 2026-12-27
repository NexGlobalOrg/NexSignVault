import { execFile } from "node:child_process";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import { HARD_LIMITS } from "@alvarolorentedev/opencode-flowgraph/core";

/**
 * Promise-based execution of the FlowGraph CLI binary.
 *
 * @remarks
 * The CLI runs as a child process so the validator never imports another
 * repository parser.
 *
 */
const execFileAsync = promisify(execFile);

/**
 * Directory containing this governance script.
 *
 * @remarks
 * Default paths resolve from the script location rather than `process.cwd()` so
 * the validator behaves identically from the frontend workspace or root.
 *
 */
const scriptDirectory = dirname(fileURLToPath(import.meta.url));

/**
 * Repository root that owns the project-local FlowGraph definitions.
 *
 * @remarks
 * The frontend workspace runs the validator from `frontend/`, while workflow
 * definitions live in the monorepo-root `.flowgraph/` directory.
 *
 */
const defaultProjectDirectory = resolve(scriptDirectory, "../../..");

/**
 * FlowGraph CLI binary installed by the pinned frontend development dependency.
 *
 * @remarks
 * The standalone CLI needs no OpenCode service, credentials, or global
 * configuration.
 *
 */
const defaultBinaryPath = resolve(
  scriptDirectory,
  "../../node_modules/.bin/flowgraph",
);

/**
 * Maximum wall-clock time allowed for one FlowGraph CLI validation run.
 *
 * @remarks
 * A hung child process is reported as a validation failure instead of blocking
 * the quality gate indefinitely.
 *
 */
const validationTimeoutMilliseconds = 30_000;

/**
 * Maximum stdout buffer accepted from the FlowGraph CLI validation run.
 *
 * @remarks
 * Workflow verdict payloads are small; an oversized payload fails visibly.
 *
 */
const validationOutputLimitBytes = 1024 * 1024;

/**
 * Reports whether a parsed CLI payload exposes a workflow verdict list.
 *
 * @remarks
 * Unexpected payloads are reported as findings instead of throwing.
 *
 * @param payload - Parsed JSON output from the FlowGraph CLI.
 *
 * @returns Whether the payload can be interpreted as validation results.
 *
 */
function hasWorkflowVerdicts(payload) {
  return (
    payload !== null &&
    typeof payload === "object" &&
    Array.isArray(payload.workflows)
  );
}

/**
 * Formats the diagnostics of one invalid workflow verdict.
 *
 * @remarks
 * Valid verdicts produce no finding; missing errors produce a generic finding.
 *
 * @param workflow - Workflow verdict reported by the FlowGraph CLI.
 *
 * @returns Actionable findings for the workflow.
 *
 */
function workflowFindings(workflow) {
  if (workflow.valid === true) return [];
  const errors = Array.isArray(workflow.errors) ? workflow.errors : [];
  if (errors.length === 0) {
    return [`workflows/${workflow.id}: invalid workflow definition.`];
  }
  return errors.map(
    (error) =>
      `workflows/${workflow.id}: ${error.path ?? "document"}: ${error.message ?? "invalid"}`,
  );
}

/**
 * Reports the workflow identifiers the FlowGraph validator marked invalid.
 *
 * @remarks
 * The standalone validator returns its own JSON verdicts; this helper never
 * parses workflow YAML itself.
 *
 * @param payload - Parsed JSON output from the FlowGraph CLI.
 *
 * @returns Actionable findings for invalid or missing workflow verdicts.
 *
 */
export function collectWorkflowFindings(payload) {
  if (!hasWorkflowVerdicts(payload)) {
    return ["FlowGraph CLI returned an unexpected validation payload."];
  }
  if (payload.workflows.length === 0) {
    return [
      `FlowGraph CLI found no workflow definitions in ${String(payload.directory ?? ".flowgraph")}.`,
    ];
  }
  if (payload.workflows.length > HARD_LIMITS.maxWorkflows) {
    return [
      `FlowGraph CLI reported ${payload.workflows.length} workflows, above the supported maximum of ${HARD_LIMITS.maxWorkflows}.`,
    ];
  }
  return payload.workflows.flatMap(workflowFindings);
}

/**
 * Validates every repository workflow with the official FlowGraph CLI.
 *
 * @remarks
 * Validation uses only the pinned dependency and local files; it needs no
 * OpenCode service, credentials, or global configuration.
 *
 * @param options - Validation inputs.
 *
 * @param options.projectDirectory - Directory containing `.flowgraph`.
 *
 * @param options.binaryPath - FlowGraph CLI executable to run.
 *
 * @returns Actionable findings; an empty array means every workflow is valid.
 *
 */
export async function inspectWorkflowDefinitions({
  projectDirectory = defaultProjectDirectory,
  binaryPath = defaultBinaryPath,
} = {}) {
  let stdout;
  try {
    const result = await execFileAsync(
      binaryPath,
      ["--project", projectDirectory, "list", "--json"],
      {
        cwd: process.cwd(),
        timeout: validationTimeoutMilliseconds,
        maxBuffer: validationOutputLimitBytes,
      },
    );
    stdout = result.stdout;
  } catch (error) {
    if (error.code === "ENOENT") {
      return [
        `FlowGraph CLI binary not found at ${binaryPath}; run pnpm install.`,
      ];
    }
    const detail = String(error.stderr ?? error.message ?? error).trim();
    return [`FlowGraph CLI validation failed: ${detail}`];
  }
  let payload;
  try {
    payload = JSON.parse(stdout);
  } catch {
    return [
      "FlowGraph CLI returned output that is not valid JSON; update the pinned version or report the incompatibility.",
    ];
  }
  return collectWorkflowFindings(payload);
}

/**
 * Reports validation findings and returns the resulting process exit status.
 *
 * @remarks
 * Findings name the workflow and the validator diagnostic so the correction is
 * actionable; callers can inject streams for testing.
 *
 * @param options - Reporting inputs.
 *
 * @param options.projectDirectory - Directory containing `.flowgraph`.
 *
 * @param options.binaryPath - FlowGraph CLI executable to run.
 *
 * @param options.stdout - Stream receiving the success message.
 *
 * @param options.stderr - Stream receiving findings.
 *
 * @returns Zero when every workflow is valid, otherwise one.
 *
 */
export async function runWorkflowValidation({
  projectDirectory = defaultProjectDirectory,
  binaryPath = defaultBinaryPath,
  stdout = process.stdout,
  stderr = process.stderr,
} = {}) {
  const findings = await inspectWorkflowDefinitions({
    projectDirectory,
    binaryPath,
  });
  if (findings.length > 0) {
    for (const finding of findings) stderr.write(`- ${finding}\n`);
    return 1;
  }
  stdout.write(
    "FlowGraph workflow definitions passed structural validation.\n",
  );
  return 0;
}

if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  process.exitCode = await runWorkflowValidation();
}
