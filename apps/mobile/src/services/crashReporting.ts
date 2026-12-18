// src/services/crashReporting.ts
import * as Sentry from "@sentry/react-native";
import Constants from "expo-constants";
import {
  describeLog,
  LOG_CRUMB,
  SCREEN_CRUMB,
  scrubCrumb,
  scrubReport,
} from "@poker/core";

/**
 * Crash and error reports, to Sentry's EU region.
 *
 * Release builds only: a development build has the console. What a report may
 * contain is decided in `@poker/core`'s `monitoring/errorReport.ts`, and the
 * privacy policy describes it, so change those together.
 *
 * Don't import `logger` here: it reports through this file.
 */

// Public by design, like the RevenueCat keys: it can only be used to send
// reports. Without it nothing is ever sent.
const DSN = (Constants.expoConfig?.extra as { sentryDsn?: string } | undefined)
  ?.sentryDsn;

const enabled = !__DEV__ && !!DSN;

/** Start as early as possible: an error before this is not reported. */
export function startCrashReporting() {
  if (!enabled) return;
  Sentry.init({
    dsn: DSN,
    // Errors and crashes only: no sessions, tracing, replay or screenshots.
    sendDefaultPii: false,
    enableAutoSessionTracking: false,
    // Never add Sentry's headers to our own API calls.
    tracePropagationTargets: [],
    // The native side records steps of its own, which never pass through
    // `beforeBreadcrumb` and hold full addresses.
    enableNetworkBreadcrumbs: false,
    enableAutoBreadcrumbTracking: false,
    beforeBreadcrumb: (crumb) => scrubCrumb(crumb),
    beforeSend: (event) => scrubReport(event),
  });
  // Sentry derives a place from the sender's address. This placeholder prevents
  // that for native crashes on Android, which skip `beforeSend`. The iOS library
  // loses it (`convertUser` in sentry-cocoa 9.29.3), so only the project's rule
  // that removes `$user.geo.**` prevents it there.
  Sentry.setUser({ ip_address: "0.0.0.0" });
}

// One report of each problem per launch. A failing save repeats on every change,
// and a hundred copies say no more than one.
const reported = new Set<string>();

/** Reports something the app logged as an error. */
export function reportError(args: readonly unknown[]) {
  if (!enabled) return;
  const { message, error } = describeLog(args);
  const key = `${message}|${error?.name}|${error?.message}`;
  if (reported.has(key)) return;
  reported.add(key);
  if (error) {
    Sentry.captureException(error, { tags: { where: message.slice(0, 200) } });
  } else {
    Sentry.captureMessage(message, "error");
  }
}

/** Records a warning, which is only sent if an error follows it. */
export function recordWarning(args: readonly unknown[]) {
  if (!enabled) return;
  const { message, error } = describeLog(args);
  Sentry.addBreadcrumb({
    category: LOG_CRUMB,
    level: "warning",
    message: error ? `${message}: ${error.message}` : message,
  });
}

/** Records the screen by its route name (`join/[token]`), never its values. */
export function recordScreen(route: string) {
  if (!enabled) return;
  Sentry.addBreadcrumb({ category: SCREEN_CRUMB, message: route });
}
