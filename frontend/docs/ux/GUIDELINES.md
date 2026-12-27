# NexSignVault UX guidelines

Apply these criteria before choosing markup or beginning a page-specific
implementation. Apply the concrete, measurable token-backed standards below to produce a
dense, neutral, task-first SaaS interface. Resend is a principle reference for
restraint and hierarchy, not a source for copied branding, assets, or product
structure.

## Decide from the user's task

1. State the user's primary objective and the one action that advances it.
2. Identify the minimum information needed to choose or complete that action.
3. Choose a table for stable, comparable fields; a card grid for a few
   resource-specific facts; a list for ordered, compact entries; and a
   dedicated detail view when context or related sections matter.
4. Choose interaction scope by task size: a Dialog for a short, focused edit or
   confirmation; a dedicated page for long, contextual, or multi-step work.
   Never edit a persisted business entity directly inside a listing row, card,
   or other read-only presentation container. Do not place a large create or
   edit form inline merely to avoid deciding.
5. Define loading, refresh, success, empty, and recoverable failure before
   wiring the UI. Keep existing data during background refresh and preserve
   entered form values after recoverable failure.
6. Check keyboard, touch, accessible names, visible field labels, focus entry
   and restoration, long text, and narrow layouts before considering the
   interaction complete.

If a choice changes business rules, authorization, workflow meaning, or a
public API contract, do not invent it; record the conflict or limitation.

## Hierarchy and information

- Use one page-level primary action for the page's main task. A selected filter
  may use a selected visual state, but it is not a second command action.
- Secondary actions use reduced emphasis. Put low-frequency contextual
  operations in an existing action menu; otherwise group concise secondary
  buttons with consistent spacing.
- Use destructive styling only for irreversible/destructive outcomes.
  Archive/restore is reversible and should not imitate permanent deletion.
- Keep cancel subordinate to confirmation. Label icon-only controls
  accessibly and provide discoverable descriptions.
- Show resource name, relevant type/status, size, and dates before technical
  identifiers. Do not put an entire filename in a visible action label when
  the adjacent resource already establishes context; keep a resource-specific
  accessible name when repeated controls need disambiguation.
- Use progressive disclosure for UUIDs and infrequent technical metadata.
  Do not repeat the same resource name in title, action labels, and metadata.

## Resource-management standard

