import { z } from "zod";

import { globalSearchConstraints } from "@nexsignvault/contracts";

import { envelopeListItemSchema } from "@/envelopes/envelope-schemas.js";

/**
 * Validates normalized parameters for the global search operation.
 *
 * @remarks
 * The query must meet the shared minimum and maximum lengths; the result limit
 * is bounded so callers cannot request an unbounded workspace collection.
 *
 */
export const globalSearchQuerySchema = z.strictObject({
  q: z
    .string()
    .trim()
    .min(globalSearchConstraints.minimumQueryLength)
    .max(globalSearchConstraints.maximumQueryLength),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(globalSearchConstraints.maximumResultLimit)
    .default(globalSearchConstraints.defaultResultLimit),
});

/**
 * Validates the bounded, ranked envelope records returned by global search.
 *
 * @remarks
 * Envelope details reuse the canonical list-item schema; total and hasMore
 * describe matches before the requested result limit is applied.
 *
 */
export const globalSearchResponseSchema = z.strictObject({
  items: z.array(envelopeListItemSchema),
  total: z.number().int().min(0),
  hasMore: z.boolean(),
});

/**
 * Represents normalized global search parameters.
 *
 * @remarks
 * Defaults and bounds have been applied at the validation boundary.
 *
 */
export type GlobalSearchQuery = z.output<typeof globalSearchQuerySchema>;

/**
 * Represents a validated bounded global search response.
 *
 * @remarks
 * Every item has the canonical envelope-list record shape.
 *
 */
export type GlobalSearchResponse = z.output<typeof globalSearchResponseSchema>;
