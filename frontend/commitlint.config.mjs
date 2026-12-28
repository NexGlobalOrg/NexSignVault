/**
 * Frontend workspace Commitlint entry point.
 *
 * @remarks
 * The authoritative Commitlint configuration lives at the repository root so
 * every repository-wide Git hook and validation command uses one file. This
 * re-export lets the frontend-managed Commitlint binary and tooling resolve
 * that root configuration through the supported frontend workspace location.
 *
 */
export { default } from "../commitlint.config.mjs";
