# Preliminary requirements register

The source for M01–M70 is the user's 2026-12-24 master consolidation
request, sections 1–70. The section-level index and the individual rows for
sections 19–20 are **not yet the complete sub-requirement matrix**. Every section marked partial or
unverified still requires its individual requirements, owning files, initial
and final evidence, severity, and remediation to be enumerated. Findings and
specific command results currently available are in the
[audit report](./README.md).

`NOT_VERIFIED` means no sufficient evidence was collected, not that the
requirement is absent. `PARTIALLY_COMPLIANT` means only a subset has evidence.
No section is declared fully compliant based solely on a passing aggregate
command or an old report.

| ID  | Requirement area                          | Initial      | Current             | Remaining evidence or action                                                                      |
| --- | ----------------------------------------- | ------------ | ------------------- | ------------------------------------------------------------------------------------------------- |
| M01 | Consolidation mission                     | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete audit and readiness evidence.                                                            |
| M02 | Both repositories and all relevant assets | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete inventory and source review.                                                             |
| M03 | Recover historical requirements           | NOT_VERIFIED | PARTIALLY_COMPLIANT | Read all relevant historical attachments and record individual requirements.                      |
| M04 | Activate relevant skills                  | NOT_VERIFIED | BLOCKED             | Project files were consulted; matching runtime skill activation was unavailable.                  |
| M05 | Independent specialized reviews           | NOT_VERIFIED | PARTIALLY_COMPLIANT | Four agents reviewed bounded scopes; remaining specialties and final independent review are open. |
| M06 | Graphify-first analysis                   | NOT_VERIFIED | PARTIALLY_COMPLIANT | Code graphs refreshed; semantic extraction and community labels remain unverified.                |
| M07 | Fresh baseline                            | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete command inventory and sequential gate execution.                                         |
| M08 | Review previous audit                     | NOT_VERIFIED | PARTIALLY_COMPLIANT | Revalidate every historical finding against source and current checks.                            |
| M09 | Requirement-level matrix                  | NOT_VERIFIED | PARTIALLY_COMPLIANT | Expand this section index into individual requirements.                                           |
| M10 | Repository organization                   | NOT_VERIFIED | PARTIALLY_COMPLIANT | Inspect all ownership boundaries and commands.                                                    |
| M11 | Clean and hexagonal architecture          | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete all-module dependency review.                                                            |
| M12 | Module ownership                          | NOT_VERIFIED | NOT_VERIFIED        | Trace each requested feature and its ownership.                                                   |
| M13 | Public component inventory                | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify every export, state, test, theme, and accessibility behavior.                              |
| M14 | Component reuse and duplication           | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete cross-repository inspection.                                                             |
| M15 | Package distribution                      | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify all exports and consumer behavior; license requires owner decision.                        |
| M16 | Package synchronization                   | NOT_VERIFIED | PARTIALLY_COMPLIANT | Inspect installed package, lockfile, artifact and historical retention.                           |
| M17 | Global visual consistency                 | NOT_VERIFIED | NOT_VERIFIED        | Review every public component and implemented screen.                                             |
| M18 | Visual dimension invariants               | NOT_VERIFIED | NOT_VERIFIED        | Measure real rendered states and layouts.                                                         |
| M19 | SearchInput                               | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete rendered geometry and interaction matrix.                                                |
| M20 | Selection controls and dropdowns          | NOT_VERIFIED | PARTIALLY_COMPLIANT | Measure actual widths, collisions, themes, and resizing.                                          |
| M21 | Skeletons and loading                     | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete visual, motion, and control-state verification.                                          |
| M22 | Asynchronous inventory                    | NOT_VERIFIED | PARTIALLY_COMPLIANT | Revalidate and extend the historical operation inventory.                                         |
| M23 | Asynchronous correctness                  | NOT_VERIFIED | NOT_VERIFIED        | Verify races, cancellation, retries, and recovery per operation.                                  |
| M24 | Theme system                              | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete token, custom-theme, and portal review.                                                  |
| M25 | Motion system                             | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete reduced and disabled motion review.                                                      |
| M26 | Responsive design                         | NOT_VERIFIED | NOT_VERIFIED        | Manually verify every requested viewport and screen.                                              |
| M27 | Accessibility                             | NOT_VERIFIED | NOT_VERIFIED        | Complete keyboard, contrast, screen-reader, and manual review.                                    |
| M28 | DataTable and collection controls         | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify all collection behaviors and responsive states.                                            |
| M29 | Application functional audit              | NOT_VERIFIED | NOT_VERIFIED        | Trace every implemented feature and distinguish placeholders.                                     |
| M30 | Mock backend architecture                 | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete request-to-persistence traces and edge-case review.                                      |
| M31 | Persistence                               | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify migrations, transaction behavior, recovery, and isolation.                                 |
| M32 | API contracts                             | NOT_VERIFIED | PARTIALLY_COMPLIANT | Generation is reproducible; review contract drift and consumer interoperability.                  |
| M33 | API errors                                | NOT_VERIFIED | NOT_VERIFIED        | Trace normalization, localization, and malformed responses.                                       |
| M34 | Validation architecture                   | NOT_VERIFIED | NOT_VERIFIED        | Review external boundaries and domain invariants.                                                 |
| M35 | Internationalization                      | NOT_VERIFIED | NOT_VERIFIED        | Verify all resources, labels, formats, and tooling.                                               |
| M36 | TypeScript                                | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete effective-config and unsafe-code audit.                                                  |
| M37 | ESLint                                    | NOT_VERIFIED | PARTIALLY_COMPLIANT | Both final pipelines passed; inspect effective file coverage.                                     |
| M38 | Custom lint rules                         | NOT_VERIFIED | NOT_VERIFIED        | Review every rule, registration, and positive/negative case.                                      |
| M39 | Source documentation                      | NOT_VERIFIED | NOT_VERIFIED        | Perform semantic review beyond automated checks.                                                  |
| M40 | Maintainability and complexity            | NOT_VERIFIED | NOT_VERIFIED        | Review configured limits and representative implementations.                                      |
| M41 | Import and dependency boundaries          | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete source-level and cycle analysis.                                                         |
| M42 | Stylelint and CSS                         | NOT_VERIFIED | PARTIALLY_COMPLIANT | Both final gates passed; complete CSS review.                                                     |
| M43 | Dependencies and dead code                | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete dependency, public-entrypoint, and license review.                                       |
| M44 | Zero validation suppression               | NOT_VERIFIED | PARTIALLY_COMPLIANT | Common test-control forms are checked; dynamic names, aliases, and coverage gaps remain open.     |
| M45 | Unit-only strategy                        | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete infrastructure and enforcement review in both repositories.                              |
| M46 | Coverage                                  | NOT_VERIFIED | PARTIALLY_COMPLIANT | Final metrics are recorded; inspect important uncovered behavior.                                 |
| M47 | Security                                  | NOT_VERIFIED | NOT_VERIFIED        | Full scoped source review and approved local dependency and secret checks remain open.            |
| M48 | Performance                               | NOT_VERIFIED | NOT_VERIFIED        | Measure bundle behavior and investigate demonstrated costs.                                       |
| M49 | Repository hygiene                        | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete tracked, ignored, and artifact ownership review.                                         |
| M50 | AGENTS.md                                 | NOT_VERIFIED | PARTIALLY_COMPLIANT | Review all instruction boundaries and final validator results.                                    |
| M51 | Skills governance                         | NOT_VERIFIED | PARTIALLY_COMPLIANT | Review all skills, references, runtime discovery, and validation.                                 |
| M52 | Implementation traceability               | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify staged behavior with an authorized real snapshot and complete record review.               |
| M53 | Documentation consistency                 | NOT_VERIFIED | PARTIALLY_COMPLIANT | Review canonical documents and distinguish historical reports.                                    |
| M54 | Hooks and CI                              | NOT_VERIFIED | PARTIALLY_COMPLIANT | Review all hooks and workflows; hosted execution is unverified.                                   |
| M55 | Quality gate discovery                    | NOT_VERIFIED | PARTIALLY_COMPLIANT | Inventory all package, CI, and auxiliary commands.                                                |
| M56 | Quality gate execution                    | NOT_VERIFIED | PARTIALLY_COMPLIANT | Record every applicable command and exit status.                                                  |
| M57 | Manual visual verification                | NOT_VERIFIED | NOT_VERIFIED        | Complete actual browser measurement without automated test suites.                                |
| M58 | Cross-repository compatibility            | NOT_VERIFIED | PARTIALLY_COMPLIANT | Verify full distributed-package runtime and visual behavior.                                      |
| M59 | Reproducible installation and build       | NOT_VERIFIED | PARTIALLY_COMPLIANT | Perform safe isolated frozen installation and inspect production bundle.                          |
| M60 | Remediation strategy                      | NOT_VERIFIED | PARTIALLY_COMPLIANT | Triage remaining confirmed findings.                                                              |
| M61 | Remediation loop                          | NOT_VERIFIED | PARTIALLY_COMPLIANT | Finish verification and affected gates for each correction.                                       |
| M62 | Regression prevention                     | NOT_VERIFIED | PARTIALLY_COMPLIANT | Assess enforcement gaps without weakening existing checks.                                        |
| M63 | Final independent review                  | NOT_VERIFIED | NOT_VERIFIED        | Review final source, matrix, evidence, and changes independently.                                 |
| M64 | Final full validation                     | NOT_VERIFIED | PARTIALLY_COMPLIANT | Automated quality gates passed; manual and semantic validations remain incomplete.                |
| M65 | Persistent audit documentation            | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete requested inventories and repository-specific evidence.                                  |
| M66 | Readiness classification                  | NOT_VERIFIED | PARTIALLY_COMPLIANT | NOT_READY is provisional until the audit is complete.                                             |
| M67 | Next-phase recommendation                 | NOT_VERIFIED | NOT_VERIFIED        | Establish roadmap and readiness before making a recommendation.                                   |
| M68 | Final report                              | NOT_VERIFIED | PARTIALLY_COMPLIANT | Include all required evidence and actual results.                                                 |
| M69 | Authorization boundaries                  | NOT_VERIFIED | PARTIALLY_COMPLIANT | Continue preserving untracked work and avoiding publication or remote changes.                    |
| M70 | Complete execution                        | NOT_VERIFIED | PARTIALLY_COMPLIANT | Complete the unfinished audit and correction loop.                                                |

