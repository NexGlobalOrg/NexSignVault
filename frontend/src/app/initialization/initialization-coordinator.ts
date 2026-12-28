/**
 * Possible lifecycle states for one initialization operation.
 *
 * @remarks
 * Operations begin pending, transition to running when scheduled, and settle
 * as either completed or failed.
 *
 */
export type InitializationOperationState =
  "pending" | "running" | "completed" | "failed";

/**
 * Possible lifecycle states for the complete initialization plan.
 *
 * @remarks
 * The coordinator starts idle, runs scheduled operations, and reaches either a
 * completed or failed terminal state.
 *
 */
export type InitializationStatus = "idle" | "running" | "completed" | "failed";

/**
 * Default timeout applied to operations that do not specify their own bound.
 *
 * @remarks
 * The bound prevents a stalled required operation from blocking startup
 * indefinitely when no per-operation timeout is supplied.
 *
 */
const defaultInitializationOperationTimeoutMs = 30_000;

/**
 * Type alias for the shared operation definition list.
 *
 * @remarks
 * The alias keeps coordinator signatures readable without exposing a mutable
 * array contract.
 *
 */
type OperationPlan = readonly InitializationOperationDefinition[];

/**
 * Timer handle returned by the runtime for one operation timeout.
 *
 * @remarks
 * Keeping the handle type in one alias avoids repeating generic timer types
 * across coordinator fields.
 *
 */
type TimerHandle = ReturnType<typeof globalThis.setTimeout>;

/**
 * Context supplied to each running initialization operation.
 *
 * @remarks
 * The context lets operations observe cancellation and read dependency results
 * without direct access to coordinator internals.
 *
 */
interface InitializationOperationContext {
  /**
   * Signal aborted when the operation times out, fails, or is superseded.
   *
   * @remarks
   * Operations should stop their work when this signal fires.
   *
   */
  readonly signal: AbortSignal;
  /**
   * Reads the resolved result of a completed dependency operation.
   *
   * @remarks
   * Unknown operation ids resolve to undefined rather than throwing.
   *
   */
  readonly getResult: (operationId: string) => unknown;
}

/**
 * Defines one real initialization operation and its scheduling constraints.
 *
 * @remarks
 * Operations run only after every dependency listed in `dependsOn` completes
 * successfully.
 *
 */
export interface InitializationOperationDefinition {
  /**
   * Stable identifier used in snapshots, dependencies, and result lookup.
   *
   * @remarks
   * Identifiers must be unique across the initialization plan.
   *
   */
  readonly id: string;
  /**
   * Operation ids that must complete before this operation starts.
   *
   * @remarks
   * An omitted or empty list allows immediate scheduling.
   *
   */
  readonly dependsOn?: readonly string[];
  /**
   * Per-operation timeout in milliseconds; defaults to the coordinator bound.
   *
   * @remarks
   * Exceeding the bound aborts the signal and fails the operation.
   *
   */
  readonly timeoutMs?: number;
  /**
   * Actual work performed for this operation, receiving its abort context.
   *
   * @remarks
   * The result is retained for dependent operations until retry resets it.
   *
   */
  readonly run: (context: InitializationOperationContext) => unknown;
}

/**
 * Immutable state view of one initialization operation.
 *
 * @remarks
 * Snapshots are replaced on each observable transition so subscribers can
 * compare references safely.
 *
 */
interface InitializationOperationSnapshot {
  /**
   * Stable identifier matching the operation definition.
   *
   * @remarks
   * The identifier follows the plan's display order.
   *
   */
  readonly id: string;
  /**
   * Current pending, running, completed, or failed state.
   *
   * @remarks
   * Failed operations retain their state until a retry resets them.
   *
   */
  readonly state: InitializationOperationState;
  /**
   * Failure reason when the operation failed; otherwise undefined.
   *
   * @remarks
   * The value is cleared when a retry resets the operation.
   *
   */
  readonly error: unknown;
}

