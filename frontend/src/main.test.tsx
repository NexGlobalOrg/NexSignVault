import { type ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/**
 * Mocks application bootstrap boundaries before the entry module is imported.
 *
 * @remarks
 * Resetting these references lets each unit case control startup mode and
 * observe rendering without creating a real application root.
 *
 */
const bootstrapMocks = vi.hoisted(() => ({
  createRoot: vi.fn(),
  getAppConfig: vi.fn(),
  i18nReady: Promise.resolve(),
  renderRoot: vi.fn<(element: ReactNode) => void>(),
  startMockBackend: vi.fn(),
  unmountRoot: vi.fn(),
  startupMessages: {
    starting: "translated:common:app.starting",
    startupError: "translated:common:app.startupError",
  },
}));

/**
 * Number of renders requested during successful startup.
 *
 * @remarks
 * Bootstrap first renders a loading message and then the application tree.
 *
 */
const expectedApplicationRenderCount = 2;
/**
 * Localized text shown while translations and services initialize.
 *
 * @remarks
 * The bootstrap mock supplies this message without waiting for i18next.
 *
 */
const translatedStartupLabel = bootstrapMocks.startupMessages.starting;
/**
 * Localized text shown when application startup fails.
 *
 * @remarks
 * Startup failures replace the root contents with an alert.
 *
 */
const translatedStartupError = bootstrapMocks.startupMessages.startupError;
/**
 * Diagnostic message emitted when application bootstrap rejects.
 *
 * @remarks
 * The error handler logs this stable message before replacing the root content.
 *
 */
const bootstrapFailureMessage = "NexSignVault failed to start.";

/**
 * Selector for the startup failure announced to assistive technology.
 *
 * @remarks
 * Bootstrap writes this role directly when React cannot complete startup.
 *
 */
const startupAlertSelector = '[role="alert"]';

/**
 * Failure raised when a deferred translation fixture was not initialized.
 *
 * @remarks
 * Both deferred-startup cases require an explicit promise resolver.
 *
 */
const missingTranslationResolver =
  "The translation resolver was not initialized.";

vi.mock("react-dom/client", () => ({
  default: { createRoot: bootstrapMocks.createRoot },
}));

vi.mock("@/config/app-config-schema.js", () => ({
  apiModes: { mock: "mock" },
}));

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: bootstrapMocks.getAppConfig,
}));

vi.mock("@/i18n.js", () => ({
  get i18nReady() {
    return bootstrapMocks.i18nReady;
  },
  startupMessages: bootstrapMocks.startupMessages,
}));

