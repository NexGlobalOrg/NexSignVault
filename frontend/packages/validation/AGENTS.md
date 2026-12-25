# Validation package

- Keep provider-specific validators behind the package's public adapters.
- Normalize validation failures into the shared issue contract.
- Preserve runtime validation and useful diagnostic context.
- Keep application and mock-backend dependencies pointed at public package
  exports rather than provider implementations.