Use the [resource archetype](./PAGE_ARCHETYPES.md#resource-management-pattern) for
documents, contacts, templates, envelopes, workflows, bulk-send jobs, and
workspace members when the product contract supports them. It defines a clear
heading, short description, one prominent page action, search/filter toolbar,
structured resources, consistent metadata, contextual actions, pagination,
and loading/empty/error recovery. Do not show entities or actions as
implemented when no functioning contract exists.

## Visual and interaction standards

- Consume public `@nex-ui/react` controls, semantic tokens, motion, table,
  pagination, and feedback APIs. Do not recreate generic primitives in
  application CSS or import another component library.
- Use consistent padding, gaps, typography, alignment, and restrained color.
  Accent color communicates the primary task or a real selected state, not
  every available action.
- Let layouts shrink and reflow. Use min-width-safe grid/flex children; wrap
  actions; give tables effective minimum widths and aligned headers/cells;
  contain horizontal scrolling inside the table; reorganize pagination instead
  of compressing it.
- Test light, dark, system, and configured workspace branding through
  semantic tokens. Respect reduced motion and preserve stable geometry while
  controls load or change state.
- Every operation has intentional hover, focus, active, selected, disabled,
  loading, success, and error behavior where applicable. No empty handlers,
  fake success, dead navigation, or unimplemented exposed control.
- Use visible labels and field-associated validation. Keep one primary submit
  action; retain entered values on recoverable errors; cancellation closes
  without silently submitting.

## Design quality requirements

These requirements are the canonical design-quality checklist for every new or
changed screen. Apply them during composition and verify them in the visual
self-review below. They extend the decision criteria above; they do not replace
them or create a second design system.

### Dense task-first SaaS composition

Compose a dense, calm, task-first workspace: a clear page title, one primary
action, compact supporting metadata, and content aligned to the shared page
container. Resend is a visual quality reference for hierarchy, restraint, and
density; do not copy its branding, assets, product structure, or copy.

### Information density

Show the information needed to decide and act; omit decorative filler. Prefer
compact rows, grouped metadata, and short labels over oversized hero sections,
multi-line marketing copy, or empty regions that push work below the fold.
Section rhythm follows shared tokens such as `--nex-layout-section-gap` instead
of arbitrary large margins.

### Visual hierarchy

Establish one dominant page title, a single primary action per context, and
subordinate secondary and contextual actions. Use the existing typography scale
and weight contrast; do not render metadata, labels, and actions at competing
sizes or make everything bold. Keep the resource name the strongest content in
a row or card.

### Cards, tables, lists and containers

Choose the container from the data: a table for stable, comparable fields; a
compact list for ordered entries; cards only for a small number of
resource-specific facts; a detail view when context matters. Never wrap every
section in a card. Cards use deliberate padding and consistent internal gaps.
Reuse `PageHeader` and the shared page container rather than inventing
page-specific width and offset rules.

### Spacing, alignment and typography

Use semantic spacing, radius, and type tokens from Nex UI for padding, gaps,
and sizes, and align controls and metadata to a shared baseline. Do not
introduce one-off pixel offsets, arbitrary font sizes, or local type scales
that disagree with the shared tokens. Actions in the same row share height,
gap, and alignment.

Component internal padding is mandatory for any component containing content:
text, icons, avatars and action buttons must keep adequate separation from
component boundaries and neighbours; horizontal and vertical padding must use
approved semantic spacing tokens; long text must truncate or wrap gracefully
without collapsing padding or overlapping actions; and interactive/loading
states must preserve dimensions, padding and alignment across desktop, mobile,
light and dark themes. Arbitrary spacing values and page-specific workarounds
are prohibited—fix shared defaults in Nex UI when the defect originates there.
During every visual review, identify and correct padding/spacing defects
proactively instead of waiting for the user to report them, and check Storybook
examples with long content and different component sizes.

### Measurable visual standards

These token-backed rules are the concrete acceptance criteria; adjectives such
as "modern", "minimalist", or "professional" are insufficient. Resend's public
interface is used as a principle reference for restraint, hierarchy, and compact
neutral density without copying its assets, branding, layout, or copy.

| Area                 | Standard                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spacing              | 4px scale (`--nex-space-1` 4px to `--nex-space-12` 48px); component padding and gaps use tokens; section rhythm `--nex-layout-section-gap`; grid gap `--nex-layout-grid-gap`; page gutters `--nex-layout-page-padding-inline-*`. No raw px/rem spacing values. Density ranges: page/collection gaps 16–24px; dense toolbar block padding 8px; table/list rows 44–52px; cards/panels 16–20px padding; modal 20px; empty state 20–24px; compact dropzone 88–104px. Whitespace separates parent/child and sibling relationships; never shrink 44px targets or use oversized empty bands. |
| Radius               | `--nex-radius-sm` (6px) small inner elements/badges and compact count chips; `--nex-radius-md` (8px) controls, inputs, cards, panels, menus, anchored popovers, toasts and upload cards; `--nex-radius-lg` (12px) dialogs; `--nex-radius-full` pills/avatars. Avoid `--nex-radius-xl` on ordinary product content.                                                                                                                                                                                                                                                                    |
| Typography           | xs/sm/md body and metadata; product page titles cap at 24px (`--nex-font-size-2xl`); semibold headings, medium controls; use tabular numerals for sizes/counts/IDs where helpful.                                                                                                                                                                                                                                                                                                                                                                                                     |
| Controls             | 32/38/44px control heights with 44px minimum interactive targets; stable dimensions across rest/hover/focus/active/selected/disabled/loading.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Surfaces & elevation | Neutral `--nex-color-surface`/`-surface-muted`/`-surface-overlay` with 1px `--nex-color-border-subtle`; content cards/panels are border-only with no decorative shadow; `--nex-shadow-md` reserved for overlays (modals, popovers, toasts, mobile drawer). No gradients/backdrop filters, no decorative control-thumb or inset-shadow borders, and no decorative colored surfaces—semantic status/selected/invalid backgrounds stay for real meaning.                                                                                                                                 |
| Icons                | 16px inline, 18–20px standalone, consistent stroke; align with `--nex-space-2` gap; no decorative icon filler without meaning.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Motion               | 120ms hover/color, 180ms normal, 240ms moderate presence; standard easing; reduced/none motion alternatives.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Focus                | 2px `--nex-color-focus-ring` with `--nex-focus-offset`; never remove visible focus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Density/responsive   | Show the next useful action/information above the fold; min-width-safe reflow; page shell breakpoints follow existing 600/820/1100 thresholds; no fixed page widths or clipped controls.                                                                                                                                                                                                                                                                                                                                                                                              |

### AI-generated UI anti-patterns

Reject these patterns unless a concrete functional need justifies them:

- **Over-rounded everything:** `--nex-radius-lg`/`xl` on every control, badge,
  card, and panel.
- **Card walls and nested containers:** wrapping every section/row in a card or
  nesting padded panels; choose tables/lists/sections and one spacing owner.
- **Decorative effects:** gradients, glows, blobs, noise, large shadows on
  static cards/panels, or accent-painted surfaces without semantic meaning.
- **Oversized headings/buttons and redundant labels:** eyebrow duplicating the
  title, repeated subtitles, every button primary, all-bold text walls.
- **Badge/accent noise:** badges on every metadata item, multiple primary
  actions, colored cards, or status colors used for decoration.
- **Generic empty/loading states:** decorative icon filler, vague "no data"
  copy, or skeletons that do not match loaded geometry.
- **Arbitrary/page-local styling:** raw spacing/radius values, margins or padding
  added to compensate for shared components, or per-page duplicated controls.
- **Inconsistent composition:** mixed icon sizing, padding, radius, or action
  placement across equivalent pages.

Correct example: concise neutral `PageHeader` with one primary action, compact
shared toolbar, dense `DataTable` with one alignment per column, quiet row
actions, shared token-padded `Pagination`, and a compact shared `FileDropzone`.
Incorrect example: uppercase eyebrow repeated above the title, large hero/gradient
card, three shadowed metric cards, pill badges on every cell, full-width primary
buttons in every row, and page CSS overriding spacing/radius.

### Table column alignment

Every table column must use one authoritative horizontal alignment
configuration, shared by its header, body cells, sortable control, composite
content group, and loading skeleton. Use `DataTableColumn.alignment` and the
`dataTableColumnAlignments` semantic defaults: text, names, descriptions,
identifiers, and dates align left; numeric values, quantities, percentages, and
amounts align right; status badges and action or icon-only columns align
center.

Composite cells (icon + text, avatar + name, badges, buttons, menus) align as
one group to the column edge. Do not configure header and cell alignment
independently, stretch nested controls to fill the cell, add inline padding or
margins that indent content away from its header, or override alignment/padding
with page-specific CSS. Keep header and corresponding cell horizontal padding
identical and reserve sort icon width so sorted state changes never shift
content.

```tsx
// Correct: one alignment per column, shared by header, cells, sorting and skeleton.
const columns = [
  { id: "name", header: "Name", alignment: dataTableColumnAlignments.default, renderCell: (row) => row.name },
  { id: "status", header: "Status", alignment: dataTableColumnAlignments.status, renderCell: (row) => <Badge>{row.status}</Badge> },
  { id: "amount", header: "Amount", alignment: dataTableColumnAlignments.number, renderCell: (row) => row.amount },
  { id: "actions", header: "Actions", alignment: dataTableColumnAlignments.action, renderCell: (row) => <DropdownMenu items={row.items} triggerLabel={row.actionLabel} /> },
];

// Incorrect: page-specific alignment/padding or a stretched nested control.
.envelope-table td.amount { padding-left: 2rem; text-align: left; }
.document-cell-button { width: 100%; justify-content: flex-end; }
```

### Pagination footers

Every pagination footer must provide consistent internal padding around its
content, maintain adequate separation from adjacent table elements, and use the
shared design system spacing tokens. The shared `@nex-ui/react` `Pagination`
component owns footer padding, group and navigation gaps, minimum height and
navigation target dimensions; application pages must not add margins, padding
or min-height overrides to compensate for spacing or to move controls away from
a table separator.

Use the shared 16px vertical padding, table-cell horizontal padding, 16px group
spacing and 8px navigation-button spacing; keep controls vertically centered
and maintain the same dimensions across empty, disabled, loading placeholder and
interactive states. Loading placeholders must use matching footer padding and
height tokens.

```tsx
// Correct: shared component spacing; page CSS adds only separator/text presentation.
<Pagination className="pagination" {...paginationProps} />

// Incorrect: page-level padding removes footer breathing room next to the separator.
.pagination { padding: 0 var(--nex-space-5); min-height: 47px; }
```

### Measurable acceptance criteria

Before completing any UI change, run this visual quality gate and mark each
criterion PASS or FAIL with evidence. Any FAIL blocks completion; passing lint,
TypeScript, build, or unit tests is not visual acceptance.

- [ ] Spacing/radius use documented tokens only; Stylelint spacing/radius rules
      pass with no suppressed findings or page-level workaround.
- [ ] Radius roles match 6/8/12/full standards; surfaces are neutral and
      border-only; no decorative static card shadows or gradients; product page
      headings are <=24px.
- [ ] One primary action per context; secondary actions are quiet; no redundant
      eyebrow/title/subtitle repetition; badge/accent/status usage is restrained.
- [ ] No card walls, nested padded containers, oversized controls, generic
      empty/loading filler, or AI-generated UI anti-patterns remain.
- [ ] Tables, pagination, forms, dialogs, upload areas, and settings rows use
      shared Nex UI defaults with one alignment/padding owner and no local
      geometry overrides. Settings rows align labels, descriptions, and controls
      in one desktop control column, stack naturally on mobile, and use labelled
      selectors and compact associated previews instead of isolated icons.
- [ ] Light/dark/system themes, wide/narrow viewports, long content, loading and
      loaded geometry, hover/focus/active/disabled/error/empty states were inspected;
      if browser inspection is unavailable, record
      `Visual gate: NOT VERIFIED — browser inspection unavailable` and list
      uninspected states instead of claiming PASS.

### Button variants and action hierarchy

Use exactly one primary variant per interaction context. Secondary actions use
the secondary or ghost variants; destructive styling applies only to
irreversible outcomes; cancel stays visually subordinate. Compose actions in a
shared, wrapping group with consistent gap instead of dressing every action as
primary.

### Accent color restraint

Accent color marks the primary task, a meaningful selected state, or brand
identity. Keep surfaces and ordinary content neutral. Do not paint every
button, badge, icon, filter, or card with primary/accent color, and reserve
info, success, warning, and danger tokens for real semantic status.

### Responsive composition

Layouts shrink, wrap, and reflow: use min-width-safe grid and flex children,
effective table minimum widths, and local scrolling inside the table region.
Stack header actions at narrow widths instead of compressing or hiding
function. Inspect the affected page at wide and narrow widths in both themes.

### Skeleton-to-content structural parity

Contextual skeletons must reserve the geometry of the loaded content: same
row or card count, padding, column sizing, and header structure. Use the public
Nex UI skeleton compositions, keep loading labels localized and outside busy
regions, never render placeholder rows as actionable controls, and keep cached
content visible during background refresh.

### Component dimensions

Keep control heights, padding, icon slots, and radii stable across rest,
hover, focus, loading, selected, and disabled states. Reserve action slots so
labels do not shift when state changes, constrain long values, and align
chevrons and indicators to the trailing edge.

### Theme compatibility

Use semantic theme tokens for all colors; never hardcode colors or
mode-specific selectors. Every composition must be legible and consistent in
light, dark, and system themes and with configured workspace branding. Respect
reduced motion.

### Nex UI component reuse

Consume public `@nex-ui/react` exports for buttons, inputs, selection, tables,
pagination, dialogs, popovers, progress, feedback, and skeletons. Do not
recreate generic primitives in application CSS, import another UI library, or
expose browser-default control visuals. Compose standard dialogs from the
shared Dialog header, scrollable body, and footer regions instead of building a
page-specific modal layout; place cancel before the trailing primary action in
the footer. Consolidate secondary entity actions into the shared `DropdownMenu`
three-dot trigger with localized labels, consistent icons, destructive
separation and contextual accessible labels; keep only a justified primary
action directly visible and never repeat entity names in visible action labels.
Application components own only domain-specific composition and localized copy.

### Settings page composition

Settings pages use one concise `PageHeader` and compact preference sections
separated by subtle borders or dividers rather than card walls. Every setting
row pairs a visible label with a concise description when needed and one
appropriately sized Nex UI control. Align all desktop controls in one shared
horizontal column with consistent widths, heights, padding, and gaps; collapse
each row to one naturally stacked column on mobile. Prefer labelled selectors,
including Light/Dark/System theme selection, over isolated icons; keep live
previews compact and visually associated with their selector; omit redundant
section or row copy; and avoid oversized cards, decorative accents, excessive
empty space, and page-local spacing workarounds. Registered sections share the
same row composition so independently added settings remain visually coherent.

## Visual self-review

The rendered visual quality gate is mandatory before declaring any UI-related
implementation complete. Passing lint, TypeScript compilation, build, or unit
tests alone is never sufficient evidence of visual quality. Inspect the
rendered result for the affected screens and verify compliance with the
approved Resend-inspired visual identity across typography, spacing, alignment,
component proportions, visual hierarchy, color usage, responsiveness,
interactive states, loading states, and light and dark themes:

- one primary action with quiet, spaced secondary actions;
- intentional density without oversized cards or dead whitespace;
- hierarchy and metadata order;
- container choice (table, list, card, detail);
- typography, spacing, alignment, component proportions, visual hierarchy, and
  color usage consistent with shared tokens and the approved visual identity;
- restrained accent color and semantic status colors;
- responsive reflow at wide and narrow widths and containers;
- interactive states (hover, focus, active, selected, disabled, pending) and
  loading states that preserve geometry;
- light, dark, and system themes including workspace branding;
- skeleton-to-loaded geometry;
- stable control dimensions in every state.

When browser inspection capabilities are available, capture and record
before-and-after screenshots for the affected screens and states, and compare
rendered components against approved Nex UI Storybook examples. Record what was
actually inspected (screen, viewport, theme, states, screenshot evidence) and
report uninspected conditions plainly. Static checks, lint, TypeScript,
build, and a green unit suite cannot certify visual quality and never substitute
for this review. If visual inspection cannot be performed, explicitly report the
implementation as visually unverified and record the limitation using
`Visual gate: NOT VERIFIED — browser inspection unavailable`; do not mark the
visual gate as passed. Do not add E2E or visual-regression suites; screenshots
are manual review evidence only.

## Objective enforcement and human review

| Requirement                                                                              | Existing enforcement                                                                                                             | Review boundary                                                                                                                             |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Nex UI ownership, native controls, and generic third-party UI imports                    | `nexsignvault/no-unauthorized-native-controls`, `no-direct-external-ui-imports`, and `no-restricted-imports` through `pnpm lint` | Dynamic/unrecognized imports and whether a consumer composition is appropriate still need review.                                           |
| Public feature boundaries and relative imports                                           | ESLint custom import rules plus Dependency Cruiser through `pnpm lint` and `pnpm lint:architecture`                              | Verify ownership is correct when adding a new feature boundary.                                                                             |
| Semantic CSS colors and valid public color tokens                                        | Stylelint `nexsignvault/semantic-color-contract`, tested by `pnpm test:semantic-colors`; Nex UI owns theme tokens                | It cannot decide whether accent use is visually excessive.                                                                                  |
| Ordinary source comments, documentation structure, and skills                            | `no-non-documentation-comments`, `documentation-remarks`, `pnpm docs:check`, and `pnpm skills:check`                             | Review whether documentation is accurate, useful, and non-duplicative.                                                                      |
| Suppression directives and unauthorized test infrastructure                              | `pnpm quality:no-suppressions` and test-strategy integrity checks                                                                | Do not bypass these policies with exclusions or generated wrappers.                                                                         |
| Empty event handlers and placeholder user journeys                                       | Unit behavior tests, product-completeness review, and visual inspection                                                          | No current static rule proves an action works or that a route is finished; don't claim it does.                                             |
| User-facing localization                                                                 | Locale resource parity and focused behavior tests                                                                                | Static analysis cannot reliably distinguish visible product copy from data, examples, and technical values; review every new/changed label. |
| Presence of canonical design requirements, examples, and self-review guidance            | `pnpm design:check` in the `docs:check` chain, with focused unit tests                                                           | It proves the requirements exist and remain discoverable; it cannot judge whether a rendered page satisfies them.                           |
| Action hierarchy, spacing, padding, typography, density, overflow, and aesthetic quality | Manual rendered visual self-review required by the visual-quality skill before completion                                        | ESLint cannot determine whether a page looks coherent or whether one action dominates correctly.                                            |

When a concrete objective gap can be checked reliably, prefer a maintained
lint rule; otherwise extend the existing project-owned plugin with tests and
canonical lint integration. Do not create duplicate validators or pretend a
static rule proves subjective visual quality.
