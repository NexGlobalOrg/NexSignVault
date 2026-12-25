import { createEnvelopeHandlers } from "@/envelopes/adapters/http/envelope-handlers.js";
import type { MockLatencyOptions } from "@/envelopes/adapters/http/mock-request-latency.js";
import { createEnvelopeRepository } from "@/envelopes/adapters/persistence/envelope-repository.js";
import { MemoryEnvelopeStateStore } from "@/envelopes/adapters/persistence/memory-envelope-state-store.js";
import { createEnvelopeController } from "@/envelopes/application/controllers/envelope-controller.js";
import {
  additionalDemoEnvelopeFixtures,
  demoEnvelopeFixtures,
} from "@/envelopes/data/demo-envelope-fixtures.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * In-memory persistence isolated to the mock backend test entry point.
 *
 * @remarks
 * Tests reset this instance before each request scenario.
 *
 */
const testingStateStore = new MemoryEnvelopeStateStore();
/**
 * Workspace repository bound to the isolated test state store.
 *
 * @remarks
 * Its persistence lifetime is limited to this test module process.
 *
 */
const testingRepository = createEnvelopeRepository(testingStateStore);
/**
 * Deterministic controller used by package integration tests.
 *
 * @remarks
 * Its injected clock makes created envelope timestamps reproducible.
 *
 */
const testingController = createEnvelopeController(
  testingRepository,
  () => new Date("2025-01-08T12:00:00.000Z"),
);

/**
 * Delay policy that keeps mock backend unit tests deterministic.
 *
 * @remarks
 * A disabled policy bypasses randomness and timer creation entirely.
 *
 */
const disabledTestLatency: MockLatencyOptions = {
  enabled: false,
  maxMs: 0,
  minMs: 0,
};

/**
 * Test-only handlers that skip randomized response delays.
 *
 * @remarks
 * The dedicated testing export keeps unit tests fast and deterministic.
 *
 */
export const envelopeHandlers = createEnvelopeHandlers(
  testingController,
  disabledTestLatency,
);

/**
 * Resets the test workspace and initializes its deterministic seed records.
 *
 * @remarks
 * Test cases call this before requests to avoid state leaking across cases.
 *
 * @returns A promise that resolves after the test dataset is seeded.
 *
 */
export async function resetMockEnvelopeData(): Promise<void> {
  await testingStateStore.clear();
  await testingRepository.initialize(
    mockEnvelopeConstants.demoWorkspaceId,
    demoEnvelopeFixtures,
    additionalDemoEnvelopeFixtures,
  );
}