vi.mock("@nexsignvault/mock-backend/browser", () => ({
  startMockBackend: bootstrapMocks.startMockBackend,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("MODE", "demo");
  vi.stubEnv("DEV", true);
  document.body.innerHTML = '<div id="root"></div>';
  bootstrapMocks.createRoot.mockReset();
  bootstrapMocks.getAppConfig.mockReset();
  bootstrapMocks.getAppConfig.mockReturnValue({
    apiMode: "mock",
    mockLatency: { enabled: true, maxMs: 4_000, minMs: 1_000 },
  });
  bootstrapMocks.i18nReady = Promise.resolve();
  bootstrapMocks.renderRoot.mockReset();
  bootstrapMocks.startMockBackend.mockResolvedValue(undefined);
  bootstrapMocks.unmountRoot.mockReset();
  bootstrapMocks.createRoot.mockReturnValue({
    render: bootstrapMocks.renderRoot,
    unmount: bootstrapMocks.unmountRoot,
  });
});

it("shows localized startup feedback while the mock backend initializes", async () => {
  let resolveBackend: ((value: void | PromiseLike<void>) => void) | undefined;
  const backendReady = new Promise<void>((resolve) => {
    resolveBackend = resolve;
  });
  bootstrapMocks.startMockBackend.mockReturnValue(backendReady);

  await import("@/main.js");
  const { StartupSkeleton: startupSkeleton } =
    await import("@/app/components/StartupSkeleton.js");
  await vi.waitFor(() => {
    expect(bootstrapMocks.renderRoot).toHaveBeenCalledOnce();
  });
  await vi.waitFor(() => {
    expect(bootstrapMocks.startMockBackend).toHaveBeenCalledWith({
      enabled: true,
      maxMs: 4_000,
      minMs: 1_000,
    });
  });

  expect(bootstrapMocks.createRoot).toHaveBeenCalledOnce();
  expect(bootstrapMocks.renderRoot.mock.calls[0]?.[0]).toMatchObject({
    type: startupSkeleton,
    props: { label: translatedStartupLabel },
  });

  const backendResolver = resolveBackend;
  const isBackendResolverMissing = backendResolver === undefined;
  if (isBackendResolverMissing) {
    throw new Error("The mock backend resolver was not initialized.");
  }
  backendResolver(undefined);
  await vi.waitFor(() => {
    expect(bootstrapMocks.renderRoot).toHaveBeenCalledTimes(
      expectedApplicationRenderCount,
    );
  });
});

it("shows startup feedback while translation initialization is pending", async () => {
  let resolveTranslations:
    ((value: void | PromiseLike<void>) => void) | undefined;
  bootstrapMocks.i18nReady = new Promise<void>((resolve) => {
    resolveTranslations = resolve;
  });

  await import("@/main.js");

  expect(bootstrapMocks.renderRoot).toHaveBeenCalledOnce();
  expect(bootstrapMocks.renderRoot.mock.calls[0]?.[0]).toMatchObject({
    props: { label: translatedStartupLabel },
  });
  expect(bootstrapMocks.getAppConfig).not.toHaveBeenCalled();

  const resolver = resolveTranslations;
  const isResolverMissing = resolver === undefined;
  if (isResolverMissing) {
    throw new Error(missingTranslationResolver);
  }
  resolver(undefined);
  await vi.waitFor(() => {
    expect(bootstrapMocks.renderRoot).toHaveBeenCalledTimes(
      expectedApplicationRenderCount,
    );
  });
});

it("shows the startup error if translation initialization rejects", async () => {
  let resolveTranslations:
    ((value: void | PromiseLike<void>) => void) | undefined;
  const startupError = new Error("translations unavailable");
  bootstrapMocks.i18nReady = new Promise<void>((resolve) => {
    resolveTranslations = resolve;
  });
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);

  await import("@/main.js");
  const resolver = resolveTranslations;
  const isResolverMissing = resolver === undefined;
  if (isResolverMissing) {
    throw new Error(missingTranslationResolver);
  }
  resolver(Promise.reject(startupError));

  await vi.waitFor(() => {
    expect(document.querySelector(startupAlertSelector)).toHaveTextContent(
      translatedStartupError,
    );
  });
  expect(consoleError).toHaveBeenCalledWith(
    bootstrapFailureMessage,
    startupError,
  );
  expect(bootstrapMocks.unmountRoot).toHaveBeenCalledOnce();
});

it("skips the mock backend when the configured API mode is production", async () => {
  vi.stubEnv("MODE", "production");
  vi.stubEnv("DEV", false);
  bootstrapMocks.getAppConfig.mockReturnValue({ apiMode: "production" });

  await import("@/main.js");
  await vi.waitFor(() => {
    expect(bootstrapMocks.renderRoot).toHaveBeenCalledTimes(
      expectedApplicationRenderCount,
    );
  });

  expect(bootstrapMocks.startMockBackend).not.toHaveBeenCalled();
});

it("shows a localized startup error when loading the API configuration throws", async () => {
  const startupError = new Error("configuration unavailable");
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  bootstrapMocks.getAppConfig.mockImplementation(() => {
    throw startupError;
  });

  await import("@/main.js");
  await vi.waitFor(() => {
    expect(document.body).toHaveTextContent(translatedStartupError);
  });

  expect(document.querySelector(startupAlertSelector)).toHaveTextContent(
    translatedStartupError,
  );
  expect(consoleError).toHaveBeenCalledWith(
    bootstrapFailureMessage,
    startupError,
  );
  expect(bootstrapMocks.createRoot).toHaveBeenCalledOnce();
  expect(bootstrapMocks.unmountRoot).toHaveBeenCalledOnce();
});
