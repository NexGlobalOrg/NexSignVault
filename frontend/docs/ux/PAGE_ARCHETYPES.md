# NexSignVault page archetypes

Reuse these structures before inventing a route-specific layout. These are
product composition standards, not claims that every listed capability or
route already exists.

## Shared page frame

- Put route content in the shared application shell and use Nex UI `PageHeader`
  with optional eyebrow, title, concise description, and one page-level primary
  action.
- Keep search and filters together immediately before their resources.
- Align content to the same container and spacing rhythm. At narrow widths,
  stack header actions and wrap controls rather than shrink or overflow them.
- Use the exact same loading, empty, and error conventions as the resource
  being replaced. Preserve workspace scope, query state, locale, and theme.

## Container and density rules

Choose the smallest container that still exposes the information needed to
decide: a table for stable, comparable fields, a compact list for ordered
entries, cards only for a few resource-specific facts, and a detail view when
context matters. Avoid oversized spacing or hero panels that push the working
collection below the fold. Apply the canonical
[design quality requirements](./GUIDELINES.md#design-quality-requirements) for
density, hierarchy, typography, action emphasis, accent restraint, responsiveness,
skeleton parity, dimensions, and theme compatibility. Record any archetype
capability that is documented but not yet implemented rather than presenting a
placeholder as complete.

## Archetype catalog

| Page                | Structure and actions                                                                                                                                                                                                             | Responsive, state, and accessibility requirements                                                                                                                                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard           | Greeting/header; a limited set of actionable metrics; recent activity or high-priority resources. One primary action for the most common next step.                                                                               | Metrics stack; activity remains ordered and readable. Each metric has a label, value, and unit; loading uses matching skeletons, and no-data/error states explain recovery.                                                                                                              |
| Resource listing    | Shared header; one primary create/upload action; search and relevant filters; count; table or card/list collection; contextual record actions; pagination.                                                                        | Use a table only for comparable columns, define column minimum widths and align header/body, contain horizontal scroll, and reflow pagination. Cards have padding, metadata hierarchy, and wrapped action groups. Preserve cached results while refreshing.                              |
| Resource detail     | Identity/status header; key summary; grouped document, recipient, or activity sections; one main next action; secondary operations in a menu or quiet group.                                                                      | Long names wrap or truncate with access to the full value. Include not-found, loading, and recoverable request errors; headings, metadata, and actions are keyboard navigable.                                                                                                           |
| Creation form       | Short task uses a Dialog launched from the page action; larger or contextual creation uses a dedicated page. Group visible labels, field help, and validation; place submit/cancel in a separated footer.                         | Dialog fits within the viewport and retains reachable actions. Submit is primary, cancel is quiet. Pending state prevents duplicate submission; failure retains input and gives a recovery path.                                                                                         |
| Editing form        | Open a dedicated Dialog for a short, focused edit or a dedicated page for complex or extensive edits; never edit persisted entities inside a listing row or card. Populate current values and group save/cancel in the footer.    | Reflow fields to one column on narrow screens. Protect unsaved changes, keep the editor open on failure, restore focus after close, and refresh the collection after success.                                                                                                            |
| Settings            | One `PageHeader`; compact preference sections separated by subtle borders; shared rows with a visible label, concise description when needed, and one aligned Nex UI control; labelled selectors and compact associated previews. | Desktop controls share one aligned column with consistent width, height, padding, and gaps; stack label, description, and control naturally on mobile. Do not squeeze unrelated groups into columns; explain security or destructive effects and announce pending, success, and failure. |
| Multi-step workflow | Dedicated route or fully scoped dialog; one task per step, progress, back/continue, review summary, explicit final submission.                                                                                                    | Preserve values across steps; announce progress, support keyboard and touch, and show retry/recovery without fake completion.                                                                                                                                                            |
| Document viewer     | Document title and status; stable viewer toolbar; content canvas; close/download and page/zoom controls.                                                                                                                          | Constrain canvas and keep its scrolling inside the viewer. Supply keyboard alternatives and an accessible original/download path if the render is an image.                                                                                                                              |
| Rich-text editor    | Focused editor canvas; compact formatting toolbar; save/publish controls; contextual selection tools.                                                                                                                             | Toolbar remains reachable without hover; keyboard operations and focus are visible. Explain unsaved changes and failure recovery.                                                                                                                                                        |
| Workflow editor     | Large canvas with distinct node inspector and a separate save/publish area. Keep navigation controls distinct from node-specific operations.                                                                                      | Support keyboard alternatives to drag, accessible node names, contained pan/zoom, and a clear empty/error state. Do not expose a decorative nonfunctional canvas.                                                                                                                        |
| Empty state         | Keep page heading and filters; state what is absent and provide one relevant next step only when available.                                                                                                                       | Use a concise heading and explanation, avoid dead-end blank space, and do not duplicate the page's primary action unnecessarily.                                                                                                                                                         |
| Error state         | Keep page identity and explain the failed operation in context; offer retry only if safe and meaningful.                                                                                                                          | Use alert/status semantics, preserve existing data when possible, and expose an accessible retry action. Do not render an empty state alongside a failed request.                                                                                                                        |
| Authentication      | Minimal, focused task with necessary identity fields and recovery; omit the authenticated shell until the flow requires it.                                                                                                       | Support password managers, keyboard access, visible labels, error recovery, and narrow-screen reflow. Product requirements define the actual auth journey.                                                                                                                               |

## Resource-management pattern

Documents, contacts, templates, envelopes, workflows, bulk-send operations, and
workspace members use the listing archetype when a real product contract
supports them:

1. Heading communicates entity and purpose; one create/import action is
   visually primary.
2. Search, filters, and sort are grouped and remain available at mobile widths.
3. A list prioritizes display name, relevant type/status, dates, and useful
   summary metadata. Keep raw IDs in details, not as the leading content.
4. Record actions are concise and contextual. Group a few quiet actions or use
   an existing menu when the set is long; destructive actions are distinct.
5. Pagination reports the visible range, remains aligned, and wraps/reflows.
6. Initial loading, background refresh, empty, error/retry, and mutation-pending
   states are explicit and preserve context.

## Current evidence

Contacts, documents, envelopes, templates, dashboard, and secondary navigation
have rendered screenshots under the session's temporary capture directory.
Those captures are point-in-time desktop evidence, not proof of every state,
viewport, or theme. Unimplemented workflow/bulk-send/auth/editor archetypes
remain standards for approved future requirements, not implemented product
claims.