## Individual requirements: search and selection controls

The following rows expand sections 19–20 of the master request. All initially
had status `NOT_VERIFIED`. The owner is Nex UI; file and test evidence is
identified below. `PARTIALLY_COMPLIANT` means the cited observations cover only
the specified states and environments, not the full required matrix. For
unverified geometry, the root cause of the evidence gap is incomplete manual
measurement; the associated visual blocker is F-04 (HIGH). No additional
correction was implemented for these rows during this expansion.

- **Search source:** [SearchInput](../../../../../nex-ui/src/components/inputs/search-input.component.tsx)
  and its [styles](../../../../../nex-ui/src/components/inputs/search-input.module.css).
- **Search unit evidence:** [SearchInput tests](../../../../../nex-ui/src/components/inputs/search-input.test.tsx).
- **Selection source:** [Select](../../../../../nex-ui/src/components/inputs/select.component.tsx)
  and [MultiSelect](../../../../../nex-ui/src/components/inputs/multi-select.component.tsx).
- **Selection unit evidence:** [Select tests](../../../../../nex-ui/src/components/inputs/select.test.tsx)
  and [MultiSelect tests](../../../../../nex-ui/src/components/inputs/multi-select.test.tsx).
- **Manual sample:** the two-viewport browser observations and exact measurements
  in the [audit report](./README.md#visual-accessibility-asynchronous-and-security-limits).
  They do not establish cross-browser, all-theme, or all-state behavior.

| ID     | Requirement                                                 | Evidence                                    | Final status        | Remaining validation or correction                                                     |
| ------ | ----------------------------------------------------------- | ------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------- |
| M19-01 | Width remains stable when text is entered.                  | Search source; manual sample.               | PARTIALLY_COMPLIANT | Measure remaining viewport, browser, theme, and constrained-layout cases.              |
| M19-02 | Width remains stable when clear appears.                    | Search source; manual sample.               | PARTIALLY_COMPLIANT | Measure remaining cases; verify clear-slot layout across states.                       |
| M19-03 | Width remains stable when clear disappears.                 | Search source; manual sample.               | PARTIALLY_COMPLIANT | Measure remaining cases after clearing.                                                |
| M19-04 | Height remains stable during focus.                         | Search source; manual sample.               | PARTIALLY_COMPLIANT | Compare focused and unfocused geometry across remaining cases.                         |
| M19-05 | Leading icon remains vertically centered.                   | Search styles; manual sample.               | PARTIALLY_COMPLIANT | Measure alignment in remaining themes, states, and viewports.                          |
| M19-06 | Clear action remains aligned.                               | Search styles; manual sample.               | PARTIALLY_COMPLIANT | Measure alignment in remaining themes, states, and viewports.                          |
| M19-07 | Trailing action space is reserved.                          | Search source, styles, and unit evidence.   | PARTIALLY_COMPLIANT | Verify rendered slot dimensions under remaining layout constraints.                    |
| M19-08 | Pending indicators do not resize the field.                 | Search source, styles, and unit evidence.   | PARTIALLY_COMPLIANT | Compare actual idle and pending bounding boxes across required environments.           |
| M19-09 | Long text does not break the layout.                        | Search styles; manual sample.               | PARTIALLY_COMPLIANT | Inspect longer and bidirectional text under additional constraints.                    |
| M19-10 | Clearing restores appropriate focus.                        | Search unit evidence; manual sample.        | COMPLIANT           | No additional correction identified for the tested clear interaction.                  |
| M19-11 | Clearing does not submit forms.                             | Search unit evidence.                       | COMPLIANT           | The isolated keyboard test verifies no form submit.                                    |
| M19-12 | Hidden clear actions are not focusable.                     | Search source and unit evidence.            | PARTIALLY_COMPLIANT | Verify actual keyboard tab order across the required browser matrix.                   |
| M19-13 | Disabled and read-only behavior is correct.                 | Search source and unit evidence.            | PARTIALLY_COMPLIANT | Complete interaction and accessibility review across browsers.                         |
| M19-14 | Apply equivalent input principles elsewhere.                | No complete input inventory.                | NOT_VERIFIED        | Review all other applicable input controls and their rendered states.                  |
| M20-01 | Chevrons remain at the trailing edge.                       | Selection source; manual sample.            | PARTIALLY_COMPLIANT | Measure remaining controls, directionality, and viewports.                             |
| M20-02 | Selected text uses the flexible region.                     | Selection source; manual sample.            | PARTIALLY_COMPLIANT | Verify constrained layouts and long labels across all applicable selectors.            |
| M20-03 | Chevrons do not shrink.                                     | Selection source; manual sample.            | PARTIALLY_COMPLIANT | Measure icon geometry with long labels and constrained widths.                         |
| M20-04 | Long values truncate appropriately.                         | Selection source; manual sample.            | PARTIALLY_COMPLIANT | Verify text clipping and accessible names across all selection controls.               |
| M20-05 | Chevron rotation reflects expanded state.                   | Selection unit evidence; manual sample.     | PARTIALLY_COMPLIANT | Inspect actual closed/open visual transition in all applicable controls.               |
| M20-06 | Rotation respects motion preferences.                       | No complete motion review.                  | NOT_VERIFIED        | Inspect reduced and disabled motion in rendered controls.                              |
| M20-07 | Dropdown width matches its trigger.                         | Manual sample: Select and MultiSelect.      | PARTIALLY_COMPLIANT | Measure all selectors, viewports, and states; allow at most normal one-pixel rounding. |
| M20-08 | Dropdown follows trigger resizing.                          | No resizing measurement.                    | NOT_VERIFIED        | Resize the trigger while each overlay is open and compare bounding boxes.              |
| M20-09 | Dropdown stays inside viewport boundaries.                  | Manual sample: one position each.           | PARTIALLY_COMPLIANT | Test all screen edges, short viewports, and collision strategies.                      |
| M20-10 | Dropdown scrolls internally when necessary.                 | No overflow measurement.                    | NOT_VERIFIED        | Inspect long option lists and keyboard access in short viewports.                      |
| M20-11 | Dropdown surfaces are appropriately opaque.                 | Manual sample: one theme.                   | PARTIALLY_COMPLIANT | Inspect all supported themes and portal contexts.                                      |
| M20-12 | Options have consistent padding and alignment.              | Manual sample: narrow Select.               | PARTIALLY_COMPLIANT | Compare option geometry, groups, and long labels across selectors.                     |
| M20-13 | Selected-option indicators stay aligned.                    | Manual sample: narrow Select.               | PARTIALLY_COMPLIANT | Measure selected indicators under wrapping, truncation, and direction changes.         |
| M20-14 | Portaled overlays preserve theme context.                   | No complete portal theme review.            | NOT_VERIFIED        | Verify scoped themes and portal behavior in each applicable overlay.                   |
| M20-15 | Review every applicable composite selector.                 | Select and MultiSelect inspected partially. | PARTIALLY_COMPLIANT | Inventory application-owned selectors and confirm whether other named controls exist.  |
| M20-16 | Do not impose selector sizing on generic menus or tooltips. | No complete generic-overlay review.         | NOT_VERIFIED        | Inspect Popover, menu, and tooltip consumers separately.                               |
