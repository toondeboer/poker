// src/hooks/useNotificationPermission.ts
import { logger } from "@/src/utils/logger";
import { useEffect, useState } from "react";
import { Platform, PermissionsAndroid, Alert, Linking } from "react-native";
import * as Notifications from "expo-notifications";
import { liveActivityService } from "@/src/services/LiveActivityService";

/**
 * iOS's answer, as `hasPermission` stores it.
 *
 * **`undetermined` is `null`, not `false`.** The app asks the first time a
 * round needs a notification (`useTimerNotification`), so somebody who has
 * not been asked yet has nothing to fix, and a card telling them notifications
 * are off would be wrong.
 */
const fromIosStatus = (
  status: Notifications.PermissionStatus,
): boolean | null =>
  status === Notifications.PermissionStatus.GRANTED
    ? true
    : status === Notifications.PermissionStatus.DENIED
      ? false
      : null;

export function useNotificationPermission() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * @returns what the OS actually said, as well as storing it.
   *
   * Returned because a caller that has just requested the permission needs
   * to know whether it worked, and `requestPermission`'s own return value
   * answers a different question — it is `true` unconditionally below API 33
   * and on paths it does not handle.
   */
  const checkPermission = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (Platform.OS === "android") {
        const hasNotificationPermission =
          await liveActivityService.hasNotificationPermission();
        setHasPermission(hasNotificationPermission);
        return hasNotificationPermission;
      }
      if (Platform.OS === "ios") {
        // The Live Activity needs no permission, but the round-end
        // notification does: without it a round ends in silence while the app
        // is in the background.
        const { status } = await Notifications.getPermissionsAsync();
        const answer = fromIosStatus(status);
        setHasPermission(answer);
        return answer === true;
      }
      setHasPermission(true);
      return true;
    } catch (error) {
      logger.error("Error checking notification permission:", error);
      setHasPermission(false);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * What the OS actually did, rather than just whether it worked.
   *
   * **`denied` and `blocked` need different handling and look identical
   * through a boolean.** Somebody who has just declined the ordinary dialog
   * should be left alone; somebody Android will never prompt again needs the
   * route to system settings. Telling the two apart is the difference between
   * a helpful fallback and asking twice, which is the exact complaint the
   * `rationale` removal above was written to fix.
   */
  const requestPermissionDetailed = async (): Promise<
    "granted" | "denied" | "blocked"
  > => {
    if (Platform.OS === "android" && Platform.Version >= 33) {
      try {
        // No `rationale` argument, deliberately: passing one makes
        // React Native show *its own* Alert before the system sheet
        // whenever `shouldShowRequestPermissionRationale` is true —
        // which it is on every launch after the first denial. That's
        // the "Android asks twice" report. The permission also needs no
        // explaining: this is a timer whose whole job is to notify you.
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );

        const hasPermission = granted === PermissionsAndroid.RESULTS.GRANTED;
        setHasPermission(hasPermission);
        if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          // Android blocks the permission permanently after a second
          // denial: every later `request` returns this immediately,
          // without showing anything. The foreground service then
          // refuses to start, so the background timer and its expiry
          // alarm are silently dead. Logged distinctly because it is
          // the state `NotificationsBlockedCard` in Settings exists
          // for: that card is the in-app route back, and it reaches
          // system settings through `showPermissionAlert` below.
          // **`showPermissionAlert` is not dead code** — it has a
          // caller now, and it is the only path to `openSettings`.
          logger.warn(
            "POST_NOTIFICATIONS is permanently denied; background timer notifications cannot start until it is re-enabled in system settings",
          );
          return "blocked";
        }
        return hasPermission ? "granted" : "denied";
      } catch (error) {
        logger.error("Error requesting notification permission:", error);
        setHasPermission(false);
        return "denied";
      }
    }

    if (Platform.OS === "ios") {
      try {
        // **iOS asks once.** After a refusal it never shows the dialog again,
        // and this returns `denied` at once; Settings is then the only way
        // back, so that is "blocked" here.
        const { status } = await Notifications.requestPermissionsAsync();
        setHasPermission(fromIosStatus(status));
        if (status === Notifications.PermissionStatus.GRANTED) return "granted";
        return status === Notifications.PermissionStatus.DENIED
          ? "blocked"
          : "denied";
      } catch (error) {
        logger.error("Error requesting notification permission:", error);
        return "denied";
      }
    }

    // Android before 13 has no runtime notification permission.
    setHasPermission(true);
    return "granted";
  };

  /** The same request, for callers that only need to know whether it worked. */
  const requestPermission = async (): Promise<boolean> =>
    (await requestPermissionDetailed()) === "granted";

  const showPermissionAlert = () => {
    Alert.alert(
      "Notification Permission Required",
      "To show timer updates in the background, please enable notifications in your device settings.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Open Settings",
          onPress: () => {
            if (Platform.OS === "android") {
              Linking.openSettings();
            } else {
              Linking.openURL("app-settings:");
            }
          },
        },
      ],
    );
  };

  useEffect(() => {
    // Async permission check on mount; the setState calls inside run after
    // awaits / are the result of the async work, so this is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkPermission();
  }, []);

  return {
    hasPermission,
    isLoading,
    requestPermission,
    requestPermissionDetailed,
    showPermissionAlert,
    checkPermission,
  };
}
