import { isValidElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/**
 * Mocks root mounting, initialization composition, and application imports.
 *
 * @remarks
 * The bootstrap test verifies wiring only; coordinator behavior is covered by
 * the initialization and startup presentation test suites.
 *
 */
const bootstrapMocks = vi.hoisted(() => ({
  coordinator: {
    getSnapshot: vi.fn(() => ({ status: "idle" })),
    retry: vi.fn(),
    start: vi.fn(),
    subscribe: vi.fn(),
  },
  createApplicationInitialization: vi.fn(),
  createApplicationQueryClient: vi.fn(),
  createRoot: vi.fn(),
  getCurrentSession: vi.fn(),
  queryClient: { queryClientMarker: "query-client" },
  renderRoot: vi.fn(),
}));

vi.mock("react-dom/client", () => ({
  default: { createRoot: bootstrapMocks.createRoot },
}));

vi.mock("@/App.js", () => ({
  default: function TestApplication() {
    return null;
  },
}));

vi.mock("@/app/composition/app-dependencies.js", () => ({
  appDependencies: {
    getCurrentSession: bootstrapMocks.getCurrentSession,
  },
}));

vi.mock("@/app/initialization/application-initialization.js", () => ({
  createApplicationInitialization:
    bootstrapMocks.createApplicationInitialization,
}));

vi.mock("@/app/query/application-query-client.js", () => ({
  createApplicationQueryClient: bootstrapMocks.createApplicationQueryClient,
}));

/**
 * Error message raised when the startup container is absent from the tree.
 *
 * @remarks
 * Both traversal paths share the failure so missing wiring is unambiguous.
 *
 */
const missingStartupMessage = "ApplicationStartup was not rendered.";

/**
 * Props exposed by the rendered startup container element.
 *
 * @remarks
 * The bootstrap test reads these values from the React provider tree without
 * mounting the application.
 *
 */
interface StartupContainerProps {
  /**
   * Observable initialization coordinator supplied to the startup container.
   *
   * @remarks
   * The test compares it with the coordinator created during bootstrap.
   *
   */
  readonly coordinator: unknown;
  /**
   * Renderer invoked by the startup container after initialization completes.
   *
   * @remarks
   * The bootstrap test calls it to verify the application element wiring.
   *
   */
  readonly renderApplication: () => ReactNode;
}

/**
 * Candidate props for detecting the startup container element.
 *
 * @remarks
 * Only the coordinator and renderer props distinguish the startup element
 * from provider elements.
 *
 */
interface StartupContainerElementProps {
  /**
   * Observable initialization coordinator prop, when present.
   *
   * @remarks
   * Its presence identifies the startup container element.
   *
   */
  readonly coordinator?: unknown;
  /**
   * Application renderer prop, when present.
   *
   * @remarks
   * The bootstrap container receives a function that renders the application.
   *
   */
  readonly renderApplication?: () => ReactNode;
  /**
   * Nested provider children, when present.
   *
   * @remarks
   * Provider elements forward their children to traverse the tree.
   *
   */
  readonly children?: ReactNode;
}

/**
 * Candidate props for traversing provider children.
 *
 * @remarks
 * Elements without startup props contribute their children for inspection.
 *
 */
interface ChildrenContainerProps {
  /**
   * Nested provider children that may wrap the startup container.
   *
   * @remarks
   * Single and array children are both traversed by the search helper.
   *
   */
  readonly children?: ReactNode;
}

/**
 * Candidate props for locating the query client provider.
 *
 * @remarks
 * The provider receives a client and wraps the remaining provider tree.
 *
 */
interface QueryClientElementProps {
  /**
   * Query client supplied to the provider, when present.
   *
   * @remarks
   * The bootstrap test compares it with the created query client.
   *
   */
  readonly client?: unknown;
  /**
   * Nested provider children, when present.
   *
   * @remarks
   * Provider elements forward their children to traverse the tree.
   *
   */
  readonly children?: ReactNode;
}

/**
 * Finds the startup container element inside the rendered provider tree.
 *
 * @remarks
 * The helper recursively inspects React element children because providers
 * wrap the startup container without exposing it directly.
 *
 * @param node - React node to inspect.
 *
 * @returns Props passed to ApplicationStartup.
 *
 * @throws {Error} If the startup container is absent.
 *
 */
function findStartupProps(node: ReactNode): StartupContainerProps {
  const isStartupCandidate = isValidElement<StartupContainerElementProps>(node);
  if (isStartupCandidate) {
    const coordinator = node.props.coordinator;
    const renderApplication = node.props.renderApplication;
    const hasCoordinator = coordinator !== undefined;
    const hasRenderApplication = typeof renderApplication === "function";
    const isStartupContainer = hasCoordinator && hasRenderApplication;
    if (isStartupContainer) {
      return {
        coordinator,
        renderApplication,
      };
    }
  }
  const hasTraversableChildren = isValidElement<ChildrenContainerProps>(node);
  if (hasTraversableChildren) {
    return findStartupPropsInChildren(node.props.children);
  }
  throw new Error(missingStartupMessage);
}

/**
 * Searches provider children for the startup container element.
 *
 * @remarks
 * Each child subtree is inspected until the startup container is found.
 *
 * @param children - Provider children to inspect.
 *
 * @returns Props passed to the first startup container found.
 *
 * @throws {Error} If no descendant contains the startup container.
 *
 */
function findStartupPropsInChildren(
  children: ReactNode,
): StartupContainerProps {
  const isChildCollection = Array.isArray(children);
  const childArray: readonly ReactNode[] = isChildCollection
    ? children
    : [children];
  for (const child of childArray) {
    try {
      return findStartupProps(child);
    } catch {
      continue;
    }
  }
  throw new Error(missingStartupMessage);
}

/**
 * Finds the query client passed to QueryClientProvider.
 *
 * @remarks
 * The helper walks the provider tree because the query client is passed to a
 * nested provider rather than exposed on the rendered root.
 *
 * @param node - React node to inspect.
 *
 * @returns Query client prop value, or undefined.
 *
 */
function findQueryClient(node: ReactNode): unknown {
  const isQueryClientCandidate = isValidElement<QueryClientElementProps>(node);
  if (isQueryClientCandidate) {
    const client = node.props.client;
    const hasClient = client !== undefined;
    if (hasClient) {
      return client;
    }
    const currentChild = node.props.children;
    const isChildCollection = Array.isArray(currentChild);
    const childArray: readonly ReactNode[] = isChildCollection
      ? currentChild
      : [currentChild];
    for (const child of childArray) {
      const nestedClient = findQueryClient(child);
      const hasNestedClient = nestedClient !== undefined;
      if (hasNestedClient) {
        return nestedClient;
      }
    }
  }
  return undefined;
}

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '<div id="root"></div>';
  bootstrapMocks.createApplicationInitialization.mockReset();
  bootstrapMocks.createApplicationInitialization.mockReturnValue(
    bootstrapMocks.coordinator,
  );
  bootstrapMocks.createApplicationQueryClient.mockReset();
  bootstrapMocks.createApplicationQueryClient.mockReturnValue(
    bootstrapMocks.queryClient,
  );
  bootstrapMocks.createRoot.mockReset();
  bootstrapMocks.createRoot.mockReturnValue({
    render: bootstrapMocks.renderRoot,
  });
  bootstrapMocks.renderRoot.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("composes providers and the observable startup container with the real coordinator", async () => {
  await import("@/main.js");

  expect(bootstrapMocks.createRoot).toHaveBeenCalledWith(
    document.getElementById("root"),
  );
  expect(bootstrapMocks.createApplicationQueryClient).toHaveBeenCalledOnce();
  expect(bootstrapMocks.createApplicationInitialization).toHaveBeenCalledWith({
    getCurrentSession: bootstrapMocks.getCurrentSession,
    queryClient: bootstrapMocks.queryClient,
  });
  expect(bootstrapMocks.renderRoot).toHaveBeenCalledOnce();
  const renderedTree = bootstrapMocks.renderRoot.mock
    .calls[0]?.[0] as ReactNode;
  expect(findQueryClient(renderedTree)).toBe(bootstrapMocks.queryClient);
  const startupProps = findStartupProps(renderedTree);
  expect(startupProps.coordinator).toBe(bootstrapMocks.coordinator);
  const renderedApplication = startupProps.renderApplication();
  expect(isValidElement(renderedApplication)).toBe(true);
});

it("fails explicitly when the application root element is absent", async () => {
  document.body.innerHTML = "";
  await expect(import("@/main.js")).rejects.toThrow(
    "The application root element is missing.",
  );
  expect(bootstrapMocks.renderRoot).not.toHaveBeenCalled();
});
