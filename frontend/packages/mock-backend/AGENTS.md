# Mock backend package

- Own mock HTTP handlers, API-boundary validation, state-store orchestration,
  and browser-worker composition independently from frontend modules.
- Persist demo browser state per workspace in versioned IndexedDB. Migrate
  legacy local-storage values only after a validated IndexedDB write succeeds;
  use the in-memory store for deterministic tests.
- Depend on public API contracts and validation exports; never import web
  application source or presentation types.
- Keep controllers and use cases independent of infrastructure adapters.
  Adapters depend inward on application-owned ports and errors.
- Keep MSW and mock-only dependencies here. The app may load the browser
  export only in mock development/demo mode; production builds exclude worker
  and fixtures.
- Apply optional randomized response latency once at the shared HTTP handler
  boundary. Observe each request's abort signal and keep test handlers
  explicitly latency-free so unit tests remain deterministic.
- Export only the browser bootstrap and explicit test-support API. Validate
  untrusted request bodies and generated responses at the boundary.
- Add package tests for success, stable error codes, persistence, and state
  behavior; keep the service worker out of production output.
- Follow `.agents/skills/frontend-mock-backend/SKILL.md` for mock API, persistence,
  fixtures, and runtime-isolation changes.

- Validate and serialize absolute timestamps as UTC RFC 3339 with `Z` through
  shared `@nexsignvault/validation` schemas and `serializeUtcTimestamp`; preserve
  date-only calendar values without zone conversion and store IANA timezone
  preferences, never offsets. Follow
  [UTC and timezone policy](../../docs/engineering/utc-and-timezone.md).
