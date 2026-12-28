import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiModes, appConfigDefaults } from "@/config/app-config-schema.js";

/**
 * Environment key that selects mock or production HTTP behavior.
 *
 * @remarks
 * Tests stub this Vite value before importing the cached configuration module.
 *
 */
const apiModeEnvironmentKey = "VITE_API_MODE";
/**
 * Environment key that supplies the HTTP service base URL.
 *
 * @remarks
 * Mock mode permits this value to be omitted.
 *
 */
const apiBaseUrlEnvironmentKey = "VITE_API_BASE_URL";
/**
 * Environment key that selects the application translation locale.
 *
 * @remarks
 * Unsupported values are rejected during startup configuration parsing.
 *
 */
const localeEnvironmentKey = "VITE_APP_LOCALE";
/**
 * Environment key that scopes API requests to a workspace.
 *
 * @remarks
 * Mock mode supplies a demo workspace when no value is configured.
 *
 */
const workspaceEnvironmentKey = "VITE_WORKSPACE_ID";
/**
 * HTTP API origin used by endpoint-resolution cases.
 *
 * @remarks
 * The fixture uses an isolated hostname and makes no network requests.
 *
 */
const apiOrigin = "https://api.example.test";
/**
 * Workspace identifier used to verify whitespace normalization.
 *
 * @remarks
 * The schema trims configured workspace identifiers before returning them.
 *
 */
const configuredWorkspaceId = "workspace-a";
/**
 * Alternate workspace identifier used by runtime switching coverage.
 *
 * @remarks
 * It is distinct from the initial configured scope.
 *
 */
const alternateWorkspaceId = "north-consulting";
/**
 * Environment key that enables randomized mock response latency.
 *
 * @remarks
 * Only mock API mode reads these values.
 *
 */
const mockLatencyEnabledEnvironmentKey = "VITE_MOCK_LATENCY_ENABLED";
/**
 * Environment keys that bound the inclusive mock response delay.
 *
 * @remarks
 * Values are integer milliseconds and the maximum cannot be less than the minimum.
 *
 */
const mockLatencyMinimumEnvironmentKey = "VITE_MOCK_LATENCY_MIN_MS";
/**
 * Environment key for the inclusive maximum mock response delay.
 *
 * @remarks
 * Tests use it to verify valid and inverted latency ranges.
 *
 */
const mockLatencyMaximumEnvironmentKey = "VITE_MOCK_LATENCY_MAX_MS";

/**
 * Loads fresh configuration state after each environment setup.
 *
 * @remarks
 * Dynamic import observes the Vite environment stubs and resets the module cache.
 *
 * @returns The application configuration and endpoint builders.
 *
 */
async function loadAppConfigModule() {
  return import("@/config/app-config.js");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv(apiModeEnvironmentKey, apiModes.mock);
});

it("applies mock defaults and caches the validated configuration", async () => {
  const { getAppConfig } = await loadAppConfigModule();
  const configuration = getAppConfig();

  expect(configuration).toEqual({
    apiMode: apiModes.mock,
    mockLatency: appConfigDefaults.mockLatency,
    locale: "pt-BR",
    workspaceId: appConfigDefaults.mockWorkspaceId,
  });

  vi.stubEnv(apiModeEnvironmentKey, apiModes.http);
  expect(getAppConfig()).toBe(configuration);
});

it("updates runtime workspace scope without replacing immutable settings", async () => {
  const { getAppConfig, setRuntimeWorkspaceId } = await loadAppConfigModule();
  const initial = getAppConfig();

  setRuntimeWorkspaceId(alternateWorkspaceId);

  expect(getAppConfig()).toEqual({
    ...initial,
    workspaceId: alternateWorkspaceId,
  });
});

it("resolves mock endpoints against the browser origin", async () => {
  const {
    getDocumentApiUrl,
    getEnvelopeApiUrl,
    getEnvelopeListApiUrl,
    getGlobalSearchApiUrl,
  } = await loadAppConfigModule();

  expect(getEnvelopeApiUrl()).toBe(
    `${window.location.origin}${appConfigDefaults.mockApiBaseUrl}/envelopes`,
  );
  expect(getEnvelopeListApiUrl()).toBe(
    `${window.location.origin}${appConfigDefaults.mockApiBaseUrl}/v1/envelopes`,
  );
  expect(getGlobalSearchApiUrl()).toBe(
    `${window.location.origin}${appConfigDefaults.mockApiBaseUrl}/v1/search`,
  );
  expect(getDocumentApiUrl()).toBe(
    `${window.location.origin}${appConfigDefaults.mockApiBaseUrl}/v1/documents`,
  );
});

it("validates HTTP configuration and builds versioned service endpoints", async () => {
  vi.stubEnv(apiModeEnvironmentKey, apiModes.http);
  vi.stubEnv(apiBaseUrlEnvironmentKey, apiOrigin);
  vi.stubEnv(localeEnvironmentKey, "en");
  vi.stubEnv(workspaceEnvironmentKey, ` ${configuredWorkspaceId} `);

  const {
    getAppConfig,
    getDocumentApiUrl,
    getEnvelopeApiUrl,
    getEnvelopeListApiUrl,
    getGlobalSearchApiUrl,
  } = await loadAppConfigModule();

  expect(getAppConfig()).toEqual({
    apiBaseUrl: apiOrigin,
    apiMode: apiModes.http,
    locale: "en",
    workspaceId: configuredWorkspaceId,
  });
  expect(getEnvelopeApiUrl()).toBe(`${apiOrigin}/api/envelopes`);
  expect(getEnvelopeListApiUrl()).toBe(`${apiOrigin}/api/v1/envelopes`);
  expect(getGlobalSearchApiUrl()).toBe(`${apiOrigin}/api/v1/search`);
  expect(getDocumentApiUrl()).toBe(`${apiOrigin}/api/v1/documents`);
});

it("parses configurable mock latency bounds and rejects an inverted range", async () => {
  vi.stubEnv(mockLatencyEnabledEnvironmentKey, "false");
  vi.stubEnv(mockLatencyMinimumEnvironmentKey, "250");
  vi.stubEnv(mockLatencyMaximumEnvironmentKey, "750");

  const { getAppConfig } = await loadAppConfigModule();
  expect(getAppConfig()).toMatchObject({
    mockLatency: { enabled: false, maxMs: 750, minMs: 250 },
  });

  vi.resetModules();
  vi.stubEnv(mockLatencyMinimumEnvironmentKey, "900");
  vi.stubEnv(mockLatencyMaximumEnvironmentKey, "500");
  const { getAppConfig: loadInvalidConfiguration } =
    await loadAppConfigModule();

  expect(() => loadInvalidConfiguration()).toThrow(/mockLatency\.maxMs/);
});

it("rejects HTTP mode without a valid API base URL", async () => {
  vi.stubEnv(apiModeEnvironmentKey, apiModes.http);
  const { getAppConfig } = await loadAppConfigModule();

  expect(() => getAppConfig()).toThrow(
    /Invalid application configuration: apiBaseUrl:/,
  );
});
