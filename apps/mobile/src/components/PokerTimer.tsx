// src/components/PokerTimer.tsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SystemBars } from "react-native-edge-to-edge";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import {
  formatTime,
  nextBlindIndex,
  SITE_URL,
  SHARE_MESSAGE,
} from "@poker/core";
import { useBlinds } from "@/src/contexts/BlindsContext";
import { useTimer } from "@/src/contexts/TimerContext";
import { isTabletWidth } from "@/src/theme";
import { useRouter } from "expo-router";
import { TimerExpirationAlert } from "./TimerExpirationAlert";
import { BannerAdSlot } from "./ads/BannerAdSlot";
import { useRoundChangeInterstitial } from "@/src/hooks/useRoundChangeInterstitial";
import { Paywall } from "@/src/components/paywall/Paywall";
import { useAppReady } from "./AppReadyGate";
import { useEndOfGamePrompt } from "@/src/hooks/useEndOfGamePrompt";

// The card is designed to fit one screen with no scrolling. Rather than guessing
// at a baseline/ad height, we measure the actual rendered height of the card +
// ad + share row and scale font-size/spacing down to fit whatever's actually
// available. The ad slot reserves its height up front (see `BannerAdSlot`), so
// that measurement is stable from the first pass instead of shifting whenever a
// banner finally loads.
//
// Two separate floors: MIN_SCALE bounds font sizes (and anything else that
// needs to stay readable/tappable), MIN_SPACING_SCALE bounds the whitespace
// between sections (card padding, margins between cards). Spacing has more
// room to give than text does, so on the smallest screens (e.g. iPhone SE)
// the gaps between the progress bar / Current Blinds / Next Level compress
// further before text would, which is what actually buys back the vertical
// space needed to fit without scrolling.
const MIN_SCALE = 0.6;
const MIN_SPACING_SCALE = 0.35;

// The fit above still takes a few onLayout -> setScale round trips to converge.
// Remembering where it landed lets a remount — coming back from Settings, say —
// start at the right size and settle in a single pass. Module-level rather than
// persisted: it's only valid for this process's screen metrics, and a wrong seed
// just costs the same convergence it would have done anyway.
let lastConvergedScale: number | null = null;

