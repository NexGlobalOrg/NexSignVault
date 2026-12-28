/**
 * Reports an explicit mock persistence failure to the HTTP controller.
 *
 * @remarks
 * The original cause remains attached for diagnostics; callers map this typed
 * boundary error to the stable internal-server Problem Details response.
 *
 * @param message - Context describing the failed storage operation.
 *
 * @param options - Optional native error cause.
 *
 * @returns The typed error is initialized with its diagnostic context.
 *
 */
export class MockPersistenceError extends Error {
  /**
   * Creates a typed persistence failure.
   *
   * @remarks
   * Native error causes remain available for adapter-level diagnostics.
   *
   * @param message - Context describing the failed storage operation.
   *
   * @param options - Optional native error cause.
   *
   * @returns The error message, cause, and name are initialized.
   *
   */
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "MockPersistenceError";
  }
}
