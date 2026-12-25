# Code quality policy

Quality findings must be resolved at their root cause. Do not hide, bypass,
ignore, suppress, or weaken findings through comments, configuration, skipped
tests, artificial entry points, reduced thresholds, optional commands, or
success-shaped fallbacks.

Use strict TypeScript, zero-warning ESLint, tested architectural boundaries,
and meaningful documentation. Preserve business behavior and public contracts.
If a genuine tool incompatibility cannot be fixed without changing centralized
policy, report evidence and request approval before changing it.

Declare each external dependency in the workspace that directly imports or
executes it. When Knip reports a dependency as unused, inspect its owning
manifest and trace imports with `pnpm exec knip --trace-dependency <name>`;
never add an artificial import or `ignoreDependencies` entry to retain it.

See [ZERO_VALIDATION_SUPPRESSION.md](./ZERO_VALIDATION_SUPPRESSION.md),
[SOURCE_CODE_DOCUMENTATION.md](./SOURCE_CODE_DOCUMENTATION.md), and
[QUALITY_GATES.md](./QUALITY_GATES.md).
