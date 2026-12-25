import { afterEach, expect, it, vi } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";

import { contactApi } from "@/modules/contacts/adapters/http/contact-api.js";
import { ContactRequestError } from "@/modules/contacts/application/contact-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  RESOURCE_TIMESTAMP,
  SEARCH_QUERY,
  UPDATED_RESOURCE_NAME,
  resolveRequestUrl,
  verifyWorkspaceResourceApi,
} from "@/shared/http/workspace-resource-adapter-test-helpers.js";

/**
 * Workspace identifier returned by the adapter configuration mock.
 *
 * @remarks Hoisting makes the value available when Vitest evaluates modules.
 *
 */
const config = vi.hoisted(() => ({ workspaceId: "workspace-a" }));

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
}));

/**
 * Valid source identifier used by contact adapter fixtures.
 *
 * @remarks It matches the canonical contact response schema.
 *
 */
const RESOURCE_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Valid, distinct identifier used by the duplicate response.
 *
 * @remarks Contact duplication must return a new resource identity.
 *
 */
const COPY_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

/**
 * Contact record accepted by the HTTP response schema.
 *
 * @remarks The complete record is returned for each successful operation.
 *
 */
const CONTACT: Contact = {
  id: RESOURCE_ID,
  name: "Mariana",
  email: "mariana@example.com",
  company: "Acme",
  status: "active",
  createdAt: RESOURCE_TIMESTAMP,
  updatedAt: RESOURCE_TIMESTAMP,
};

/**
 * Distinct contact returned by the duplicate operation.
 *
 * @remarks Its changed identifier exercises copy response validation.
 *
 */
const CONTACT_COPY: Contact = {
  ...CONTACT,
  id: COPY_ID,
  name: "Mariana (copy)",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("preserves the contact HTTP contract and rejects invalid response shapes", () =>
  verifyWorkspaceResourceApi({
    api: contactApi,
    endpoint: "/api/v1/contacts",
    resource: CONTACT,
    copy: CONTACT_COPY,
    createInput: {
      name: CONTACT.name,
      email: CONTACT.email,
      company: CONTACT.company,
    },
    updateInput: { name: UPDATED_RESOURCE_NAME },
    errorName: new ContactRequestError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    }).name,
  }));

it("preserves escaped search text in the contact collection request", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json({ items: [CONTACT] }));
  vi.stubGlobal("fetch", fetchMock);

  await contactApi.list(SEARCH_QUERY, "active", new AbortController().signal);

  const [requestUrl] = fetchMock.mock.calls[0] ?? [];
  expect(resolveRequestUrl(requestUrl)).toContain(
    "search=agreement+%26+contacts",
  );
});
