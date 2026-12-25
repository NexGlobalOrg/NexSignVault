import { vi } from "vitest";

/**
 * Spy replacing MSW's browser worker setup in isolated startup tests.
 *
 * @remarks
 * The package Vitest alias routes `msw/browser` to this module so startup
 * behavior is tested without registering a service worker or using a browser.
 *
 */
export const setupWorker = vi.fn();
