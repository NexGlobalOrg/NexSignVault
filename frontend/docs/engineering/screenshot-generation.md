# Screenshot generation

README screenshots are captured from the locally running application; do not
create mockups or hand-edited recreations. Current README assets live in
[`frontend/docs/screenshots/readme/`](../screenshots/readme/) and follow the
shared [screenshot contract](./documentation-standards.md#screenshots-and-visual-assets).

## Current assets

| File                          | Route | Theme | Viewport  | Framing/state                                                                                            |
| ----------------------------- | ----- | ----- | --------- | -------------------------------------------------------------------------------------------------------- |
| `overview-light-desktop.webp` | `/`   | Light | 1440×1000 | Viewport at scroll top: sidebar, topbar, greeting, metrics, recent envelopes, attention, recent activity |
| `overview-dark-desktop.webp`  | `/`   | Dark  | 1440×1000 | Same route, scroll position, and framing as the light pair                                               |
| `overview-light-mobile.webp`  | `/`   | Light | 390×844   | Mobile viewport at scroll top: header, greeting, primary action, and stacked metrics                     |
| `overview-dark-mobile.webp`   | `/`   | Dark  | 390×844   | Same route, scroll position, and framing as the light pair                                               |

| `envelopes-light-desktop.webp` | `/envelopes` | Light | 1440×1000 | Envelope management list: sidebar, filters, status chips, and table rows |
| `envelopes-dark-desktop.webp` | `/envelopes` | Dark | 1440×1000 | Same route, scroll position, and framing as the light pair |
| `envelope-detail-light-desktop.webp` | `/envelopes` (detail open) | Light | 1440×1000 | Envelope detail panel showing recipient, status, demonstration activity, and disclaimer |
| `envelope-detail-dark-desktop.webp` | `/envelopes` (detail open) | Dark | 1440×1000 | Same route, panel, and framing as the light pair |
| `envelope-creation-light-desktop.webp` | `/envelopes` (dialog open) | Light | 1440×1000 | New envelope dialog with document, recipient, and contact fields |
| `envelope-creation-dark-desktop.webp` | `/envelopes` (dialog open) | Dark | 1440×1000 | Same dialog and framing as the light pair |
| `documents-light-desktop.webp` | `/documents` | Light | 1440×1000 | Document library: upload area, filters, and uploaded fictional PDF row |
| `documents-dark-desktop.webp` | `/documents` | Dark | 1440×1000 | Same route, scroll position, and framing as the light pair |
| `document-upload-light-desktop.webp` | `/documents` (upload queued) | Light | 1440×1000 | Upload queue with queued demo PDF, remove, cancel, and submit actions |
| `document-upload-dark-desktop.webp` | `/documents` (upload queued) | Dark | 1440×1000 | Same queued upload state and framing as the light pair |
| `templates-light-desktop.webp` | `/templates` | Light | 1440×1000 | Template management: search, status controls, creation action, and current state |
| `templates-dark-desktop.webp` | `/templates` | Dark | 1440×1000 | Same route, scroll position, and framing as the light pair |
| `contacts-light-desktop.webp` | `/contacts` | Light | 1440×1000 | Contact management: searchable table, status pills, and actions |
| `contacts-dark-desktop.webp` | `/contacts` | Dark | 1440×1000 | Same route, scroll position, and framing as the light pair |

## Prerequisites and launch

Use Node.js `>=24.18.0` and pnpm `12.18.0`. From the repository root:

```sh
make install
make dev
```

Open the local Vite URL printed by the command (normally
`http://localhost:5173`). The development server uses `.env.development`
(mock API mode, `demo-workspace`, Portuguese interface, simulated response
delay). You can also run `cd frontend && pnpm dev`.

## Capture procedure

1. Use a desktop viewport of **1440×1000 CSS pixels** for desktop captures and
   **390×844 CSS pixels** for mobile captures, browser zoom 100%, device scale
   1. Capture the viewport itself—not full-page screenshots and not browser
      chrome, tabs, address bar, or developer tools.
2. Select the page theme with the application theme control, or set the
   persisted preference and reload:

   ```js
   localStorage.setItem("nex-ui:theme-preference", "light"); // or "dark"
   location.reload();
   ```

3. Navigate to `http://localhost:5173/` (the overview route). For mobile
   captures, resize the viewport **before** loading the page so the sidebar
   starts closed.
4. Wait for fonts and the mock API queries to finish: the sidebar/navigation
   must be present and the page must not contain loading labels such as
   `Carregando` or `Preparando`. Allow the simulated 1–4 second mock latency to
   settle.
5. Scroll to the top (`window.scrollTo(0, 0)`), move the pointer away from
   interactive elements, close overlays, and blur focused controls.
6. Capture light and dark themes from the same route, viewport, and scroll
   position so dimensions and framing match exactly.
7. Inspect every capture before use: no browser chrome, Vite overlay, loading
   skeleton, toast, cursor, hover/focus artifact, clipped primary content, or
   unrelated transient UI. Confirm the Portuguese interface, theme, metrics,
   and navigation are readable in both themes and both viewports.

## Optimize and save assets

Save captures under `frontend/docs/screenshots/readme/` using the
`surface-theme-viewport.webp` filenames in the table above. Optimize the
captured PNGs to WebP (quality 85, metadata stripped) without changing
dimensions:

```sh
magick overview-light-desktop.png -strip -quality 85 \
  frontend/docs/screenshots/readme/overview-light-desktop.webp
```

Repeat for all four captures, then verify dimensions and visual readability:

```sh
magick identify frontend/docs/screenshots/readme/*.webp
```

All current assets must remain `1440×1000` for desktop and `390×844` for
mobile with readable text in light and dark themes.

## Update references and validate

1. Update the screenshot table in root `README.md` with the new paths, captions,
   and descriptive alt text naming the visible view and theme.
2. Update the current-assets table in this guide so every README screenshot is
   listed.
3. Run documentation validation and formatting from `frontend/`:

   ```sh
   pnpm docs:validate
   pnpm exec prettier --check ../README.md README.md docs/engineering/screenshot-generation.md
   ```

4. Before deleting an obsolete screenshot, verify it is no longer referenced by
   current README/docs/scripts (historical implementation records may mention
   old paths without referencing the files):

   ```sh
   rg -n 'nexsignvault-(light|dark)|overview-(light|dark)-(desktop|mobile)' \
     ../README.md README.md docs scripts .github \
     --glob '!docs/implementation-plan/00*.md'
   ```

5. Remove obsolete files only after that check. The documentation validator
   rejects unreferenced files in `frontend/docs/screenshots/readme/`, missing
   guide entries, wrong dimensions, unpaired themes, and loose screenshot files
   directly under `frontend/docs/screenshots/`.
6. Rerun `pnpm docs:validate`, `pnpm docs:check`, and the relevant repository
   checks.

## Review checklist

- [ ] Light/dark pairs use identical viewport size, route, scroll alignment, and framing.
- [ ] Sidebar/topbar, overview metrics, recent envelopes, attention, and mobile
      layout are readable without browser chrome or overlays.
- [ ] No loading skeletons, error overlays, cursors, hover, focus, or toast
      artifacts appear; mock data is fictional.
- [ ] Files are WebP, optimized, named `surface-theme-viewport.webp`, stored
      under `frontend/docs/screenshots/readme/`, listed in this guide, and
      referenced with meaningful alt text in README.
- [ ] `pnpm docs:validate` passes and obsolete assets have no active references.
