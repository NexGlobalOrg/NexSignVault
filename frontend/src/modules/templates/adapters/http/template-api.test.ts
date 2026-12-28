import { afterEach, it, vi } from "vitest";

import type { Template } from "@nexsignvault/validation/templates";

import { templateApi } from "@/modules/templates/adapters/http/template-api.js";
import { TemplateRequestError } from "@/modules/templates/application/template-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  RESOURCE_TIMESTAMP,
  UPDATED_RESOURCE_NAME,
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
 * Valid source identifier used by template adapter fixtures.
 *
 * @remarks It matches the canonical template response schema.
 *
 */
const RESOURCE_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Valid, distinct identifier used by the duplicate response.
 *
 * @remarks Template duplication must return a new resource identity.
 *
 */
const COPY_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

/**
 * Template record accepted by the HTTP response schema.
 *
 * @remarks The complete record is returned for each successful operation.
 *
 */
const TEMPLATE: Template = {
  id: RESOURCE_ID,
  name: "Agreement",
  description: "Reusable",
  status: "draft",
  createdAt: RESOURCE_TIMESTAMP,
  updatedAt: RESOURCE_TIMESTAMP,
};

/**
 * Distinct template returned by the duplicate operation.
 *
 * @remarks Its changed identifier exercises copy response validation.
 *
 */
const TEMPLATE_COPY: Template = {
  ...TEMPLATE,
  id: COPY_ID,
  name: "Agreement (copy)",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("preserves the template HTTP contract and rejects invalid response shapes", () =>
  verifyWorkspaceResourceApi({
    api: templateApi,
    endpoint: "/api/v1/templates",
    resource: TEMPLATE,
    copy: TEMPLATE_COPY,
    createInput: { name: TEMPLATE.name, description: TEMPLATE.description },
    updateInput: { name: UPDATED_RESOURCE_NAME },
    errorName: new TemplateRequestError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    }).name,
  }));
