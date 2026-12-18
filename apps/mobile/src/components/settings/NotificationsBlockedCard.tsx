// src/components/settings/NotificationsBlockedCard.tsx
import { useCallback, useEffect } from "react";
import { AppState, StyleSheet, Text } from "react-native";
import { Button } from "@/src/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/src/components/ui/Card";
import { useNotificationPermission } from "@/src/hooks/useNotificationPermission";
import { colors, space, text } from "@/src/theme";

/**
 * The way back when notifications are off.
 *
 * **On iOS the failure is smaller, and still worth a card.** The Live Activity
 * keeps the clock on the Lock Screen without any permission, but the round-end
 * notification needs one: without it a round ends in silence whenever the app
 * is in the background. iOS never asks twice, so there the button goes
 * straight to the app's page in Settings.
 *
 * **On Android:**
 * **This is a silent failure of the app's main job.** After a second denial
 * Android blocks `POST_NOTIFICATIONS` permanently: every later request returns
 * `never_ask_again` immediately, showing nothing. The foreground service then
 * refuses to start, so the background timer notification and its expiry alarm
 * never fire — a blinds timer that does not tell you the blinds went up, with
 * no dialog, no error and no way back inside the app. Until now the entire
 * reaction was a `logger.warn`.
 *
 * **Not a launch-time modal**, which is the obvious idea and the wrong one: the
 * request returns instantly in this state, so a blocked user would meet the
 * modal on every single cold launch. A row in Settings is seen when somebody
 * goes looking for why the timer is quiet, and is invisible the rest of the
 * time.
 *
 * It is not dismissible either, deliberately. Dismissal is what an unwanted
 * interruption needs; this one is only ever on screen because somebody opened
 * Settings, and hiding it would take away the only route back.
 */
export function NotificationsBlockedCard() {
  const {
    hasPermission,
    checkPermission,
    requestPermissionDetailed,
    showPermissionAlert,
  } = useNotificationPermission();

  /**
   * Re-check whenever the app comes back.
   *
   * Granting the permission happens in the system settings app, so the return
   * to the foreground is the only moment this can learn it was fixed. Without
   * it the card sits there insisting notifications are blocked when they are
   * not, which is worse than not having it.
   */
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void checkPermission();
    });
    return () => subscription.remove();
    // `checkPermission` is redefined every render by its hook; depending on it
    // would resubscribe on each one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * **Ask first, and only fall back to settings when the phone will not ask.**
   *
   * `hasPermission === false` covers three states that look identical from
   * here: never asked, denied once, and blocked for good. Only the last needs
   * system settings — for the other two a request shows the ordinary dialog,
   * which is far better than sending somebody on a hunt through Android's
   * menus. Requesting when it *is* blocked costs nothing: it returns instantly
   * without showing anything, and then the alert offers the way through.
   *
   * This is what `showPermissionAlert` was written for. It had never been
   * called by anything.
   */
  const turnOn = useCallback(async () => {
    const outcome = await requestPermissionDetailed();
    /**
     * **Only when the phone will not ask again.** Following an ordinary decline
     * with a second dialog offering system settings is nagging, and is the
     * exact "Android asks twice" complaint the `rationale` removal in
     * `useNotificationPermission` exists to fix. Somebody who just said no has
     * said no; the card stays, which is enough.
     */
    if (outcome === "blocked") {
      showPermissionAlert();
      return;
    }
    /**
     * Re-read from the OS rather than trusting the outcome: it reports
     * `granted` unconditionally below API 33 and on paths it does not handle,
     * which is a different question from the one the native check answers.
     */
    void checkPermission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // `null` means the check has not finished, or, on iOS, that nobody has been
  // asked yet. Showing an alarming card while the
  // answer is still unknown is how somebody is told their app is broken when it
  // is not.
  if (hasPermission !== false) return null;

  return (
    <Card style={styles.card}>
      {/* **"Off", not "blocked."** Denied once and denied for good are
          indistinguishable from here, and Android will re-prompt for the
          first — telling somebody it never asks again when it is about to
          would be worse than saying nothing. */}
      <CardHeader icon="notifications-off" title="Notifications are off" />
      <CardContent>
        <Text style={styles.body}>
          The timer cannot alert you when the blinds go up while the app is in
          the background. Turning notifications on puts that back straight away.
        </Text>
        <Button
          label="Turn on notifications"
          icon="notifications-outline"
          variant="secondary"
          onPress={() => void turnOn()}
        />
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderColor: colors.danger },
  body: { ...text.body, marginBottom: space.md },
});
