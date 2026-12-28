# Asynchronous interaction feedback

The frontend composes pending, refresh, retry, pause, and failure feedback from
TanStack Query state and public `@nex-ui/react` primitives. The application owns
request state, translations, business outcomes, and retry policy; Nex UI owns
generic presentation and accessibility behavior.

## Mandatory loading-state standard

Every asynchronous API operation must provide loading feedback throughout its
actual execution lifecycle. Apply these rules to every page, collection, form,
dialog, card, dashboard, table, searchable select, dropdown, and action:

1. Derive all loading, success, empty, and error state from the real query,
   mutation, form-submission, or port promise. Never fabricate loading state or
   request completion with `setTimeout`, `setInterval`, or a local timer;
   `nexsignvault/no-simulated-async-delay` rejects timer-in-Promise delays in
   frontend source.
2. Show a contextual Nex UI skeleton for an initial read or a new query key
   without data. Match column, row, card, section, padding, alignment, and
   control geometry to the loaded content.
3. During background collection revalidation, preserve cached rows, counts,
   filters, search, sort, pagination, page size, focus, and interaction context.
   Pass the actual `isFetching` state to tables and expose busy regions instead
   of replacing cached content with skeletons or resetting controls.
4. Show button loading indicators with localized labels for every asynchronous
   action. Use Nex UI `Button` loading, `DropdownMenu` item loading,
   `AlertDialog` confirmation loading, `FileDropzone` disabled state,
   `AsyncSelect` loading messages, and `CommandSearch` status feedback instead
   of isolated spinners. Prevent duplicate activation with the component's
   disabled/loading state and a synchronous form or action guard that releases
   after settlement.
5. Keep searchable selects, dropdowns, dialogs, forms, dashboards, cards, and
   tables in distinct loading, success, empty, and error states. An error or
   settled unavailable state must never show a loading skeleton or empty copy.
   Retry actions show loading and block duplicate retries until the real
   request settles.
6. Preserve layout stability: reserve loading geometry, avoid full-page
   reloads and interface flicker, and transition between states through Nex UI
   motion/presence behavior using semantic tokens. Respect light, dark, system,
   accessible busy/status/alert semantics, and reduced-motion preferences.
7. Cover initial loading, background revalidation, search pending, button
   pending, duplicate prevention, success, empty, and error transitions with
   focused unit tests. Review the rendered states before completion; unit tests
   and static checks do not replace visual self-review.

## Skeleton loading first

Every new asynchronous content component must provide a contextual skeleton
unless a different loading representation is explicitly justified by the
operation. Every new page defines initial loading, background refresh, success,
empty and error states; incomplete loading behavior prevents feature
completion. Use action-level feedback for submissions and real progress for
measurable transfers rather than replacing them with content placeholders.
Static checks cannot establish whether a skeleton matches rendered content:
verify geometry, themes, motion and accessibility through manual inspection.

## Blocking startup

The entry document provides a lightweight branded indeterminate fallback before
the main bundle loads. Its text and branding are injected from the same locale
and theme resources used by React. It follows the stored theme and locale,
respects reduced motion, and offers retry if the entry module fails or stalls.
Keep its pre-React preference resolution aligned with the Nex UI theme and
application locale adapters. The hosting Content Security Policy must permit the
entry document's inline initialization scripts.

Once React mounts, a centralized initialization coordinator owns the actual
required startup operations: local preference application, configuration
validation, translation initialization, conditional mock backend startup,
session restoration (the current authentication/session-provider operation and
essential initial API request), and workspace context resolution. The
coordinator tracks each operation as pending, running, completed, or failed,
runs independent operations in parallel and dependency-ordered operations
sequentially, and derives progress only from completed required operations; it
never advances progress with timers or fabricated increments. The shared Nex UI
SplashScreen consumes the observable snapshot, shows a localized current-stage
message and measured progress (or indeterminate feedback when progress is not
measurable), and shows localized recovery with retry when an operation fails or
times out. Completed operations are preserved across retries, and aborts/timeouts
prevent indefinite splash visibility. The shell mounts only after required
operations complete, with the restored session query cache already seeded; the
splash exits automatically. Authenticated session failures do not reveal cached
workspace content. Nonessential background requests (envelope list, dashboard
attention, and other feature data) start after shell readiness with contextual
skeletons and never block splash dismissal. Future backend implementations use
the same session port and workspace context contract without changing splash
presentation.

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
- For non-React-Hook-Form collection actions, use the shared pending-action
  guard at the form or record boundary. Keep the pending label and disabled
  state on the affected controls, preserve entered values after recoverable
  failure, and leave unrelated records available.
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

The historical loading inventory was removed with the owner-authorized
implementation-history reset. Verify affected operations directly with the
isolated unit cases above and record current results in the implementation
record.
