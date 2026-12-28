import type { ReactNode } from "react";

/**
 * Props for one settings preference row.
 *
 * @remarks
 * Rows share a single label/description copy column and one control column so
 * all settings align on desktop and stack naturally on narrow screens.
 *
 */
export interface SettingsPreferenceRowProps {
  /**
   * Visible and accessible setting label.
   *
   * @remarks
   * It names the setting shown in the row copy column.
   *
   */
  readonly label: string;
  /**
   * Optional concise explanation of the setting's effect.
   *
   * @remarks
   * Omit it when the label and section description already explain the choice.
   *
   */
  readonly description?: string;
  /**
   * Setting control rendered in the shared control column.
   *
   * @remarks
   * The child is typically one Nex UI Select or AsyncSelect control.
   *
   */
  readonly children: ReactNode;
}

/**
 * Renders one consistently aligned settings preference row.
 *
 * @remarks
 * The row is feature-local composition around public Nex UI controls; it owns
 * only the shared label/description and control column layout.
 *
 * @param props - Row copy and the preference control.
 *
 * @param props.label - Visible setting label.
 *
 * @param props.description - Optional concise setting explanation.
 *
 * @param props.children - Preference control placed in the shared control column.
 *
 * @returns A labelled settings row with copy and control columns.
 *
 */
export function SettingsPreferenceRow({
  label,
  description,
  children,
}: SettingsPreferenceRowProps) {
  const hasDescription = description !== undefined;

  return (
    <div className="settings-preference-row">
      <div className="settings-preference-copy">
        <span className="settings-preference-label">{label}</span>
        {hasDescription ? (
          <span className="settings-preference-description">{description}</span>
        ) : null}
      </div>
      <div className="settings-preference-control">{children}</div>
    </div>
  );
}
