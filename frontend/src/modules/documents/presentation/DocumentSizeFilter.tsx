import { Select } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Size ranges available for the locally loaded document collection.
 *
 * @remarks
 * An empty value selects all sizes; ranges use binary mebibyte boundaries.
 *
 */
export type DocumentSizeRange = "" | "small" | "medium" | "large";

/**
 * Number of bytes in one mebibyte.
 *
 * @remarks
 * Range boundaries use the same binary unit as the upload limit.
 *
 */
const MEBIBYTE = 1_048_576;

/**
 * Upper boundary of the medium document range in bytes.
 *
 * @remarks
 * Documents larger than five mebibytes use the large range.
 *
 */
const MEDIUM_LIMIT = 5_242_880;

/**
 * Checks whether a validated byte count falls within the selected range.
 *
 * @remarks
 * One and five MiB belong to the lower adjacent ranges, respectively.
 *
 * @param size - Exact size of a stored document in bytes.
 *
 * @param range - Selected size range or an empty value for all sizes.
 *
 * @returns Whether the document is included in the selected range.
 *
 */
export function matchesDocumentSize(
  size: number,
  range: DocumentSizeRange,
): boolean {
  switch (range) {
    case "small":
      return size <= MEBIBYTE;
    case "medium":
      return size > MEBIBYTE && size <= MEDIUM_LIMIT;
    case "large":
      return size > MEDIUM_LIMIT;
    case "":
      return true;
  }
}

/**
 * Presents the available local file-size ranges.
 *
 * @remarks
 * Clearing the selection restores the complete loaded collection.
 *
 * @param root0 - Controlled selection and its change callback.
 *
 * @param root0.value - Current document size range.
 *
 * @param root0.onChange - Updates the selected range.
 *
 * @returns A localized size filter.
 *
 */
export function DocumentSizeFilter({
  value,
  onChange,
}: {
  /**
   * Range currently applied to loaded document metadata.
   *
   * @remarks
   * An empty value means all sizes.
   *
   */
  readonly value: DocumentSizeRange;
  /**
   * Commits a new range or clears the current filter.
   *
   * @remarks
   * The collection applies this alongside the search text.
   *
   */
  readonly onChange: (value: DocumentSizeRange) => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const allSizes = t("secondary:documents.sizeAll");
  return (
    <Select
      className="listing-toolbar-control"
      clearable
      clearLabel={allSizes}
      label={t("secondary:documents.sizeFilter")}
      onValueChange={onChange}
      options={[
        { value: "small", label: t("secondary:documents.sizeSmall") },
        { value: "medium", label: t("secondary:documents.sizeMedium") },
        { value: "large", label: t("secondary:documents.sizeLarge") },
      ]}
      placeholder={allSizes}
      value={value}
    />
  );
}