/**
 * Immutable observable state for the complete initialization coordinator.
 *
 * @remarks
 * Snapshots combine the coordinator status, ordered operation states, and
 * measured completion progress.
 *
 */
interface InitializationSnapshot {
  /**
   * Current coordinator status.
   *
   * @remarks
   * Status transitions from idle to running and finally to a terminal state.
   *
   */
  readonly status: InitializationStatus;
  /**
   * Ordered snapshots for every registered operation.
   *
   * @remarks
   * Order matches the supplied operation plan for deterministic presentation.
   *
   */
  readonly operations: readonly InitializationOperationSnapshot[];
  /**
   * Failed operation id or the first currently running operation id.
   *
   * @remarks
   * This value is undefined when no operation is running or failed.
   *
   */
  readonly currentOperationId: string | undefined;
  /**
   * Failed operation id when startup failed; otherwise undefined.
   *
   * @remarks
   * The value identifies the operation that triggered the failure path.
   *
   */
  readonly failedOperationId: string | undefined;
  /**
   * Number of required operations that have successfully completed.
   *
   * @remarks
   * Only completed operations contribute to this count.
   *
   */
  readonly completedOperations: number;
  /**
   * Total number of required operations in the plan.
   *
   * @remarks
   * An empty plan reports zero required operations.
   *
   */
  readonly requiredOperations: number;
  /**
   * Measured task-completion percentage, or undefined when not measurable.
   *
   * @remarks
   * Empty plans have indeterminate progress and report undefined.
   *
   */
  readonly progress: number | undefined;
}

/**
 * Factory options for an initialization coordinator.
 *
 * @remarks
 * Options may override the default timeout applied to operations without a
 * specific bound.
 *
 */
export interface InitializationCoordinatorOptions {
  /**
   * Default per-operation timeout in milliseconds.
   *
   * @remarks
   * Falls back to the coordinator default when omitted.
   *
   */
  readonly defaultTimeoutMs?: number | undefined;
}

/**
 * Completion percentage used to scale measured progress.
 *
 * @remarks
 * Progress reports the rounded share of completed required operations.
 *
 */
const percentageScale = 100;

/**
 * Retry failure message shown when initialization has not failed.
 *
 * @remarks
 * Retrying is only valid after a failed initialization attempt.
 *
 */
const retryFailureMessage =
  "Initialization can only be retried after a failed state.";

/**
 * Error raised when an initialization operation exceeds its measured timeout.
 *
 * @remarks
 * The error retains the operation identifier and elapsed timeout bound for
 * diagnostics in snapshots.
 *
 */
export class InitializationOperationTimeoutError extends Error {
  /**
   * Identifier of the operation that timed out.
   *
   * @remarks
   * The identifier matches the failed operation snapshot.
   *
   */
  readonly operationId: string;
  /**
   * Timeout bound that elapsed in milliseconds.
   *
   * @remarks
   * The value comes from the operation override or coordinator default.
   *
   */
  readonly timeoutMs: number;

  /**
   * Creates a timeout error for one operation.
   *
   * @remarks
   * The error name is set explicitly so consumers can distinguish timeout
   * failures from unrelated errors.
   *
   * @param operationId - Identifier of the timed-out operation.
   *
   * @param timeoutMs - Elapsed timeout bound in milliseconds.
   *
   */
  constructor(operationId: string, timeoutMs: number) {
    super(
      `Initialization operation "${operationId}" timed out after ${timeoutMs}ms.`,
    );
    this.name = "InitializationOperationTimeoutError";
    this.operationId = operationId;
    this.timeoutMs = timeoutMs;
  }
}

/**
 * Coordinates real initialization operations and exposes their observable state.
 *
 * @remarks
 * Operations without dependencies start in parallel; dependent operations start
 * only after every dependency completes. Progress is derived only from the
 * count of successfully completed required operations. No timer or simulated
 * increment contributes to progress; timers only enforce operation timeouts.
 *
 */
