# Visual anti-pattern catalog

Consult this catalog during implementation and review. The examples describe
the defect and its safer composition; they are illustrative, not screenshots
of a promised production state.

| Anti-pattern                 | Avoid                                                                                                                                                                                                          | Prefer                                                                                                                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Competing primary actions    | Every action in a card is a filled brand button.                                                                                                                                                               | One primary action for the task; secondary and contextual actions use reduced variants.                                                                                        |
| Touching controls            | Adjacent buttons have no gap or wrap boundary.                                                                                                                                                                 | A shared flex action group with token-based gap, wrapping, and consistent alignment.                                                                                           |
| Action button pile-up        | Every record in a listing renders its own row of secondary buttons, cluttering cards and rows and adding vertical space.                                                                                       | Keep one justified primary action visible and place secondary actions in the shared DropdownMenu three-dot trigger, with destructive items separated.                          |
| Resource name in action copy | `Rename Contract_Final.pdf`                                                                                                                                                                                    | Visible `Rename`; use an accessible name such as `Rename Contract_Final.pdf` when repeated actions need context.                                                               |
| Unpadded cards               | Card content starts at its border and actions touch the edge.                                                                                                                                                  | Consistent internal padding and a vertical content gap, including skeleton geometry.                                                                                           |
| Unstructured typography      | Title, metadata, and status share size and weight.                                                                                                                                                             | Heading first, concise secondary metadata, restrained status treatment, consistent line height.                                                                                |
| Inline entity editing        | A listing card or row swaps into form fields to edit a persisted business entity, hiding surrounding context and mixing editing with read-only presentation.                                                   | Open a dedicated Dialog for a focused edit or a dedicated page for extensive forms, populated from current values with explicit Save and Cancel and unsaved-change protection. |
| Large inline creation form   | A page heading expands into several fields and full-width save/cancel buttons above the collection.                                                                                                            | A short create task uses the existing Dialog; contextual/multi-step work uses a page.                                                                                          |
| Accent overuse               | Brand color is applied to every action, filter, badge, and card.                                                                                                                                               | Neutral surfaces; accent marks the primary task or meaningful selected state.                                                                                                  |
| Inconsistent modal           | Title, description, fields, and actions vary, actions scroll with the body, or cancellation competes with save.                                                                                                | Public Dialog with shared header, independently scrolling body, and footer; labeled content, cancel before the trailing primary action, quiet cancel, focus entry/restoration. |
| Uncontrolled overflow        | Long names or fixed-width controls expand the page.                                                                                                                                                            | `min-width: 0`, intentional wrapping/truncation, bounded dialogs, and local overflow containers.                                                                               |
| Misaligned table             | Headers and cell values use different widths or alignment.                                                                                                                                                     | Shared column sizing, explicit minimum widths, aligned headers/cells/skeletons, contained horizontal scroll.                                                                   |
| Compressed pagination        | Page controls shrink, clip, or leave the viewport.                                                                                                                                                             | Responsive wrap/stack, stable range text, and visible page-size/navigation labels.                                                                                             |
| Missing loading feedback     | Content disappears or leaves unexplained blank space while a request runs.                                                                                                                                     | Contextual skeleton matching final geometry; retain cached data during background refresh.                                                                                     |
| Excessive whitespace         | Large unstructured gaps separate the user from the next useful action.                                                                                                                                         | Intentional section rhythm and meaningful empty-state guidance without adding decorative content.                                                                              |
| Weak hierarchy               | IDs and technical metadata dominate the resource name or next action.                                                                                                                                          | Prioritize name, status/type, size/date, then disclose technical detail progressively.                                                                                         |
| Inconsistent empty state     | A list is blank or a filter result is confused with a failure.                                                                                                                                                 | Localized empty explanation and one valid next step; keep errors and loading mutually distinct.                                                                                |
| AI over-rounding/card walls  | Every control, badge, card, and panel uses 12–16px radius with shadows; every section is wrapped in nested padded cards.                                                                                       | Role-based radius tokens (6/8/12px), border-only neutral content surfaces, no static card shadows, one spacing owner, and tables/lists instead of card piles.                  |
| Decorative AI filler         | Gradients, glows, blobs, noise, oversized icons, generic “No data” illustrations, or badges on every metadata value without semantic meaning.                                                                  | Neutral surfaces, restrained accent on primary action/selection, contextual empty/loading copy, and meaningful status only.                                                    |
| Redundant AI hierarchy       | Uppercase eyebrow repeats the page title; card heading repeats the title again; oversized heading plus several full-width primary buttons.                                                                     | One concise page title, optional short description, one primary action, quiet secondary actions, and compact 20–24px product heading scale.                                    |
| Unfinished functionality     | A visible control says “coming soon,” has an empty handler, navigates nowhere, or reports fake success (for example, disabled workflow/settings destinations or an account action without a session contract). | Implement through approved ports/contracts and MSW when applicable; otherwise record the unimplemented capability and do not expose it as an action.                           |

