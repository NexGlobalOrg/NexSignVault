import type { SessionPreferences } from "@nexsignvault/validation/session";

import type { useAppState } from "@/app/hooks/use-app-state.js";
import type { Envelope } from "@/modules/envelopes/presentation/index.js";
import { mapEnvelopeListItem } from "@/modules/envelopes/presentation/index.js";
import {
  TimeZonePreferenceProvider,
  useEffectiveTimeZone,
} from "@/shared/timezone/TimeZonePreferenceProvider.js";

import type { ReactNode } from "react";

/**
 * Props for application content that maps session timestamps for display.
 *
 * @remarks This wrapper owns the app-level timezone provider for its content.
 *
 */
interface TimeZoneAwareAppContentProps {
  /**
   * Persisted Automatic or Manual timezone preference.
   *
   * @remarks The provider resolves this preference before mapping envelopes.
   *
   */
  readonly preference: SessionPreferences["timeZone"];
  /**
   * Validated application state and current display language.
   *
   * @remarks Envelope wire timestamps remain unchanged in this state object.
   *
   */
  readonly state: ReturnType<typeof useAppState>;
  /**
   * Renders the shell with mapped envelope presentation values.
   *
   * @remarks Mapping supplies strings only to view models and never alters data.
   *
   */
  readonly renderContent: (envelopes: readonly Envelope[]) => ReactNode;
}

/**
 * Maps the active envelope collection using the current user timezone.
 *
 * @remarks The mapper returns display-only models while the original API records
 * remain in query cache as UTC-Z timestamps.
 *
 * @param props - Timezone preference, app state, and render callback.
 *
 * @param props.preference - Persisted timezone preference to resolve.
 *
 * @param props.state - Validated application data and locale.
 *
 * @param props.renderContent - Shell renderer receiving display-only envelopes.
 *
 * @returns Rendered application content under the current timezone preference.
 *
 */
export function TimeZoneAwareAppContent(props: TimeZoneAwareAppContentProps) {
  return (
    <TimeZonePreferenceProvider preference={props.preference}>
      <TimeZoneMappedContent
        state={props.state}
        renderContent={props.renderContent}
      />
    </TimeZonePreferenceProvider>
  );
}

/**
 * Props for timezone-aware content mapped inside the preference provider.
 *
 * @remarks The provider receives the preference directly; mapped content
 * only needs workspace data and a shell renderer.
 *
 */
type TimeZoneMappedContentProps = Pick<
  TimeZoneAwareAppContentProps,
  "state" | "renderContent"
>;

/**
 * Maps envelope timestamps using the effective timezone from the provider.
 *
 * @remarks It is rendered only inside the timezone preference provider.
 *
 * @param props - App state and the shell renderer.
 *
 * @param props.state - Validated application data and locale.
 *
 * @param props.renderContent - Shell renderer receiving display-only envelopes.
 *
 * @returns Mapped shell content for the active timezone.
 *
 */
function TimeZoneMappedContent({
  state,
  renderContent,
}: TimeZoneMappedContentProps) {
  const { zone } = useEffectiveTimeZone();
  const envelopes = state.envelopes.map((item) =>
    mapEnvelopeListItem(item, state.language, zone),
  );
  return renderContent(envelopes);
}
