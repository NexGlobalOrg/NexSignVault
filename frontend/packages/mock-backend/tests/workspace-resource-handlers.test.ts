import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";
import type { Template } from "@nexsignvault/validation/templates";

import { createContactHandlers } from "@/contacts/adapters/http/contact-handlers.js";
import { createContactController } from "@/contacts/application/contact-controller.js";
import { createTemplateHandlers } from "@/templates/adapters/http/template-handlers.js";
import { createTemplateController } from "@/templates/application/template-controller.js";
import { createWorkspaceResourceStore } from "@/testing/workspace-resource-store.js";

/**
 * Fixed timestamp used by controller clocks and the in-memory stores.
 *
 * @remarks Stable timestamps keep the HTTP assertions deterministic.
 *
 */
const TEST_TIMESTAMP = "2026-12-24T12:00:00.000Z";
/**
 * First deterministic record identifier returned by resource creation.
 *
 * @remarks Item routes use the created record for updates and duplication.
 *
 */
const RESOURCE_ID = "00000000-0000-4000-8000-000000000001";
/**
 * Disabled latency keeps handler tests independent of timers and randomness.
 *
 * @remarks Production handlers retain their configured latency behavior.
 *
 */
const NO_LATENCY = { enabled: false, minMs: 0, maxMs: 0 };

/**
 * MSW server used to invoke actual resource HTTP handlers.
 *
 * @remarks Requests pass through route matching and response serialization.
 *
 */
const server = setupServer();

/**
 * Feature API route and valid request bodies for the shared assertions.
 *
 * @remarks Contacts and templates expose the same workspace operation shape.
 *
 */
interface ResourceScenario {
  /**
   * Resource name used by the test runner.
   *
   * @remarks The path and handlers are provided by the owning feature.
   *
   */
  readonly name: string;
  /**
   * Collection endpoint used for list and create requests.
   *
   * @remarks Item routes append the stable resource identifier.
   *
   */
  readonly collectionPath: string;
  /**
   * Search term matching the created record.
   *
   * @remarks The query verifies HTTP collection filtering.
   *
   */
  readonly search: string;
  /**
   * Valid request body accepted by the create controller.
   *
   * @remarks The request is serialized at the HTTP boundary.
   *
   */
  readonly createBody: Readonly<Record<string, string>>;
  /**
   * Valid request body accepted by the update controller.
   *
   * @remarks This updates one feature-specific record field.
   *
   */
  readonly updateBody: Readonly<Record<string, string>>;
  /**
   * Registers the feature's actual controller and HTTP handlers.
   *
   * @remarks The test injects deterministic stores and clocks.
   *
   */
  readonly registerHandlers: () => void;
}

/**
 * Sends one request through the local MSW server.
 *
 * @param method - HTTP method used by the route.
 *
 * @param path - Feature endpoint receiving the request.
 *
 * @param body - Optional raw request body.
 *
 * @param includeWorkspace - Whether to send the required workspace header.
 *
 * @returns Response produced by the registered HTTP handler.
 *
 * @remarks Raw bodies allow malformed JSON cases to use the normal boundary.
 *
 */
function sendRequest(
  method: string,
  path: string,
  body?: string,
  includeWorkspace = true,
): Promise<Response> {
  const headers = new Headers();
  if (includeWorkspace) headers.set("X-Workspace-Id", "workspace-a");
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const request: RequestInit = { method, headers };
  if (body !== undefined) request.body = body;
  return fetch(`http://localhost${path}`, request);
}

/**
 * Registers the contact controller and its HTTP transport.
 *
 * @remarks The store, ID source, and clock are deterministic test fixtures.
 *
 * @returns Nothing; the contact handlers are installed on the test server.
 *
 */
function registerContactHandlers(): void {
  const store = createWorkspaceResourceStore<Contact>(TEST_TIMESTAMP);
  let sequence = 0;
  const controller = createContactController(
    store,
    () => `${RESOURCE_ID.slice(0, -1)}${++sequence}`,
    () => new Date(TEST_TIMESTAMP),
  );
  server.use(...createContactHandlers(controller, NO_LATENCY));
}

