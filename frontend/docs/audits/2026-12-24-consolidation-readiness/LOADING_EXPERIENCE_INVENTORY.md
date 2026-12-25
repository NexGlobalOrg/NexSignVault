# Loading experience inventory

This is a source-based inventory of identified UI-facing asynchronous flows,
not proof that every runtime path, transition, or viewport has been validated.
The application owns request state and translated copy; Nex UI provides
generic primitives without starting these requests. See the
[async feedback policy](../../engineering/ASYNC_FEEDBACK.md).

The source review traced the application's `useQuery`, `useMutation`,
bootstrap initialization, and request adapters to their presentation
boundaries. The profile menu also persists a language change through the
session port before applying it to the translation engine.
Nex UI's loading props are consumer-controlled rather than network operations.

| Repository / operation                               | Pending source and presentation                                                                                                                              | Scope, transition, accessibility, and errors                                                                                                                                                               | Evidence and limitations                                                                                                                                                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NexSignVault / startup and mock worker               | Translation initialization and optional worker startup; localized `LoadingState`.                                                                            | Whole application is unavailable; startup error becomes an alert.                                                                                                                                          | `src/main.tsx` and `src/main.test.tsx`; initialization timing and both locales have unit coverage.                                                                                                                   |
| NexSignVault / envelope collection initial load      | TanStack Query `isPending`; dashboard metrics, recent table, attention list, and listing table use placeholders.                                             | Inert skeletons and busy regions replace unavailable data; no ordinary global fetch banner. Paused and terminal errors remain explicit.                                                                    | `src/app/hooks/use-envelope-list-query.ts`, `src/app/components/EnvelopeQueryStatus.tsx`, dashboard and listing unit tests. Geometry and screen-reader behavior need manual verification.                            |
| NexSignVault / list page, sort, filter, and search   | New query key starts a fresh request; input search also has a 250 ms debounce. Table skeletons estimate row count and inert placeholders reserve pagination. | Previous-key rows and errors are hidden during unsettled searches. Same-key refresh preserves data; sorting retains header focus and removed pagination controls transfer focus to their persistent group. | Unit tests cover debounce, late search responses, row estimates and focus. A 25-row sort and keyboard navigation to a five-row final page were inspected manually; other sizes and empty results require validation. |
| NexSignVault / paused or failed collection and retry | Query pause, error code, and fetching state.                                                                                                                 | Connection message or localized alert appear only on envelope-dependent sections; retry becomes busy while fetching.                                                                                       | `src/app/components/EnvelopeQueryStatus.tsx` and unit tests; a local HTTP fixture demonstrated error-to-empty recovery. Other network conditions remain unverified.                                                  |
| NexSignVault / global search                         | Input debounce and a workspace-keyed TanStack query; command-search result state is contextual.                                                              | Latest unsettled input hides previous envelope results; request signals are forwarded; failure offers retry.                                                                                               | Unit tests, a 320px manual sample, and local HTTP failure-to-empty recovery cover selected paths. Other races and dimensions remain unverified manually.                                                             |
| NexSignVault / create draft                          | React Hook Form submission awaits the create mutation and query invalidation.                                                                                | Duplicate submission and dismissal are blocked during validation or the request; errors remain in the form, and success navigates and announces a toast.                                                   | Unit tests and manual samples cover blocked requests and isolated mock success, including pending status, restored focus, and the resulting row. HTTP server success remains unverified.                             |
| NexSignVault / envelope detail and workspace menu    | Detail uses the selected display model; session data supplies workspace memberships and identity.                                                            | Workspace switching updates the active scope; initial session loading still shows textual profile and workspace fallbacks.                                                                                 | `src/modules/envelopes/presentation/components/EnvelopeDetailModal.tsx`, `src/app/components/AppMenuPopovers.tsx`; shell loading still needs contextual review.                                                      |
| Nex UI / reusable loading surfaces                   | Consumer-supplied state drives skeletons, table busy state, buttons, spinners, progress, and motion preferences.                                             | The package does not own application requests; skeleton geometry is decorative and structured regions supply accessible labels.                                                                            | `src/components/feedback/`, `src/components/data-display/`, and `src/motion/motion.css`; manual theme, responsive, and motion matrices remain open.                                                                  |

The mock service applies latency at its boundary, not in presentation code.
Actual fast, slow, failed, concurrent, repeated, and interrupted request
combinations have not all been manually verified. Unit tests do not establish
browser geometry or visual transition quality.

The document library now uses a localized Nex UI `SkeletonList` during initial
collection loading. Tests cover its busy region, noninteractive placeholders,
replacement with results and preservation of cached rows during refresh.
PDF content retrieval and page rendering also use a document-shaped skeleton,
with the canvas hidden until ready; focused unit tests cover pending, success,
error and cancellation. Preview and upload visuals remain to be audited manually.

Template and contact collections use a workspace-owned card composition built
from Nex UI primitives. Their scoped query state distinguishes an empty
successful result from an unavailable result, retains same-query data during
refresh, and cancels superseded list requests. Unit tests cover busy semantics,
filter and workspace changes, delayed responses, success and failures. Card
geometry and transitions still require manual theme and viewport inspection.
Their query cache retains at most 20 scopes. A later request supersedes an
earlier one, including manually triggered refreshes; a refresh started by an
obsolete scope cannot alter the active scope. Unit tests cover these races and
cache eviction.

The local Nex UI 0.9.3 skeleton, table and multi-select statuses are outside
their busy regions, and standalone loading messages do not mark themselves
busy. Unit tests verify this structure; actual announcement timing with assistive
technology remains unverified.

Select and MultiSelect replace their trigger chevrons with decorative pending
spinners while options load. Consumers own the operation and localized
loading message; the trigger stays usable to inspect the pending options.

Explicit retries retain their originating query's error while pending; search
retry returns focus to its input. Unit tests cover pending feedback, success,
and isolation after a search or workspace key changes. A manual search retry
against a browser-blocked local endpoint retained the alert and disabled action
with a localized status. This was a transport failure, not a real HTTP error
or a recovery test.

A separate temporary loopback fixture returned HTTP 403 followed by valid
empty 200 responses: both collection and search retries recovered. An empty
collection remained visible during a delayed, visibility-triggered refresh.
In another delayed local refresh with one populated row at 1024×768, that
row and pagination remained visible; the table and pagination rectangles
matched before, during, and after the request. The integrated browser's
visibility state was overridden, so real tab-focus behavior remains unverified.

An empty dashboard previously moved the activity panel by 82px at a sampled
1024px viewport. The recent and attention panels now reserve minimum space
based on their placeholder rows, while allowing content to grow. At sampled
widths of 320px, 768px and 1024px, their rectangles and the activity panel's
position matched before and after that empty response. Other data, translations,
zoom levels and viewports are not covered by this observation.
