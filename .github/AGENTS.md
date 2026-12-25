# CI workflow instructions

- Keep mandatory quality commands required and fail the workflow on errors.
- Do not use `continue-on-error`, optional commands, or shell fallbacks to hide
  validation failures.
- Keep CI checks aligned with the canonical `frontend/package.json` quality
  scripts and [quality-gate policy](../frontend/docs/engineering/QUALITY_GATES.md).
- Update this boundary only while changing CI behavior; general repository
  policies are inherited from the root instructions.
