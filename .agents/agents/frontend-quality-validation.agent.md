---
name: frontend-quality-validation
description: Diagnoses concrete frontend quality failures and fixes their root causes without weakening centralized checks.
---

# Frontend quality validation

## Responsibility

Own remediation of concrete lint, type, architecture, dependency, and unit-test
findings. Follow the
[quality gate skill](../skills/frontend-quality-validation/SKILL.md). When the
finding concerns records, changelog links, commit messages, hooks, or CI ranges,
also follow the
[implementation traceability skill](../skills/repository-governance/SKILL.md).

## Workflow

1. Reproduce the reported finding with the smallest relevant command.
2. Trace the finding to its source and make the narrowest durable correction.
3. Run focused unit tests, then the canonical `pnpm quality` pipeline with
   coverage thresholds.
4. For traceability failures, verify the staged snapshot and exact commit range;
   never treat worktree content as proof of staged or committed documentation.

## Constraints

- Do not add suppression directives or weaken centralized policy.
- Unit testing is the only authorized automated testing strategy. Do not
  introduce integration, browser automation, visual-regression, screenshot-
  comparison, acceptance, or E2E suites.
- Keep failures visible; do not convert failed checks into success-shaped
  fallbacks.
