// src/services/LiveActivityService.ts
import { logger } from "@/src/utils/logger";
import { Platform } from "react-native";
import {
  LiveActivity,
  ForegroundService,
  LiveActivityData,
  LiveActivityDataAndroid,
} from "../modules/LiveActivityModule";
import {
  DEFAULT_SOUND_PACK_ID,
  PokerTimerState,
  SoundPackId,
  reconcileActivities,
} from "@poker/core";

class LiveActivityService {
  private activityId: string | null = null;
  private isIOSSupported: boolean;
  private isAndroidSupported: boolean = true; // Android foreground services are widely supported

  /**
   * Serializes every Live Activity operation, for the same reason
   * `useKeepScreenAwake` serializes its lock: each one is a multi-step
   * read-then-act against native state, and two of them interleaved undo each
   * other. Resetting the timer is the case that bites — it both ends the
   * activity *and* drives the sync effect into `startOrUpdateActivity`, so an
   * `endActivity` that took its snapshot first happily ends nothing while the
   * new card it never saw stays on screen forever.
   *
   * A rejected operation must not wedge the queue, so the next one is chained
   * onto both outcomes.
   */
  private queue: Promise<unknown> = Promise.resolve();

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const run = this.queue.then(operation, operation);
    this.queue = run.catch(() => undefined);
    return run;
  }

  /**
   * Set by {@link endActivity}: the player pressed Reset (or the error screen
   * cleared the round), so no card should exist until a round runs again.
   *
   * **The queue alone cannot give that.** Reset changes the timer state, and
   * `useLiveActivitySync` answers every change by drawing the current state,
   * so it drew a fresh paused card straight after the old one was ended. That
   * card then sat on the Lock Screen at full time with nothing to clear it.
   * Starting the next round clears this flag and brings the card back.
   */
  private endedByPlayer = false;

  /**
   * How many times {@link endActivity} has run. An update remembers the count
   * from when it was asked for, so one that was already on its way when Reset
   * came can tell that it is out of date.
   */
  private endCount = 0;

  /**
   * Whether this update should draw nothing.
   *
   * Checked as late as possible, just before the native call: an update asked
   * for before a Reset is out of date, and a paused one after it stays hidden
   * until a round runs.
   */
  private heldBack(state: PokerTimerState, askedAt: number): boolean {
    if (askedAt !== this.endCount) return true;
    return this.endedByPlayer && state.paused;
  }

  constructor() {
    // Live Activities require iOS 16.1+
    this.isIOSSupported =
      Platform.OS === "ios" && parseInt(Platform.Version as string, 10) >= 16;
  }

  async isEnabled(): Promise<boolean> {
    if (Platform.OS === "ios") {
      if (!this.isIOSSupported) {
        return false;
      }

      try {
        return await LiveActivity.areActivitiesEnabled();
      } catch (error) {
        logger.warn("Error checking Live Activity status:", error);
        return false;
      }
    } else if (Platform.OS === "android") {
      try {
        const isSupported = await ForegroundService.isServiceSupported();
        const hasPermission =
          await ForegroundService.hasNotificationPermission();
        return isSupported && hasPermission;
      } catch (error) {
        logger.warn("Error checking Foreground Service status:", error);
        return false;
      }
    }

    return false;
  }

  async startOrUpdateActivity(
    state: PokerTimerState,
    shouldAlertOnExpiry: boolean,
    soundPackId: SoundPackId = DEFAULT_SOUND_PACK_ID,
  ): Promise<string | null> {
    const askedAt = this.endCount;
    // A round is running again, so the card may come back.
    if (!state.paused) this.endedByPlayer = false;
    if (Platform.OS === "ios") {
      return this.enqueue(() => this.handleiOSLiveActivity(state, askedAt));
    } else if (Platform.OS === "android") {
      return this.handleAndroidForegroundService(
        state,
        shouldAlertOnExpiry,
        soundPackId,
        askedAt,
      );
    }

    logger.warn("Platform not supported for background activities");
    return null;
  }

  private async handleiOSLiveActivity(
    state: PokerTimerState,
    askedAt: number,
  ): Promise<string | null> {
    if (!this.isIOSSupported) {
      logger.warn("Live Activities not supported on this device");
      return null;
    }

    try {
      const enabled = await this.isEnabled();
      if (!enabled) {
        logger.warn("Live Activities are not enabled");
        return null;
      }
      // Safe to check here despite the awaits after it: this whole function
      // runs inside the queue, so `endActivity` cannot run in between.
      if (this.heldBack(state, askedAt)) return null;

      // Convert to the format expected by Swift
      const activityData: LiveActivityData = {
        tournamentName: state.tournamentName || "Poker Tournament",
        currentBlindLevel: state.currentBlindLevel,
        currentSmallBlind: state.currentSmallBlind,
        currentBigBlind: state.currentBigBlind,
        nextSmallBlind: state.nextSmallBlind,
        nextBigBlind: state.nextBigBlind,
        paused: state.paused,
        timerDuration: state.timerDuration,
      };

      // Handle timing - iOS expects milliseconds
      if (state.endTime && !state.paused) {
        activityData.endTime = Math.floor(state.endTime / 1000);
      } else if (state.timeLeft) {
        activityData.timeLeft = state.timeLeft;
      }

      // Reduce however many activities exist to exactly one *before* touching
      // any of them. `activityId` lives in memory only, so a force-quit
      // mid-round leaves iOS running a card this session knows nothing about;
      // the old code went straight to `startActivity` and stacked a second one
      // on top, which is how Notification Centre filled up with stale rounds.
      const plan = reconcileActivities({
        activeIds: await this.getActiveActivities(),
        currentId: this.activityId,
      });
      await this.endActivities(plan.endIds);

      if (plan.adoptId) {
        try {
          await LiveActivity.updateActivity(plan.adoptId, activityData);
          this.activityId = plan.adoptId;
          logger.log("Live Activity updated successfully");
          return this.activityId;
        } catch (updateError) {
          logger.error("Failed to update Live Activity:", updateError);
          // End it before replacing it. An activity we can't update is already
          // useless, and leaving it live is exactly the stacking this fix is
          // about.
          await this.endActivities([plan.adoptId]);
          this.activityId = null;
        }
      }

      this.activityId = await LiveActivity.startActivity(activityData);
      if (this.activityId) {
        logger.log("Live Activity started:", this.activityId);
        return this.activityId;
      } else {
        logger.warn("Failed to start Live Activity - no ID returned");
        return null;
      }
    } catch (error) {
      logger.error("Failed to start/update Live Activity:", error);
      this.activityId = null;
      return null;
    }
  }

  private async handleAndroidForegroundService(
    state: PokerTimerState,
    shouldAlertOnExpiry: boolean,
    soundPackId: SoundPackId,
    askedAt: number,
  ): Promise<string | null> {
    try {
      const enabled = await this.isEnabled();
      if (!enabled) {
        logger.warn("Foreground Service not available or permission denied");
        return null;
      }

      // Convert to the format expected by Android
      const serviceData: LiveActivityDataAndroid = {
        tournamentName: state.tournamentName || "Poker Tournament",
        currentBlindLevel: state.currentBlindLevel,
        currentSmallBlind: state.currentSmallBlind,
        currentBigBlind: state.currentBigBlind,
        nextSmallBlind: state.nextSmallBlind,
        nextBigBlind: state.nextBigBlind,
        paused: state.paused,
        timerDuration: state.timerDuration,
        shouldAlertOnExpiry,
        soundId: soundPackId,
      };

      // Handle timing - Android expects milliseconds for endTime
      if (state.endTime && !state.paused) {
        serviceData.endTime = state.endTime;
      } else if (state.timeLeft) {
        serviceData.timeLeft = state.timeLeft;
      }

      // Check if service is already running
      const isRunning = await ForegroundService.isServiceRunning();
      // After the last await on purpose: Android's path is not queued, so a
      // Reset that lands during those awaits must still win.
      if (this.heldBack(state, askedAt)) return null;

      if (isRunning) {
        // Update existing service
        await ForegroundService.updateService(serviceData);
        logger.log("Foreground Service updated successfully");
        return "android_service"; // Return a consistent ID for Android
      } else {
        // Start new service
        await ForegroundService.startService(serviceData);
        logger.log("Foreground Service started successfully");
        return "android_service";
      }
    } catch (error) {
      logger.error("Failed to start/update Foreground Service:", error);
      return null;
    }
  }

  /**
   * Ends the given activities, one failure never stopping the rest. Ids come
   * from a {@link reconcileActivities} plan, which guarantees they are live and
   * that none of them is the one being kept.
   */
  private async endActivities(ids: readonly string[]): Promise<void> {
    for (const id of ids) {
      try {
        await LiveActivity.endActivity(id);
        logger.log("Ended stray Live Activity:", id);
      } catch (error) {
        logger.warn("Failed to end stray Live Activity:", id, error);
      }
    }
  }

  async endActivity(): Promise<void> {
    // Before anything is awaited, so an update already on its way sees it.
    this.endedByPlayer = true;
    this.endCount += 1;
    if (Platform.OS === "ios") {
      if (!this.isIOSSupported) {
        return;
      }

      await this.enqueue(async () => {
        // Ends everything live, not just the remembered id. Stopping the timer
        // should leave no card behind, and a stray from a previous session is
        // just as stale as ours.
        await this.endActivities(await this.getActiveActivities());
        this.activityId = null;
        logger.log("Live Activity ended");
      });
    } else if (Platform.OS === "android") {
      try {
        await ForegroundService.stopService();
        logger.log("Foreground Service stopped");
      } catch (error) {
        logger.error("Failed to stop Foreground Service:", error);
      }
    }
  }

  async getActiveActivities(): Promise<string[]> {
    if (Platform.OS === "ios") {
      if (!this.isIOSSupported) {
        return [];
      }

      try {
        return await LiveActivity.getActiveActivities();
      } catch (error) {
        logger.warn("Error getting active activities:", error);
        return [];
      }
    } else if (Platform.OS === "android") {
      try {
        const isRunning = await ForegroundService.isServiceRunning();
        return isRunning ? ["android_service"] : [];
      } catch (error) {
        logger.warn("Error checking service status:", error);
        return [];
      }
    }

    return [];
  }

  isActive(): boolean {
    return this.activityId !== null;
  }

  getCurrentActivityId(): string | null {
    return this.activityId;
  }

  isDeviceSupported(): boolean {
    return (
      this.isIOSSupported ||
      (Platform.OS === "android" && this.isAndroidSupported)
    );
  }

  // New method to check and sync the current activity state
  async syncActivityState(): Promise<void> {
    if (Platform.OS === "ios") {
      if (!this.isIOSSupported) return;

      try {
        await this.enqueue(async () => {
          // Same one-card invariant as the start path, but `mustKeepOne`:
          // this path has no round state to build a card from, so ending
          // everything would leave the user with none until something else
          // happened to draw one.
          const plan = reconcileActivities({
            activeIds: await this.getActiveActivities(),
            currentId: this.activityId,
            mustKeepOne: true,
          });
          await this.endActivities(plan.endIds);
          this.activityId = plan.adoptId;
        });
      } catch (error) {
        logger.warn("Error syncing activity state:", error);
      }
    } else if (Platform.OS === "android") {
      // For Android, sync is simpler - just check if service is running
      try {
        const isRunning = await ForegroundService.isServiceRunning();
        logger.log("Android service running state:", isRunning);
      } catch (error) {
        logger.warn("Error syncing Android service state:", error);
      }
    }
  }

  /**
   * Reads whether POST_NOTIFICATIONS is granted on Android 13+. **This only
   * checks** — it never shows a dialog, despite what the old name
   * (`requestNotificationPermission`) claimed. The one call that actually
   * prompts is `TimerContext`'s `checkBackgroundSupport`, via
   * `PermissionsAndroid.request`.
   */
  async hasNotificationPermission(): Promise<boolean> {
    if (Platform.OS === "android") {
      try {
        return await ForegroundService.hasNotificationPermission();
      } catch (error) {
        logger.warn("Error checking notification permission:", error);
        return false;
      }
    }
    return true; // iOS handles permissions through Live Activity prompts
  }
}

export const liveActivityService = new LiveActivityService();
