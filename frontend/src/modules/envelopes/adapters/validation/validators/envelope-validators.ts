import { createZodValidator } from "@nexsignvault/validation/zod";

import { envelopeResponseSchema } from "@/modules/envelopes/adapters/validation/schemas/envelope-schemas.js";
/**
 * Validates an envelope response from the API.
 *
 * @remarks
 * The adapter applies the envelope response schema.
 *
 */
export const validateEnvelopeResponse = createZodValidator(
  envelopeResponseSchema,
);