/**
 * Registers the template controller and its HTTP transport.
 *
 * @remarks The store, ID source, and clock are deterministic test fixtures.
 *
 * @returns Nothing; the template handlers are installed on the test server.
 *
 */
function registerTemplateHandlers(): void {
  const store = createWorkspaceResourceStore<Template>(TEST_TIMESTAMP);
  let sequence = 0;
  const controller = createTemplateController(
    store,
    () => `${RESOURCE_ID.slice(0, -1)}${++sequence}`,
    () => new Date(TEST_TIMESTAMP),
  );
  server.use(...createTemplateHandlers(controller, NO_LATENCY));
}

/**
 * Resource-specific request values used by the integration-style unit tests.
 *
 * @remarks Each scenario uses the same HTTP assertions and isolated handlers.
 *
 */
const scenarios: readonly ResourceScenario[] = [
  {
    name: "contacts",
    collectionPath: "/api/v1/contacts",
    search: "mariana",
    createBody: {
      name: "Mariana",
      email: "mariana@example.com",
      company: "Acme",
    },
    updateBody: { company: "Updated" },
    registerHandlers: registerContactHandlers,
  },
  {
    name: "templates",
    collectionPath: "/api/v1/templates",
    search: "agreement",
    createBody: { name: "Agreement", description: "Reusable" },
    updateBody: { description: "Updated" },
    registerHandlers: registerTemplateHandlers,
  },
];

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe.each(scenarios)("workspace $name HTTP handlers", (scenario) => {
  /**
   *
   * @remarks The test covers success, malformed input, and workspace failures.
   *
   */
  it("preserves API behavior for collection and item routes", async () => {
    scenario.registerHandlers();
    const collectionPath = scenario.collectionPath;
    const itemPath = `${collectionPath}/${RESOURCE_ID}`;

    const created = await sendRequest(
      "POST",
      collectionPath,
      JSON.stringify(scenario.createBody),
    );
    expect(created.status).toBe(201);

    const listed = await sendRequest(
      "GET",
      `${collectionPath}?search=${scenario.search}`,
    );
    expect(listed.status).toBe(200);
    expect(await listed.json()).toMatchObject({
      items: [{ id: RESOURCE_ID, name: scenario.createBody["name"] }],
    });
    const unfiltered = await sendRequest("GET", collectionPath);
    expect(unfiltered.status).toBe(200);
    expect(await unfiltered.json()).toMatchObject({
      items: [{ id: RESOURCE_ID }],
    });

    const updated = await sendRequest(
      "PATCH",
      itemPath,
      JSON.stringify(scenario.updateBody),
    );
    expect(updated.status).toBe(200);
    const copied = await sendRequest("POST", `${itemPath}/copies`);
    expect(copied.status).toBe(201);

    const invalidCreate = await sendRequest("POST", collectionPath, "{");
    expect(invalidCreate.status).toBe(422);
    const invalidUpdate = await sendRequest("PATCH", itemPath, "{");
    expect(invalidUpdate.status).toBe(422);

    const deniedList = await sendRequest(
      "GET",
      collectionPath,
      undefined,
      false,
    );
    expect(deniedList.status).toBe(403);
    const deniedCreate = await sendRequest(
      "POST",
      collectionPath,
      JSON.stringify(scenario.createBody),
      false,
    );
    expect(deniedCreate.status).toBe(403);
    const deniedUpdate = await sendRequest(
      "PATCH",
      itemPath,
      JSON.stringify(scenario.updateBody),
      false,
    );
    expect(deniedUpdate.status).toBe(403);
    const deniedCopy = await sendRequest(
      "POST",
      `${itemPath}/copies`,
      undefined,
      false,
    );
    expect(deniedCopy.status).toBe(403);
    const missingCopy = await sendRequest(
      "POST",
      `${collectionPath}/missing/copies`,
    );
    expect(missingCopy.status).toBe(404);
  });
});
