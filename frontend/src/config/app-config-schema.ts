import { z } from "zod";

import { supportedLocales } from "@/config/supported-locales.js";

/**
 * Defines the available envelope API modes.
 *
 * @remarks
 * Configuration validation uses these values as the union discriminator.
 *
 */
export const apiModes = {
  http: "http",
  mock: "mock",
} as const;

/**
 * Provides defaults used when constructing application configuration.
 *
 * @remarks
 * The mock API base path is resolved against the browser origin.
 *
 */
export const appConfigDefaults = {
  mockApiBaseUrl: "/api",
  mockWorkspaceId: "demo-workspace",
  mockLatency: {
    enabled: true,
    minMs: 1_000,
    maxMs: 4_000,
  },
} as const;

/**
 * Largest timer delay supported by browser timeout implementations.
 *
 * @remarks
 * Larger values can overflow and produce unexpected early callbacks.
 *
 */
const maximumTimerDelayMs = 2_147_483_647;

/**
 * Parses an integer environment value while allowing a numeric default.
 *
 * @remarks
 * The fallback passes through the same string validation as Vite values.
 *
 * @param defaultValue - Millisecond value applied when the variable is absent.
 *
 * @returns A validated, non-negative integer number of milliseconds.
 *
 */
function mockLatencyMilliseconds(defaultValue: number) {
  return z.preprocess(
    (value) => value ?? String(defaultValue),
    z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().min(0).max(maximumTimerDelayMs)),
  );
}

/**
 * Describes parsed endpoints for the inclusive mock delay interval.
 *
 * @remarks
 * Values are integer milliseconds produced by the environment schema.
 *
 */
interface MockLatencyBounds {
  /**
   * Inclusive maximum delay in milliseconds.
   *
   * @remarks
   * It must be greater than or equal to the minimum.
   *
   */
  readonly maxMs: number;
  /**
   * Inclusive minimum delay in milliseconds.
   *
   * @remarks
   * It must be a non-negative integer.
   *
   */
  readonly minMs: number;
}

/**
 * Confirms that the inclusive maximum does not precede the minimum.
 *
 * @remarks
 * Range ordering is validated after both environment values are parsed.
 *
 * @param bounds - Parsed endpoints for the configured response delay.
 *
 * @returns Whether the configured maximum covers the minimum.
 *
 */
function hasOrderedMockLatencyBounds(bounds: MockLatencyBounds): boolean {
  return bounds.maxMs >= bounds.minMs;
}

/**
 * Parses randomized latency settings supplied by the mock-only environment.
 *
 * @remarks
 * Delay bounds are inclusive milliseconds and the maximum cannot precede the
 * minimum. These values are not accepted by production HTTP configuration.
 *
 */
const mockLatencySchema = z
  .strictObject({
    /**
     * Enables mock response latency and defaults to true for the demo API.
     *
     * @remarks
     * The environment value must be the literal string `"true"` or `"false"`.
     *
     */
    enabled: z.preprocess(
      (value) => value ?? String(appConfigDefaults.mockLatency.enabled),
      z.enum(["true", "false"]).transform((value) => value === "true"),
    ),
    /**
     * Minimum inclusive response delay in integer milliseconds.
     *
     * @remarks
     * An omitted value uses the configured default minimum.
     *
     */
    minMs: mockLatencyMilliseconds(appConfigDefaults.mockLatency.minMs),
    /**
     * Maximum inclusive response delay in integer milliseconds.
     *
     * @remarks
     * It must be greater than or equal to the parsed minimum.
     *
     */
    maxMs: mockLatencyMilliseconds(appConfigDefaults.mockLatency.maxMs),
  })
  .refine(hasOrderedMockLatencyBounds, {
    error: "Maximum mock latency must be greater than or equal to minimum.",
    path: ["maxMs"],
  });

/**
 * Validates the environment-derived application configuration.
 *
 * @remarks
 * HTTP mode requires a URL; mock mode permits an omitted API base URL.
 * Both modes default the locale to Brazilian Portuguese.
 *
 *
 */
export const appConfigSchema = z.discriminatedUnion("apiMode", [
  z.strictObject({
    apiMode: z.literal(apiModes.mock),
    apiBaseUrl: z.string().optional(),
    mockLatency: mockLatencySchema,
    workspaceId: z
      .string()
      .trim()
      .min(1)
      .default(appConfigDefaults.mockWorkspaceId),
    locale: z
      .enum(supportedLocales)
      .default(supportedLocales.brazilianPortuguese),
  }),
  z.strictObject({
    apiMode: z.literal(apiModes.http),
    apiBaseUrl: z.url(),
    workspaceId: z.string().trim().min(1).optional(),
    locale: z
      .enum(supportedLocales)
      .default(supportedLocales.brazilianPortuguese),
  }),
]);

/**
 * Represents validated application configuration.
 *
 * @remarks
 * Its shape follows the selected API mode in the configuration schema.
 *
 *
 */
export type AppConfig = z.output<typeof appConfigSchema>;