export class InitializationCoordinator {
  /**
   * Ordered operation definitions owned by this coordinator.
   *
   * @remarks
   * The list is copied at construction to keep snapshots stable.
   *
   */
  private readonly operations: readonly InitializationOperationDefinition[];
  /**
   * Current lifecycle state for each operation id.
   *
   * @remarks
   * Missing entries are treated as pending when building snapshots.
   *
   */
  private readonly states = new Map<string, InitializationOperationState>();
  /**
   * Failure reasons stored for failed operations.
   *
   * @remarks
   * Entries are deleted when an operation is reset or restarted.
   *
   */
  private readonly errors = new Map<string, unknown>();
  /**
   * Resolved results retained for dependent operations.
   *
   * @remarks
   * Results survive retries for operations that already completed.
   *
   */
  private readonly results = new Map<string, unknown>();
  /**
   * Active attempt identifiers used to ignore stale settlements.
   *
   * @remarks
   * A mismatch between the stored and expected attempt is treated as stale.
   *
   */
  private readonly attempts = new Map<string, number>();
  /**
   * Abort controllers for currently running operations.
   *
   * @remarks
   * Controllers are removed once an attempt settles or is cancelled.
   *
   */
  private readonly abortControllers = new Map<string, AbortController>();
  /**
   * Active timeout handles keyed by operation id.
   *
   * @remarks
   * Handles are cleared whenever their operation attempt settles.
   *
   */
  private readonly timeoutHandles = new Map<string, TimerHandle>();
  /**
   * Subscribed snapshot-change listeners.
   *
   * @remarks
   * Listeners are invoked after every observable state transition.
   *
   */
  private readonly listeners = new Set<() => void>();
  /**
   * Default timeout applied when an operation omits its own bound.
   *
   * @remarks
   * The value is fixed when the coordinator is constructed.
   *
   */
  private readonly defaultTimeoutMs: number;
  /**
   * Latest immutable snapshot exposed to subscribers.
   *
   * @remarks
   * The snapshot is rebuilt on each observable transition.
   *
   */
  private snapshot: InitializationSnapshot;
  /**
   * Current coordinator lifecycle status.
   *
   * @remarks
   * The coordinator begins idle before the first start call.
   *
   */
  private status: InitializationStatus = "idle";
  /**
   * Identifier of the operation that failed startup, when any.
   *
   * @remarks
   * The value is cleared when initialization is retried.
   *
   */
  private failedOperationId: string | undefined;
  /**
   * Monotonic counter used to assign operation attempt identifiers.
   *
   * @remarks
   * Each started attempt receives a strictly increasing identifier.
   *
   */
  private attemptSequence = 0;
  /**
   * Promise resolved when the active run reaches a terminal state.
   *
   * @remarks
   * The reference is cleared once the terminal snapshot is delivered.
   *
   */
  private completionPromise: Promise<InitializationSnapshot> | undefined;
  /**
   * Resolver that settles the active completion promise.
   *
   * @remarks
   * It is undefined while no run is awaiting terminal completion.
   *
   */
  private resolveCompletion:
    ((snapshot: InitializationSnapshot) => void) | undefined;

  /**
   * Creates a coordinator for the supplied operation plan.
   *
   * @remarks
   * The operation plan is validated for unique identifiers, known dependencies,
   * and dependency cycles before any state is stored.
   *
   * @param operations - Required initialization operations in display order.
   *
   * @param options - Optional coordinator timeout configuration.
   *
   * @throws {Error} If ids duplicate, dependencies are unknown, or cycles exist.
   *
   */
  constructor(
    operations: readonly InitializationOperationDefinition[],
    options: InitializationCoordinatorOptions = {},
  ) {
    this.validateOperations(operations);
    this.operations = [...operations];
    this.defaultTimeoutMs =
      options.defaultTimeoutMs ?? defaultInitializationOperationTimeoutMs;
    for (const { id } of this.operations) this.states.set(id, "pending");
    this.snapshot = this.buildSnapshot();
  }

