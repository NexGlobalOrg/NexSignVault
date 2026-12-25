import { readFile } from "node:fs/promises";

import { beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";

import {
  ErrorCodes,
  EnvelopeConstraints,
  EnvelopeIdentifierPattern,
  envelopeListConstraints,
  envelopeStatuses,
  NonWhitespacePattern,
} from "@nexsignvault/contracts";

/**
 * Narrows unknown OpenAPI data to a non-array object.
 *
 * @remarks
 *
 * Parsed YAML can contain scalars, arrays, or null, so callers use this guard
 * before reading schema properties.
 *
 * @param value - Value to inspect.
 *
 * @returns Whether the value is a non-null, non-array object record.
 *
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Resolves a nested object in parsed OpenAPI data.
 *
 * @remarks
 *
 * Traversal stops with `null` as soon as an intermediate value is not a
 * record; a non-record final value also produces `null`.
 *
 * @param root - Parsed document or nested value to traverse.
 *
 * @param path - Ordered property names from the root to the desired record.
 *
 * @returns The nested record, or `null` when the path does not resolve to one.
 *
 */
function getNestedRecord(
  root: unknown,
  path: readonly string[],
): Record<string, unknown> | null {
  let currentValue = root;

  for (const segment of path) {
    if (!isRecord(currentValue)) {
      return null;
    }

    currentValue = currentValue[segment];
  }

  return isRecord(currentValue) ? currentValue : null;
}

/**
 * Resolves an array at a nested location in parsed OpenAPI data.
 *
 * @remarks
 * Non-array values return `null` so tests can narrow parsed YAML safely.
 *
 * @param root - Parsed document or nested value to traverse.
 *
 * @param path - Ordered property names from the root to the desired array.
 *
 * @returns The nested array, or `null` when the path does not resolve to one.
 *
 */
function getNestedArray(
  root: unknown,
  path: readonly string[],
): readonly unknown[] | null {
  let currentValue = root;

  for (const segment of path) {
    if (!isRecord(currentValue)) {
      return null;
    }

    currentValue = currentValue[segment];
  }

  return Array.isArray(currentValue) ? currentValue : null;
}

/**
 * Asserts that one OpenAPI declaration includes readable documentation.
 *
 * @remarks
 * The shared assertion keeps failure labels specific to their contract path.
 *
 * @param value - Description value read from the parsed OpenAPI document.
 *
 * @param label - Contract location displayed when the assertion fails.
 *
 * @returns Nothing; a missing description fails the current test.
 *
 */
function expectDescription(value: unknown, label: string): void {
  const isNonemptyDescription =
    typeof value === "string" && value.trim().length > 0;

  expect(isNonemptyDescription, label).toBe(true);
}

/**
 * Verifies the documented fields of one parsed OpenAPI operation.
 *
 * @remarks
 * Operation-level, parameter, request-body, and response descriptions are
 * checked independently to identify an undocumented contract surface.
 *
 * @param pathName - OpenAPI path containing the operation.
 *
 * @param method - HTTP method associated with the operation.
 *
 * @param operationValue - Parsed operation value to inspect.
 *
 * @returns Nothing; an absent operation description fails the current test.
 *
 */
function expectOperationDocumentation(
  pathName: string,
  method: string,
  operationValue: unknown,
): void {
  const operation = isRecord(operationValue) ? operationValue : null;
  const operationLabel = `${method.toUpperCase()} ${pathName}`;

  expectDescription(operation?.["summary"], `${operationLabel} summary`);
  expectDescription(
    operation?.["description"],
    `${operationLabel} description`,
  );

  const parameters = getNestedArray(operation, ["parameters"]) ?? [];

  for (const [index, parameter] of parameters.entries()) {
    const description = isRecord(parameter)
      ? parameter["description"]
      : undefined;

    expectDescription(
      description,
      `${operationLabel} parameter ${index + 1} description`,
    );
  }

  const requestBody = getNestedRecord(operation, ["requestBody"]);

  if (requestBody !== null) {
    expectDescription(
      requestBody["description"],
      `${operationLabel} request body description`,
    );
  }

  const responses = getNestedRecord(operation, ["responses"]);

  for (const [status, responseValue] of Object.entries(responses ?? {})) {
    const response = isRecord(responseValue) ? responseValue : null;

    expectDescription(
      response?.["description"],
      `${operationLabel} response ${status} description`,
    );
  }
}

/**
 * Verifies documentation on every path and HTTP operation in the contract.
 *
 * @remarks
 * Shared path-level parameters are checked with their operations, while
 * non-operation OpenAPI metadata is not mistaken for an HTTP method.
 *
 * @param paths - Parsed `paths` object from the OpenAPI document.
 *
 * @returns Nothing; undocumented paths or operations fail the current test.
 *
 */
function expectDocumentedOperations(
  paths: Record<string, unknown> | null,
): void {
  for (const [pathName, pathValue] of Object.entries(paths ?? {})) {
    expectDocumentedPath(pathName, pathValue);
  }
}

/**
 * Verifies path and operation descriptions for one OpenAPI path item.
 *
 * @remarks
 * Only HTTP method keys are treated as operations; path-level metadata remains
 * documented independently.
 *
 * @param pathName - OpenAPI path associated with the path item.
 *
 * @param pathValue - Parsed path item to inspect.
 *
 * @returns Nothing; undocumented path content fails the current test.
 *
 */
function expectDocumentedPath(pathName: string, pathValue: unknown): void {
  const operationMethods = new Set([
    "delete",
    "get",
    "head",
    "options",
    "patch",
    "post",
    "put",
    "trace",
  ]);
  const pathItem = isRecord(pathValue) ? pathValue : null;

  expectDescription(pathItem?.["description"], `${pathName} path description`);

  for (const [method, operationValue] of Object.entries(pathItem ?? {})) {
    const isHttpOperation = operationMethods.has(method);

    if (!isHttpOperation) {
      continue;
    }

    expectOperationDocumentation(pathName, method, operationValue);
  }
}

/**
 * Verifies documentation on every schema and property in the contract.
 *
 * @remarks
 * Schemas without a `properties` object still require a schema description.
 *
 * @param schemas - Parsed component schemas from the OpenAPI document.
 *
 * @returns Nothing; an undocumented schema or property fails the current test.
 *
 */
function expectDocumentedSchemas(
  schemas: Record<string, unknown> | null,
): void {
  for (const [schemaName, schemaValue] of Object.entries(schemas ?? {})) {
    expectDocumentedSchema(schemaName, schemaValue);
  }
}

/**
 * Verifies one schema and each of its declared properties have descriptions.
 *
 * @remarks
 * Non-object schema values are still checked for the schema description but
 * cannot contain a properties map.
 *
 * @param schemaName - Component schema name used in failure labels.
 *
 * @param schemaValue - Parsed schema definition to inspect.
 *
 * @returns Nothing; undocumented schema content fails the current test.
 *
 */
function expectDocumentedSchema(
  schemaName: string,
  schemaValue: unknown,
): void {
  const schema = isRecord(schemaValue) ? schemaValue : null;

  expectDescription(
    schema?.["description"],
    `${schemaName} schema description`,
  );

  const properties = schema === null ? null : schema["properties"];
  const hasProperties = isRecord(properties);

  if (!hasProperties) {
    return;
  }

  for (const [propertyName, propertyValue] of Object.entries(properties)) {
    const property = isRecord(propertyValue) ? propertyValue : null;

    expectDescription(
      property?.["description"],
      `${schemaName}.${propertyName} description`,
    );
  }
}

/**
 * Parsed OpenAPI document loaded by the test setup.
 *
 * @remarks
 *
 * It remains `unknown` until individual tests narrow the portions they assert.
 *
 */
let openApi: unknown;

beforeAll(async () => {
  const yaml = await readFile(
    "../../../contracts/openapi/envelopes.yaml",
    "utf8",
  );
  openApi = parse(yaml);
});

describe("envelope OpenAPI contract", () => {
  it("keeps request field constraints aligned with domain constants", async () => {
    const requestSchema = getNestedRecord(openApi, [
      "components",
      "schemas",
      "CreateEnvelopeRequest",
    ]);
    const titleSchema =
      requestSchema === null
        ? null
        : getNestedRecord(requestSchema["properties"], ["title"]);
    const emailSchema =
      requestSchema === null
        ? null
        : getNestedRecord(requestSchema["properties"], ["recipientEmail"]);

    expect(titleSchema?.["minLength"]).toBe(
      EnvelopeConstraints.MinimumTitleLength,
    );
    expect(titleSchema?.["maxLength"]).toBe(
      EnvelopeConstraints.MaximumTitleLength,
    );
    expect(titleSchema?.["pattern"]).toBe(NonWhitespacePattern.source);
    expect(emailSchema?.["maxLength"]).toBe(
      EnvelopeConstraints.MaximumRecipientEmailLength,
    );
    expect(emailSchema?.["minLength"]).toBe(
      EnvelopeConstraints.MinimumRequiredTextLength,
    );
    expect(requestSchema?.["required"]).toEqual(["title", "recipientEmail"]);
    expect(requestSchema?.["additionalProperties"]).toBe(false);
  });

  it("keeps the response identifier pattern aligned", async () => {
    const idSchema = getNestedRecord(openApi, [
      "components",
      "schemas",
      "Envelope",
      "properties",
      "id",
    ]);

    expect(idSchema?.["pattern"]).toBe(EnvelopeIdentifierPattern.source);
  });

  it("keeps the OpenAPI error-code enum aligned with the catalog", async () => {
    const errorCodeSchema = getNestedRecord(openApi, [
      "components",
      "schemas",
      "ErrorCode",
    ]);

    expect(errorCodeSchema?.["enum"]).toEqual(Object.values(ErrorCodes));
  });

  it("documents operations, parameters, bodies, responses, schemas, and properties", () => {
    const paths = getNestedRecord(openApi, ["paths"]);
    const schemas = getNestedRecord(openApi, ["components", "schemas"]);

    expectDocumentedOperations(paths);
    expectDocumentedSchemas(schemas);

    const errorCodeDescriptions = getNestedRecord(openApi, [
      "components",
      "schemas",
      "ErrorCode",
      "x-enumDescriptions",
    ]);

    expect(Object.keys(errorCodeDescriptions ?? {}).sort()).toEqual(
      Object.values(ErrorCodes).sort(),
    );
    expect(
      Object.values(errorCodeDescriptions ?? {}).every(
        (description) =>
          typeof description === "string" && description.trim() !== "",
      ),
    ).toBe(true);
  });

  it("defines the tenant-scoped paginated list query and response", () => {
    const listOperation = getNestedRecord(openApi, [
      "paths",
      "/v1/envelopes",
      "get",
    ]);
    const parameters = getNestedArray(listOperation, ["parameters"]);
    const workspaceParameter = parameters?.find(
      (parameter) =>
        isRecord(parameter) && parameter["name"] === "X-Workspace-Id",
    );
    const workspaceRecord = isRecord(workspaceParameter)
      ? workspaceParameter
      : null;
    const statusSchema = getNestedRecord(openApi, [
      "components",
      "schemas",
      "EnvelopeStatus",
    ]);
    const pageSizeSchema = parameters?.find(
      (parameter) => isRecord(parameter) && parameter["name"] === "pageSize",
    );
    const pageSizeRecord = isRecord(pageSizeSchema) ? pageSizeSchema : null;
    const pageSizeValueSchema =
      pageSizeRecord === null
        ? null
        : getNestedRecord(pageSizeRecord, ["schema"]);
    const listResponses = getNestedRecord(listOperation, ["responses"]);

    expect(workspaceRecord?.["in"]).toBe("header");
    expect(workspaceRecord?.["required"]).toBe(true);
    expect(statusSchema?.["enum"]).toEqual(Object.values(envelopeStatuses));
    expect(pageSizeValueSchema?.["maximum"]).toBe(
      envelopeListConstraints.maximumPageSize,
    );
    expect(pageSizeValueSchema?.["default"]).toBe(
      envelopeListConstraints.defaultPageSize,
    );

    for (const status of ["403", "422", "500"]) {
      const errorResponse = getNestedRecord(listResponses, [status]);
      const problemSchema =
        errorResponse === null
          ? null
          : getNestedRecord(errorResponse, [
              "content",
              "application/problem+json",
              "schema",
            ]);

      expect(problemSchema?.["$ref"]).toBe(
        "#/components/schemas/ProblemDetails",
      );
    }
  });
});
