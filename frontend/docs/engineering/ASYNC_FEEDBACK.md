# Asynchronous interaction feedback

The frontend composes pending, refresh, retry, pause, and failure feedback from
TanStack Query state and public `@nex-ui/react` primitives. The application owns
request state, translations, business outcomes, and retry policy; Nex UI owns
generic presentation and accessibility behavior.

## Skeleton loading first

Every new asynchronous content component must provide a contextual skeleton
unless a different loading representation is explicitly justified by the
operation. Every new page defines initial loading, background refresh, success,
empty and error states; incomplete loading behavior prevents feature
completion. Use action-level feedback for submissions and real progress for
measurable transfers rather than replacing them with content placeholders.
Static checks cannot establish whether a skeleton matches rendered content:
verify geometry, themes, motion and accessibility through manual inspection.

## Collection queries

- Pass TanStack Query's `AbortSignal` through the application port to the HTTP
  adapter. Query cancellation must remain cancellation, not become a timeout or
  a user-facing API failure. Keep the independent request timeout normalized.
- Distinguish no-data pending state from background fetching, retry, and paused
  queries. Place ordinary loading feedback in the affected content or action,
  not in a second page-level banner. Report paused connectivity and failures
  where the affected collection is visible.
- For predictable content, use the public Nex UI `SkeletonText`, `SkeletonList`,
  `SkeletonGrid`, or `SkeletonTable` compositions. Keep business-specific
  layout and localized loading labels in this frontend; do not make placeholder
  rows focusable or expose them as selectable options.
- Show skeletons only before the current query has data. Preserve cached rows,
  counts, and pagination during refresh and after a refresh failure. Never
  present an empty state for a query that is still pending or failed without
  data. The dashboard metrics, attention items, and recent-envelope table
  currently share one envelope query, so they cannot settle independently
  without a separate API capability.
- Reserve the pagination area with inert placeholders when the current query
  has no result. Do not invent totals or expose controls for an unavailable
  page. Switching query keys does not retain rows from the previous key;
  previously observed row count may inform placeholder geometry without
  presenting old records as current results. Preserve sort-header focus; if
  focused pagination controls are removed, transfer focus to their persistent
  labelled group without displaying the previous range.
- Use Nex UI's opt-in table-body reveal for loaded rows where an opacity
  transition improves continuity. The transition must not delay data,
  interaction, error handling, or replacement by a newer loading state.
- Use a localized, busy action for an explicit retry. Keep an existing error
  visible until the retry settles rather than replacing it with a second
  global loading banner. Scope retained feedback to the query key so another
  filter or workspace cannot inherit it; global search returns focus to its
  input while its retry action is busy.
- Debounce transient envelope search input before it becomes a server query;
  clear superseded timers and let query cancellation stop obsolete requests.
  Hide previous-query rows, counts, pagination, and errors while the immediate
  listing search differs from the settled query. When the result region
  already announces pending data, do not add a second search-input status.

## Mutations and localization

- Derive the create button's pending state from React Hook Form submission
  state. The pending button must prevent another submit, retain its accessible
  name, and announce a localized operation label. Icon-only loading actions
  retain their accessible name while replacing the glyph with one spinner.
- Guard the form submission itself synchronously, including validation, so
  repeated submit events cannot bypass the disabled button. Release the guard
  when validation or the request settles so a failed submission can be retried.
- Keep submitted form values on failure and leave server errors visible.
- Use a standalone spinner only for genuinely unstructured work; use
  indeterminate progress only when progress cannot be measured and
  determinate progress only for a real measurable value.
- Keep all user-visible loading, retry, connection, and creation copy in every
  supported locale.

## Mock response latency

The mock worker applies one configurable randomized delay before processing
each intercepted list, search, or create request. Mock mode defaults to an
inclusive range of 1,000–4,000 milliseconds so content loading behavior is
observable. `VITE_MOCK_LATENCY_ENABLED`, `VITE_MOCK_LATENCY_MIN_MS`, and
`VITE_MOCK_LATENCY_MAX_MS` are validated only in mock mode; setting enablement
to `false` disables the wait. The delay is confined to the development/demo
MSW boundary and observes request cancellation. Unit handlers explicitly
disable latency, so package tests remain deterministic and do not wait.

## Verification

Cover initial load, background refresh with cached content, offline pause,
retry, request cancellation versus timeout, terminal errors without false
empty states, and delayed duplicate submission with isolated unit tests. Use
the manual component preview to inspect real layout, accessibility, and
responsive behavior; browser automation is not an authorized automated test
strategy.

The [loading inventory](../audits/2026-12-24-consolidation-readiness/LOADING_EXPERIENCE_INVENTORY.md)
records reviewed operations and remaining unverified behavior.
