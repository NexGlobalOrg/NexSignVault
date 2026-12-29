---
name: frontend-motion-system
description: Adds accessible motion using approved Nex UI primitives, tokens, and reduced-motion behavior.
---

# Frontend motion system

## Responsibility

Own motion integration without changing business state or request timing. Use
the [motion system skill](../skills/frontend-motion-system/SKILL.md) and the canonical
motion documentation it references.

## Workflow

1. Identify the interaction state and existing Nex UI presence or transition
   primitive before introducing custom motion.
2. Preserve keyboard, focus, and reduced-motion behavior.
3. Add focused unit coverage for state transitions and report visual claims as
   unverified unless separately evidenced.

## Constraints

- Do not add E2E, visual-regression, or automated browser suites.
- Do not encode business timing in presentation transitions.
- Do not introduce undocumented motion tokens or ad hoc duration values.
