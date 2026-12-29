# Document module instructions

- Keep document ports and normalized failures independent of HTTP and React.
- Bind the HTTP adapter in application composition; presentation must never
  import the mock backend or access its persistence directly.
- Validate API metadata and response media types before presentation.
- Preserve workspace-scoped queries, cancellation, localized error feedback,
  original file bytes, and temporary download URL cleanup.
- PDF signature checks are preliminary and do not establish file safety.
  Mock workspace scoping is not authentication or authorization.
- Add focused unit tests for changed behavior; do not introduce browser
  automation or integration test suites.
- Keep detailed API and module requirements in
  [architectural contracts](../../../docs/architecture/architectural-contracts.md).
- Document loading states must use actual query/mutation state: table skeletons for initial loads, `isFetching` busy state with cached rows during revalidation, button/confirmation/pending indicators for upload, rename, duplicate, delete, download, and preview, and no simulated timers.