## Concrete composition examples

These pairs illustrate the apply-ready meaning of the [design quality
requirements](./guidelines.md#design-quality-requirements). They are guidance
examples, not a promise that every shown screen exists.

### Unacceptable composition

```tsx
<div className="page">
  <h1>Documents</h1>
  <p>Manage every document your team signs.</p>

  {/* Oversized hero card, empty space, and every action painted primary. */}
  <Card className="hero-card">
    <h2>Document library</h2>
    <p>A complete workspace for all your files.</p>
    <Button>Upload</Button>
    <Button>New template</Button>
    <Button>Add contact</Button>
  </Card>

  {/* Card grid where a table is the right comparison container. */}
  <div className="card-grid">
    {documents.map((document) => (
      <Card key={document.id} className="document-card">
        <h3>{document.name}</h3>
        <p>{document.id}</p>
        <Button>Rename</Button>
        <Button>Duplicate</Button>
        <Button>Delete</Button>
      </Card>
    ))}
  </div>
</div>
```

Why it fails: one oversized hero card pushes the list below the fold; the page
has no single primary action; every action competes with the primary variant;
cards replace a comparable table; the raw identifier leads the metadata.

### Acceptable composition

```tsx
<div className="workspace-collection-page">
  <PageHeader
    title="Documents"
    description="Upload, review, and organize workspace documents."
    actions={<Button>Upload</Button>}
  />

  {/* Search and filters grouped before the collection. */}
  <div className="workspace-collection-toolbar">
    <SearchInput aria-label="Search documents" />
    <DocumentSizeFilter />
  </div>

  {/* Comparable fields in a shared table with bounded scrolling. */}
  <DataTable
    columns={documentColumns}
    rows={documents}
    loading={documentQuery.isPending}
    loadingLabel="Loading documents"
  />

  {/* Quiet, spaced record actions; destructive styling only for deletion. */}
  <div className="workspace-collection-actions">
    <Button variant="secondary" aria-label="Rename Annual report">
      Rename
    </Button>
    <Button variant="ghost" aria-label="Duplicate Annual report">
      Duplicate
    </Button>
    <Button variant="destructive" aria-label="Delete Annual report">
      Delete
    </Button>
  </div>
</div>
```

Why it works: one page-level primary action; search and filters before the
collection; a table for comparable fields with a loading state that matches its
loaded geometry; neutral surfaces with accent reserved for the primary task;
record actions use reduced emphasis and wrapped, consistent spacing.

## Action example

Incorrect:

```tsx
<Button onClick={rename}>Rename {documentName}</Button>
<Button onClick={duplicate}>Duplicate {documentName}</Button>
<Button onClick={remove}>Delete {documentName}</Button>
```

Preferred:

```tsx
<div className="workspace-collection-actions">
  <Button aria-label={`Rename ${documentName}`} variant="secondary">
    Rename
  </Button>
  <Button aria-label={`Duplicate ${documentName}`} variant="ghost">
    Duplicate
  </Button>
  <Button aria-label={`Delete ${documentName}`} variant="destructive">
    Delete
  </Button>
</div>
```

Keep IDs and full names in details or accessible names only when the resource
context does not otherwise distinguish an action.

## Review checklist

- One clear primary action per interaction context; quiet cancel and spaced
  contextual actions.
- Cards, forms, dialogs, tables, and pagination retain their intended geometry
  at narrow widths and with long content.
- Light/dark semantic tokens, keyboard focus, loading, empty, error, disabled,
  pending, and reduced-motion behavior are deliberate.
- Visible actions have real behavior through the approved architecture. A
  green test suite cannot certify visual hierarchy or feature completeness.
- The rendered result was visually self-reviewed against the
  [design quality requirements](./guidelines.md#design-quality-requirements):
  density, hierarchy, container choice, spacing, action hierarchy, accent
  restraint, responsiveness, theme parity, skeleton parity, and dimensions.