  /**
   * Subscribes a listener to immutable snapshot changes.
   *
   * @remarks
   * Listeners are stored in insertion order and notified on every transition.
   *
   * @param listener - Callback invoked after every observable state transition.
   *
   * @returns Unsubscribe function for the listener.
   *
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Returns the latest immutable initialization snapshot.
   *
   * @remarks
   * The returned object is not mutated by later transitions.
   *
   * @returns Current coordinator status, operation states, and progress.
   *
   */
  getSnapshot(): InitializationSnapshot {
    return this.snapshot;
  }

  /**
   * Starts scheduled initialization operations.
   *
   * @remarks
   * Calling start while running returns the active completion promise; calling
   * it after completion or failure returns the current terminal snapshot.
   *
   * @returns Promise resolving when initialization completes or fails.
   *
   */
  start(): Promise<InitializationSnapshot> {
    const isRunning = this.status === "running";
    const activeCompletion = isRunning ? this.completionPromise : undefined;
    const hasActiveCompletion = activeCompletion !== undefined;
    if (hasActiveCompletion) return activeCompletion;
    const isTerminal = this.status === "completed" || this.status === "failed";
    if (isTerminal) return Promise.resolve(this.snapshot);
    return this.beginRun();
  }

  /**
   * Retries failed and unfinished operations after a failed initialization.
   *
   * @remarks
   * Completed operations and their results are preserved; failed and pending
   * operations return to pending and are scheduled again by dependency order.
   *
   * @returns Promise resolving when the retried initialization reaches a terminal state.
   *
   * @throws {Error} If called while initialization has not failed.
   *
   */
  retry(): Promise<InitializationSnapshot> {
    const canRetry = this.status === "failed";
    if (!canRetry) throw new Error(retryFailureMessage);
    for (const operation of this.operations) {
      const isCompleted = this.states.get(operation.id) === "completed";
      if (isCompleted) continue;
      this.states.set(operation.id, "pending");
      this.errors.delete(operation.id);
      this.results.delete(operation.id);
    }
    this.failedOperationId = undefined;
    return this.beginRun();
  }

  /**
   * Transitions the coordinator into a new running attempt.
   *
   * @remarks
   * The method creates the completion promise, notifies subscribers, schedules
   * newly ready operations, and settles immediately for an already-finished
   * plan.
   *
   * @returns Promise resolving when the run reaches a terminal state.
   *
   */
  private beginRun(): Promise<InitializationSnapshot> {
    this.status = "running";
    const completionPromise = new Promise<InitializationSnapshot>((resolve) => {
      this.resolveCompletion = resolve;
    });
    this.completionPromise = completionPromise;
    this.emit();
    this.scheduleReady();
    this.completeIfFinished();
    return completionPromise;
  }

  /**
   * Validates operation identifiers, dependencies, and cycles.
   *
   * @remarks
   * Validation runs before state initialization so an invalid plan cannot
   * leave partial coordinator state behind.
   *
   * @param operations - Operation definitions to validate.
   *
   * @returns Nothing; invalid plans throw before construction continues.
   *
   * @throws {Error} If the plan contains invalid operation relationships.
   *
   */
  private validateOperations(operations: OperationPlan): void {
    const byId = new Map<string, InitializationOperationDefinition>();
    for (const operation of operations) {
      const hasOperationWithId = byId.has(operation.id);
      if (hasOperationWithId)
        throw new Error(`Operation ids must be unique: ${operation.id}.`);
      byId.set(operation.id, operation);
    }
    for (const operation of operations) {
      for (const dependency of operation.dependsOn ?? []) {
        const hasKnownDependency = byId.has(dependency);
        if (!hasKnownDependency) {
          throw new Error(
            `Initialization operation "${operation.id}" depends on unknown operation "${dependency}".`,
          );
        }
      }
    }
    const visiting = new Set<string>();
    const visited = new Set<string>();
    /**
     * Visits an operation node while detecting dependency cycles.
     *
     * @remarks
     * Operations already being visited indicate a back edge and a cycle.
     *
     * @param id - Operation identifier currently being traversed.
     *
     * @returns Nothing; cycles throw during traversal.
     *
     * @throws {Error} If traversal detects a dependency cycle.
     *
     */
    const visit = (id: string): void => {
      const isVisited = visited.has(id);
      if (isVisited) return;
      const isVisiting = visiting.has(id);
      if (isVisiting) {
        throw new Error(`Dependencies contain a cycle at "${id}".`);
      }
      visiting.add(id);
      const operation = byId.get(id);
      for (const dependency of operation?.dependsOn ?? []) visit(dependency);
      visiting.delete(id);
      visited.add(id);
    };
    for (const operation of operations) visit(operation.id);
  }