export default function PokerTimer() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = isTabletWidth(windowWidth);
  const { currentBlindIndex, blindLevels, increaseBlinds, decreaseBlinds } =
    useBlinds();
  // BlindsContext clamps the index on load and on apply, so this should always
  // resolve — the fallback is belt-and-braces against a schedule/index mismatch
  // ever reaching here, since an undefined read would crash the whole screen.
  const currentBlindLevel = blindLevels[currentBlindIndex] ?? blindLevels[0];
  const {
    timeLeft,
    timerDuration,
    paused,
    togglePause,
    resetTimer,
    isLoading,
    showTimerAlert,
    missedRounds,
    dismissTimerAlert,
    handleNextBlinds,
  } = useTimer();

  const {
    withRoundChangeAd,
    roundReset,
    freshRoundStarted,
    onAlertClosed,
    adFreeOffer,
    alertBlocked,
  } = useRoundChangeInterstitial({ alertShowing: showTimerAlert });

  // A full, paused clock: starting it is a new round rather than a resumed one,
  // and resetting it ends nothing.
  const clockIsFresh = paused && timeLeft === timerDuration;

  const handleStartPause = () => {
    if (clockIsFresh) {
      freshRoundStarted(currentBlindIndex);
    }
    togglePause();
  };

  const { revealed, reportContentSettled } = useAppReady();
  const promptToRecordGame = useEndOfGamePrompt();

  const handleReset = () => {
    resetTimer();
    if (!clockIsFresh) roundReset(currentBlindIndex);
    // Never on top of an ad: this prompt is Pro only, and Pro has no ads.
    promptToRecordGame("reset");
  };

  const handlePrevious = () => {
    // Back to level 1: asked first, because arriving there starts a new game.
    if (currentBlindIndex === 1) promptToRecordGame("startedOver");
    decreaseBlinds();
  };
  const convergedRef = useRef(false);
  const [scale, setScale] = useState(() => lastConvergedScale ?? 1);
  const availableHeight = windowHeight - insets.top - insets.bottom;

  // Scales font sizes (and other elements that need to stay readable/tappable)
  // so the card fits one screen without scrolling — see MIN_SCALE above.
  const s = useCallback((value: number) => value * scale, [scale]);
  // Scales whitespace (card padding, margins between sections). Derived from
  // `scale` with a steeper (cubed) curve and its own lower floor, so gaps
  // between sections compress noticeably faster than text does as the screen
  // gets tighter — deriving it from `scale` instead of measuring it
  // separately keeps the fit computation single-sourced on one variable.
  const g = useCallback(
    (value: number) => value * Math.max(MIN_SPACING_SCALE, scale ** 3),
    [scale],
  );

  const handleColumnLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const measuredHeight = e.nativeEvent.layout.height;
      if (measuredHeight <= 0) return;
      const naturalHeight = measuredHeight / scale;
      const nextScale = Math.min(
        1,
        Math.max(MIN_SCALE, availableHeight / naturalHeight),
      );
      if (Math.abs(nextScale - scale) > 0.01) {
        // Damp the step rather than jumping straight to the estimate. That
        // estimate comes from `measuredHeight / scale`, which assumes height is
        // linear in `scale` — but spacing uses `scale ** 3`, so it consistently
        // overshoots and the raw iteration ping-pongs around the answer, decaying
        // so slowly it has been observed taking 11 passes and then terminating
        // only by scraping under the threshold (0.009 vs 0.01) on a scale that
        // still overflowed the screen by 8pt. The map's slope near the fit is
        // ≈ -1, so halving each step drives the effective slope to ≈ 0: it
        // converges in a couple of passes, and onto the real fit rather than
        // whichever end of the ping-pong happened to fall inside the tolerance.
        // The test above still uses the true, undamped error, so this changes
        // only the path taken, never where it stops.
        setScale(scale + (nextScale - scale) * 0.5);
        return;
      }
      // Converged. Hold the reveal until the persisted timer/blind state has
      // landed too, so the splash doesn't lift on placeholder values that would
      // then reflow into their real ones.
      lastConvergedScale = scale;
      convergedRef.current = true;
      if (!isLoading) reportContentSettled();
    },
    [scale, availableHeight, isLoading, reportContentSettled],
  );

  // The two conditions above can land in either order, and a converged layout
  // fires no further onLayout — so if the data arrives second, report from here
  // instead of waiting for a measurement pass that will never come.
  useEffect(() => {
    if (!isLoading && convergedRef.current) reportContentSettled();
  }, [isLoading, reportContentSettled]);

  const handleShare = useCallback(() => {
    Share.share({
      message: `${SHARE_MESSAGE} ${SITE_URL}`,
      url: SITE_URL,
    }).catch(() => {});
  }, []);

  const percent = Math.max(0, timeLeft) / timerDuration;

  // Dynamic background gradient based on time left
  const getGradientColors = () => {
    if (percent > 0.6) return ["#34D399", "#10B981"]; // Green
    if (percent > 0.3) return ["#FBBF24", "#F59E0B"]; // Amber
    return ["#F87171", "#DC2626"]; // Red
  };

  const getProgressBarColor = () => {
    if (percent > 0.6) return "#10B981";
    if (percent > 0.3) return "#F59E0B";
    return "#DC2626";
  };

  // Get next blind level for alert
  const nextBlindLevel =
    currentBlindIndex < blindLevels.length - 1
      ? blindLevels[currentBlindIndex + 1]
      : undefined;

  return (
    <View style={styles.container}>
      <SystemBars style="light" />

      {/* Background Gradient */}
      <LinearGradient
        colors={getGradientColors() as any}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View
          style={[
            styles.content,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
              paddingLeft: insets.left + 24,
              paddingRight: insets.right + 24,
            },
          ]}
        >
          {/* Kept mounted (and therefore measurable) but invisible until the fit
              above has converged — otherwise its intermediate sizes are what the
              user sees on launch. Revealed in the same commit that hides the
              splash, so the first visible frame is the settled one. */}
          <View
            onLayout={handleColumnLayout}
            style={[
              isTablet && styles.columnTablet,
              { opacity: revealed ? 1 : 0 },
            ]}
          >
            {/* Main Timer Card */}
            <View
              style={[styles.mainCard, { padding: g(32), marginBottom: g(24) }]}
            >
              {/* Timer Display */}
              <View style={[styles.timerSection, { marginBottom: g(32) }]}>
                <Text
                  style={[
                    styles.timerText,
                    { fontSize: s(72), marginBottom: g(8) },
                  ]}
                >
                  {formatTime(timeLeft)}
                </Text>
                <Text
                  style={[
                    styles.levelText,
                    { fontSize: s(14), marginBottom: g(16) },
                  ]}
                >
                  Level {currentBlindIndex + 1}
                </Text>

                {/* Progress Bar */}
                <View
                  style={[styles.progressBarContainer, { marginBottom: g(8) }]}
                >
                  <View
                    style={[styles.progressBarBackground, { height: s(12) }]}
                  >
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${percent * 100}%`,
                          backgroundColor: getProgressBarColor(),
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>

              {/* Current Blinds */}
              <View
                style={[
                  styles.blindsCard,
                  { padding: g(24), marginBottom: g(24) },
                ]}
              >
                <Text
                  style={[
                    styles.blindsTitle,
                    { fontSize: s(18), marginBottom: g(12) },
                  ]}
                >
                  Current Blinds
                </Text>
                <View style={styles.blindsRow}>
                  <View style={styles.blindColumn}>
                    <Text style={[styles.blindLabel, { fontSize: s(14) }]}>
                      Small Blind
                    </Text>
                    <Text style={[styles.blindValue, { fontSize: s(32) }]}>
                      {currentBlindLevel.small}
                    </Text>
                  </View>
                  <View style={[styles.divider, { height: s(48) }]} />
                  <View style={styles.blindColumn}>
                    <Text style={[styles.blindLabel, { fontSize: s(14) }]}>
                      Big Blind
                    </Text>
                    <Text style={[styles.blindValue, { fontSize: s(32) }]}>
                      {currentBlindLevel.big}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Next Blinds Preview. Also there on the last level, with the same
                  two lines: without it the card got shorter, and the whole
                  screen re-centred and rescaled around the gap. */}
              <View
                style={[
                  styles.nextBlindsCard,
                  { padding: g(16), marginBottom: g(24) },
                ]}
              >
                <Text
                  style={[
                    styles.nextBlindsTitle,
                    { fontSize: s(14), marginBottom: g(8) },
                  ]}
                >
                  {nextBlindLevel ? "Next Level" : "Last Level"}
                </Text>
                {nextBlindLevel ? (
                  <View style={styles.nextBlindsRow}>
                    <Text style={[styles.nextBlindsText, { fontSize: s(14) }]}>
                      SB: {nextBlindLevel.small}
                    </Text>
                    <Text style={[styles.nextBlindsText, { fontSize: s(14) }]}>
                      BB: {nextBlindLevel.big}
                    </Text>
                  </View>
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.nextBlindsText,
                      styles.lastLevelText,
                      { fontSize: s(14) },
                    ]}
                  >
                    The blinds stay here
                  </Text>
                )}
              </View>

              {/* Timer Controls */}
              <View style={[styles.timerControls, { marginBottom: g(24) }]}>
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    {
                      paddingVertical: s(12),
                      backgroundColor: paused
                        ? timerDuration === timeLeft
                          ? "#7C3AED"
                          : "#10B981"
                        : "#F59E0B",
                    },
                  ]}
                  onPress={handleStartPause}
                >
                  <Ionicons
                    name={paused ? "play" : "pause"}
                    size={s(20)}
                    color="white"
                  />
                  <Text style={[styles.primaryButtonText, { fontSize: s(16) }]}>
                    {paused
                      ? timerDuration === timeLeft
                        ? "Start"
                        : "Resume"
                      : "Pause"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.resetButton, { paddingVertical: s(12) }]}
                  onPress={handleReset}
                  // Icon only, so a screen reader had nothing to announce.
                  accessibilityRole="button"
                  accessibilityLabel="Reset round"
                >
                  <Ionicons name="refresh" size={s(20)} color="white" />
                </TouchableOpacity>
              </View>

              {/* Blind Controls */}
              <View style={[styles.blindControls, { marginBottom: g(24) }]}>
                <TouchableOpacity
                  style={[
                    styles.blindButton,
                    styles.decreaseButton,
                    { paddingVertical: s(12) },
                    currentBlindIndex === 0 && styles.disabledButton,
                  ]}
                  onPress={handlePrevious}
                  disabled={currentBlindIndex === 0}
                >
                  <Ionicons name="chevron-down" size={s(20)} color="white" />
                  <Text style={[styles.blindButtonText, { fontSize: s(14) }]}>
                    Previous
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.blindButton,
                    styles.increaseButton,
                    { paddingVertical: s(12) },
                    currentBlindIndex >= blindLevels.length - 1 &&
                      styles.disabledButton,
                  ]}
                  onPress={increaseBlinds}
                  disabled={currentBlindIndex >= blindLevels.length - 1}
                >
                  <Ionicons name="chevron-up" size={s(20)} color="white" />
                  <Text style={[styles.blindButtonText, { fontSize: s(14) }]}>
                    Next
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Settings Button */}
              <TouchableOpacity
                style={[styles.settingsButton, { paddingVertical: s(12) }]}
                onPress={() => router.navigate("/settings")}
              >
                <Ionicons name="settings" size={s(20)} color="white" />
                <Text style={[styles.settingsButtonText, { fontSize: s(16) }]}>
                  Settings
                </Text>
              </TouchableOpacity>
            </View>

            {/* Banner ad — between the card and the share row, hidden for Pro users */}
            <BannerAdSlot style={{ marginBottom: g(24) }} />

            {/* Subtle brand + share row — helps players at the table find the app */}
            <TouchableOpacity
              style={styles.shareRow}
              onPress={handleShare}
              accessibilityLabel="Share Poker Blinds Buzzer"
            >
              <Ionicons
                name="share-social-outline"
                size={s(14)}
                color="rgba(255,255,255,0.7)"
              />
              <Text style={[styles.shareRowText, { fontSize: s(12) }]}>
                Share Poker Blinds Buzzer
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Timer Expiration Alert */}
      <TimerExpirationAlert
        visible={showTimerAlert && !alertBlocked}
        currentLevel={currentBlindIndex + 1}
        nextBlindLevel={nextBlindLevel}
        missedRounds={missedRounds}
        onDismiss={withRoundChangeAd(dismissTimerAlert, null)}
        onNextBlinds={withRoundChangeAd(
          handleNextBlinds,
          nextBlindIndex(currentBlindIndex, blindLevels),
        )}
        onClosed={onAlertClosed}
      />

      {/* The "go ad-free" offer before the first full-screen ad of a launch. */}
      <Paywall
        visible={adFreeOffer.visible}
        onClose={adFreeOffer.onClose}
        onClosed={adFreeOffer.onClosed}
        adNext
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  columnTablet: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
  },
  mainCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },

  // Timer Section
  timerSection: {
    alignItems: "center",
  },
  timerText: {
    fontWeight: "bold",
    color: "#1F2937",
  },
  levelText: {
    fontSize: 14,
    color: "#6B7280",
  },
  progressBarContainer: {
    width: "100%",
  },
  progressBarBackground: {
    width: "100%",
    height: 12,
    backgroundColor: "#E5E7EB",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 6,
  },

  // Blinds Section
  blindsCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
  },
  blindsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    textAlign: "center",
  },
  blindsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  blindColumn: {
    alignItems: "center",
    flex: 1,
  },
  divider: {
    width: 1,
    height: 48,
    backgroundColor: "#D1D5DB",
  },
  blindLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  blindValue: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2563EB",
  },

  // Next Blinds
  nextBlindsCard: {
    backgroundColor: "#EFF6FF",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#DBEAFE",
  },
  nextBlindsTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1D4ED8",
    textAlign: "center",
  },
  nextBlindsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  nextBlindsText: {
    fontSize: 14,
    color: "#2563EB",
  },
  lastLevelText: {
    textAlign: "center",
  },

  // Timer Controls
  timerControls: {
    flexDirection: "row",
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  resetButton: {
    backgroundColor: "#6B7280",
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },

  // Blind Controls
  blindControls: {
    flexDirection: "row",
    gap: 12,
  },
  blindButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  decreaseButton: {
    backgroundColor: "#EF4444",
  },
  increaseButton: {
    backgroundColor: "#3B82F6",
  },
  disabledButton: {
    backgroundColor: "#D1D5DB",
    shadowOpacity: 0,
    elevation: 0,
  },
  blindButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },

  // Settings Button
  settingsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#374151",
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  settingsButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },

  // Share row
  shareRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  shareRowText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
  },
});
