import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { TimeZonePreference } from "@nexsignvault/validation/session";

import {
  detectBrowserTimeZone,
  resolveEffectiveTimeZone,
  type EffectiveTimeZone,
} from "@/shared/timezone/time-zone.js";

/**
 * Context carrying the user's preference and the resolved presentation zone.
 *
 * @remarks
 * The session-backed preference updates after persistence, so all descendants
 * re-render with the new zone without a page reload.
 *
 */
const timeZonePreferenceContext = createContext<EffectiveTimeZone | null>(null);

/**
 * Props supplied to the timezone preference provider.
 *
 * @remarks It remains a controlled context sourced from current-session data.
 *
 */
interface TimeZonePreferenceProviderProps {
  /**
   * Preference returned by the authenticated session.
   *
   * @remarks Undefined is treated as Automatic before session data is available.
   *
   */
  readonly preference: TimeZonePreference | undefined;
  /**
   * Application subtree that consumes timezone formatting.
   *
   * @remarks Descendants use the shared hook rather than resolving offsets.
   *
   */
  readonly children: ReactNode;
}

/**
 * Provides one current session timezone preference to the application shell.
 *
 * @remarks
 * Missing session state is Automatic; detection is resolved from browser Intl.
 *
 * @param props - Current user preference and child application content.
 *
 * @param props.preference - Validated timezone preference from current session.
 *
 * @param props.children - Application content consuming timezone formatting.
 *
 * @returns Provider containing the effective timezone context.
 *
 */
export function TimeZonePreferenceProvider({
  children,
  preference,
}: TimeZonePreferenceProviderProps) {
  const [detectedZone, setDetectedZone] = useState(detectBrowserTimeZone);
  useEffect(() => {
    /**
     * Refreshes Automatic mode after the tab resumes.
     *
     * @remarks Browser timezone changes are observed on window focus or visibility.
     *
     * @returns Nothing; stores the currently detected IANA zone.
     *
     */
    function refreshDetectedZone(): void {
      setDetectedZone(detectBrowserTimeZone());
    }
    window.addEventListener("focus", refreshDetectedZone);
    document.addEventListener("visibilitychange", refreshDetectedZone);
    return () => {
      window.removeEventListener("focus", refreshDetectedZone);
      document.removeEventListener("visibilitychange", refreshDetectedZone);
    };
  }, []);
  const effective = useMemo(
    () => resolveEffectiveTimeZone(preference, detectedZone),
    [detectedZone, preference],
  );
  return (
    <timeZonePreferenceContext.Provider value={effective}>
      {children}
    </timeZonePreferenceContext.Provider>
  );
}

/**
 * Reads the effective timezone for presentation in a descendant component.
 *
 * @remarks
 * The fallback supports isolated component rendering outside the app provider.
 *
 * @returns Effective Automatic or Manual mode and its IANA timezone.
 *
 */
export function useEffectiveTimeZone(): EffectiveTimeZone {
  const value = useContext(timeZonePreferenceContext);
  return value ?? resolveEffectiveTimeZone(undefined);
}