  /**
   * Creates the current immutable snapshot from internal state.
   *
   * @remarks
   * The snapshot derives progress only from completed operation states and
   * reports the failed or first running operation as current.
   *
   * @returns A new snapshot reflecting current operation states and progress.
   *
   */
  private buildSnapshot(): InitializationSnapshot {
    const snapshots = this.operations.map((operation) => ({
      id: operation.id,
      state: this.states.get(operation.id) ?? "pending",
      error: this.errors.get(operation.id),
    }));
    const completedOperations = snapshots.filter(
      (operation) => operation.state === "completed",
    ).length;
    const requiredOperations = this.operations.length;
    const hasRequiredOperations = requiredOperations > 0;
    const progress = hasRequiredOperations
      ? Math.round((completedOperations / requiredOperations) * percentageScale)
      : undefined;
    const runningOperation = snapshots.find(
      (operation) => operation.state === "running",
    );
    return {
      status: this.status,
      operations: snapshots,
      currentOperationId: this.failedOperationId ?? runningOperation?.id,
      failedOperationId: this.failedOperationId,
      completedOperations,
      requiredOperations,
      progress,
    };
  }

  /**
   * Rebuilds the snapshot and notifies all subscribed listeners.
   *
   * @remarks
   * Listeners observe the newly assigned snapshot reference.
   *
   * @returns Nothing; subscribers are notified synchronously.
   *
   */
  private emit(): void {
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) listener();
  }

  /**
   * Starts every pending operation whose dependencies have completed.
   *
   * @remarks
   * Operations are inspected in plan order; runs without dependencies start
   * immediately in the same pass.
   *
   * @returns Nothing; ready operations begin running.
   *
   */
  private scheduleReady(): void {
    const isRunning = this.status === "running";
    if (!isRunning) return;
    for (const operation of this.operations) {
      const isPending = this.states.get(operation.id) === "pending";
      if (!isPending) continue;
      const hasCompletedDependencies = (operation.dependsOn ?? []).every(
        (dependency) => this.states.get(dependency) === "completed",
      );
      if (hasCompletedDependencies) this.startOperation(operation);
    }
  }

  /**
   * Starts one operation with abort, timeout, and stale-attempt protection.
   *
   * @remarks
   * Late results from superseded attempts are ignored after a retry or timeout.
   *
   * @param operation - Operation definition to run.
   *
   * @returns Nothing; the operation runs asynchronously.
   *
   */
  private startOperation(operation: InitializationOperationDefinition): void {
    const attempt = (this.attemptSequence += 1);
    const controller = new AbortController();
    const timeoutMs = operation.timeoutMs ?? this.defaultTimeoutMs;
    this.attempts.set(operation.id, attempt);
    this.abortControllers.set(operation.id, controller);
    this.errors.delete(operation.id);
    this.states.set(operation.id, "running");
    this.emit();
    const timeoutHandle = globalThis.setTimeout(() => {
      const isCurrentAttempt = this.attempts.get(operation.id) === attempt;
      if (!isCurrentAttempt) return;
      controller.abort();
      this.failOperation(
        operation.id,
        new InitializationOperationTimeoutError(operation.id, timeoutMs),
        attempt,
      );
    }, timeoutMs);
    this.timeoutHandles.set(operation.id, timeoutHandle);
    const context: InitializationOperationContext = {
      signal: controller.signal,
      getResult: (operationId) => this.results.get(operationId),
    };
    void Promise.resolve()
      .then(() => operation.run(context))
      .then(
        (result) => {
          const isCurrentAttempt = this.attempts.get(operation.id) === attempt;
          if (!isCurrentAttempt) return;
          this.clearAttempt(operation.id);
          this.results.set(operation.id, result);
          this.states.set(operation.id, "completed");
          this.emit();
          const isRunning = this.status === "running";
          if (isRunning) this.scheduleReady();
          this.completeIfFinished();
        },
        (error: unknown) => {
          const isCurrentAttempt = this.attempts.get(operation.id) === attempt;
          if (!isCurrentAttempt) return;
          this.failOperation(operation.id, error, attempt);
        },
      );
  }

  /**
   * Clears timeout and abort resources for the current operation attempt.
   *
   * @remarks
   * Clearing attempts prevents late settlements from mutating newer attempts.
   *
   * @param operationId - Operation whose active attempt is settling.
   *
   * @returns Nothing; attempt resources are released.
   *
   */
  private clearAttempt(operationId: string): void {
    const timeoutHandle = this.timeoutHandles.get(operationId);
    const hasTimeoutHandle = timeoutHandle !== undefined;
    if (hasTimeoutHandle) {
      globalThis.clearTimeout(timeoutHandle);
      this.timeoutHandles.delete(operationId);
    }
    this.abortControllers.delete(operationId);
    this.attempts.delete(operationId);
  }

  /**
   * Marks an operation failed, cancels in-flight siblings, and resolves failure.
   *
   * @remarks
   * Sibling operations still running are aborted and returned to pending so a
   * later retry can schedule them again.
   *
   * @param operationId - Failed operation identifier.
   *
   * @param error - Error or timeout that failed the operation.
   *
   * @param attempt - Attempt identifier that failed.
   *
   * @returns Nothing; the coordinator enters the failed state.
   *
   */
  private failOperation(
    operationId: string,
    error: unknown,
    attempt: number,
  ): void {
    const isCurrentAttempt = this.attempts.get(operationId) === attempt;
    if (!isCurrentAttempt) return;
    this.clearAttempt(operationId);
    this.errors.set(operationId, error);
    this.states.set(operationId, "failed");
    this.failedOperationId = operationId;
    this.status = "failed";
    for (const operation of this.operations) {
      const isOtherRunning =
        operation.id !== operationId &&
        this.states.get(operation.id) === "running";
      if (!isOtherRunning) continue;
      this.abortControllers.get(operation.id)?.abort();
      this.clearAttempt(operation.id);
      this.states.set(operation.id, "pending");
      this.errors.delete(operation.id);
    }
    this.emit();
    this.resolveTerminal();
  }

  /**
   * Marks initialization completed when no running work and all tasks succeeded.
   *
   * @remarks
   * Completion is only recorded while the coordinator is running and no
   * operation remains running or incomplete.
   *
   * @returns Nothing; the coordinator may enter the completed state.
   *
   */
  private completeIfFinished(): void {
    const isRunning = this.status === "running";
    if (!isRunning) return;
    const hasRunningOperation = this.operations.some(
      (operation) => this.states.get(operation.id) === "running",
    );
    const isEveryOperationCompleted = this.operations.every(
      (operation) => this.states.get(operation.id) === "completed",
    );
    const isInitializationComplete =
      !hasRunningOperation && isEveryOperationCompleted;
    if (!isInitializationComplete) return;
    this.status = "completed";
    this.emit();
    this.resolveTerminal();
  }

  /**
   * Resolves the active terminal promise with the current snapshot.
   *
   * @remarks
   * The completion promise reference is cleared before the resolver runs.
   *
   * @returns Nothing; any pending completion promise is resolved.
   *
   */
  private resolveTerminal(): void {
    const resolver = this.resolveCompletion;
    this.resolveCompletion = undefined;
    this.completionPromise = undefined;
    resolver?.(this.snapshot);
  }
}
