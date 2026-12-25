import { readFile } from "node:fs/promises";

import { expect, it } from "vitest";
import { parse } from "yaml";

import { generateOpenApiTypes } from "#scripts/generate-openapi-types.mjs";

it("regenerates meaningful TypeScript comments without changing schema metadata", async () => {
  const schemaSource = await readFile(
    "../../../contracts/openapi/envelopes.yaml",
    "utf8",
  );
  const openApi = parse(schemaSource);
  const generatedSource = await generateOpenApiTypes(openApi);
  const checkedInSource = await readFile(
    "src/generated/envelopes.generated.ts",
    "utf8",
  );

  expect(generatedSource).toBe(checkedInSource);
  expect(generatedSource).toContain(
    "Email address of the person who will receive the draft.",
  );
  expect(generatedSource).toContain("Business lifecycle state of an envelope.");
  expect(generatedSource).not.toContain("Format:");
  expect(generatedSource).not.toContain("@enum");
  expect(generatedSource).not.toContain("@constant");
  expect(generatedSource).not.toContain("@description");
});
