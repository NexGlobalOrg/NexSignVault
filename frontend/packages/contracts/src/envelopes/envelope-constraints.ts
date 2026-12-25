/**
 * Maximum accepted recipient email length.
 *
 * @remarks
 *
 * This boundary is shared by runtime validation and the published request
 * contract.
 *
 */
const maximumRecipientEmailLength = 254;
/**
 * Maximum accepted envelope title length.
 *
 * @remarks
 *
 * This boundary is shared by runtime validation and the published request
 * contract.
 *
 */
const maximumTitleLength = 120;
/**
 * Minimum length for required text fields.
 *
 * @remarks
 *
 * The minimum of one rejects empty values while whitespace-only values are
 * rejected separately by the non-whitespace pattern.
 *
 */
const minimumRequiredTextLength = 1;
/**
 * Minimum accepted envelope title length.
 *
 * @remarks
 *
 * This boundary is shared by runtime validation and the published request
 * contract.
 *
 */
const minimumTitleLength = 3;

/**
 * Named envelope constraints collected for export as one stable object.
 *
 * @remarks
 *
 * Each tuple associates a public property name with the corresponding
 * constraint constant.
 *
 */
const envelopeConstraintEntries = [
  ["MaximumRecipientEmailLength", maximumRecipientEmailLength],
  ["MaximumTitleLength", maximumTitleLength],
  ["MinimumRequiredTextLength", minimumRequiredTextLength],
  ["MinimumTitleLength", minimumTitleLength],
] as const;

/**
 * Property map inferred from the named envelope constraint entries.
 *
 * @remarks
 *
 * The mapped type preserves each tuple's key and literal numeric value in the
 * exported constraint object.
 *
 */
type EnvelopeConstraintMap = {
  readonly [
    Entry in (typeof envelopeConstraintEntries)[number] as Entry[0]
  ]: Entry[1];
};

/**
 * Runtime object exposing envelope constraints with their public names.
 *
 * @remarks
 *
 * It is built from the canonical entry list so API consumers and contract
 * checks use the same limits.
 *
 */
const envelopeConstraints = Object.fromEntries(
  envelopeConstraintEntries,
) as EnvelopeConstraintMap;
/**
 * Pattern for canonical envelope identifiers.
 *
 * @remarks
 *
 * Identifiers have the `NX-YYYY-NNN` form, with four digits for the year and
 * three digits for the sequence.
 *
 */
const envelopeIdentifierPattern = /^NX-\d{4}-\d{3}$/;
/**
 * Pattern matching at least one non-whitespace character.
 *
 * @remarks
 *
 * Used in addition to minimum-length constraints when required text must not
 * consist solely of whitespace.
 *
 */
const nonWhitespacePattern = /\S/;

export {
  envelopeConstraints as EnvelopeConstraints,
  envelopeIdentifierPattern as EnvelopeIdentifierPattern,
  nonWhitespacePattern as NonWhitespacePattern,
};
