# Documentation review checklist

- Read the implementation and relevant callers.
- Verify purpose, behavior, parameters, returns, errors, side effects, and
  partial-failure ordering.
- Verify constraints, guarantees, accessibility/security claims, and
  architectural ownership.
- Confirm references and examples are valid.
- Ensure changes update documentation in the same patch.
- Run documentation lint and repository quality gates.
- Never infer semantic accuracy from lint alone.
