/**
 * Identifies a failed or invalid mock document persistence operation.
 *
 * @remarks
 * Controllers translate this error to a stable server-failure response.
 *
 */
export class DocumentPersistenceError extends Error {
  /**
   * Creates a persistence error with optional underlying diagnostics.
   *
   * @remarks
   * The original cause remains available to trusted diagnostic consumers.
   *
   * @param message - Context describing the failed storage operation.
   *
   * @param options - Optional original error retained for diagnostics.
   *
   * @returns An error identifying the document persistence boundary.
   *
   */
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DocumentPersistenceError";
  }
}
