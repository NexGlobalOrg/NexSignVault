# Validation package

- Keep provider-specific validators behind the package's public adapters.
- Normalize validation failures into the shared issue contract.
- Preserve runtime validation and useful diagnostic context.
- Keep application and mock-backend dependencies pointed at public package
  exports rather than provider implementations.

- Own shared UTC-Z timestamp, date-only, IANA timezone, and user-preference
  schemas; reject offsets and timezone-less absolute values. Follow the
  [UTC and timezone policy](../../docs/engineering/UTC_AND_TIMEZONE.md).
